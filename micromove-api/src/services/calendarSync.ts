import { createClient } from '@supabase/supabase-js';
import { encrypt, decrypt } from '@/utils/encryption';
import { logger } from '@/utils/logger';
import { env } from '@/config/env';

// Derives auth header, refreshing token if expired
async function getValidAccessToken(
  supabaseAdmin: any,
  integId: string,
  userId: string,
  creds: any
): Promise<string> {
  const expiresAt = new Date(creds.expires_at);
  const bufferTime = 1000 * 60 * 5; // 5-minute buffer

  // Check if token is still valid
  if (expiresAt.getTime() - bufferTime > Date.now()) {
    return decrypt(creds.access_token);
  }

  if (!creds.refresh_token) {
    throw new Error('Access token expired and no refresh token available');
  }

  // Refresh Token
  const rawRefreshToken = decrypt(creds.refresh_token);
  logger.info('Refreshing Google Calendar access token...', { userId });

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || 'dummy-google-client-id',
      client_secret: process.env.GOOGLE_CLIENT_SECRET || 'dummy-google-client-secret',
      grant_type: 'refresh_token',
      refresh_token: rawRefreshToken
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to refresh Google access token: ${errorText}`);
  }

  const tokenData: any = await response.json();
  const newAccessToken = tokenData.access_token;
  const encryptedAccess = encrypt(newAccessToken);
  const newExpiresAt = new Date(Date.now() + (tokenData.expires_in || 3600) * 1000).toISOString();

  // Save new access token to DB
  await supabaseAdmin
    .from('integration_credentials')
    .update({
      access_token: encryptedAccess,
      expires_at: newExpiresAt,
      updated_at: new Date().toISOString()
    })
    .eq('id', integId);

  logger.info('Google Calendar access token refreshed successfully', { userId });
  return newAccessToken;
}

/**
 * Synchronizes Google Calendar events for a specific user.
 * Fetches events for the next 24 hours and caches them in Supabase.
 */
export async function syncUserCalendar(userId: string): Promise<void> {
  try {
    const supabaseAdmin = createClient(
      env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Fetch user integrations record
    const { data: integ, error: integErr } = await supabaseAdmin
      .from('user_integrations')
      .select('id, provider')
      .eq('user_id', userId)
      .eq('provider', 'google')
      .eq('is_connected', true)
      .maybeSingle();

    if (integErr || !integ) {
      return; // No active Google integration
    }

    // Fetch credentials
    const { data: creds, error: credsErr } = await supabaseAdmin
      .from('integration_credentials')
      .select('access_token, refresh_token, expires_at')
      .eq('id', integ.id)
      .maybeSingle();

    if (credsErr || !creds) {
      logger.error('Google credentials missing for connected user', { userId });
      return;
    }

    // Get a valid access token
    let accessToken: string;
    try {
      accessToken = await getValidAccessToken(supabaseAdmin, integ.id, userId, creds);
    } catch (err) {
      logger.error('Failed to get valid Google access token', { error: (err as Error).message, userId });
      return;
    }

    // Fetch calendar events
    const timeMin = new Date().toISOString();
    const timeMax = new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(); // 24 hours from now
    
    const eventsResponse = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?` +
        `timeMin=${encodeURIComponent(timeMin)}&` +
        `timeMax=${encodeURIComponent(timeMax)}&` +
        `singleEvents=true&` +
        `orderBy=startTime`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json'
        }
      }
    );

    if (!eventsResponse.ok) {
      const errText = await eventsResponse.text();
      const isServiceDisabled =
        eventsResponse.status === 403 &&
        (errText.includes('SERVICE_DISABLED') || errText.includes('accessNotConfigured'));

      if (isServiceDisabled) {
        if (!calendarApiDisabled) {
          calendarApiDisabled = true;
          logger.warn(
            'Google Calendar API is disabled in GCP project — pausing background calendar sync until enabled and server restarted',
            { status: eventsResponse.status, userId }
          );
          if (syncIntervalId) {
            clearInterval(syncIntervalId);
            syncIntervalId = null;
          }
        }
        return;
      }

      logger.error('Failed to fetch calendar events from Google API', {
        status: eventsResponse.status,
        error: errText.slice(0, 500),
        userId,
      });
      return;
    }

    const eventsData: any = await eventsResponse.json();
    const items = eventsData.items || [];

    // Parse and map events
    const mockEvents = items.map((item: any) => {
      const startTime = item.start?.dateTime || item.start?.date;
      const endTime = item.end?.dateTime || item.end?.date;
      
      return {
        user_id: userId,
        provider: 'google',
        external_event_id: item.id,
        summary: item.summary || 'Google Calendar Event',
        start_time: new Date(startTime).toISOString(),
        end_time: new Date(endTime).toISOString()
      };
    });

    // Delete existing cached events and bulk-insert new ones
    await supabaseAdmin
      .from('calendar_events_cache')
      .delete()
      .eq('user_id', userId)
      .eq('provider', 'google');

    if (mockEvents.length > 0) {
      const { error: insertErr } = await supabaseAdmin
        .from('calendar_events_cache')
        .insert(mockEvents);

      if (insertErr) {
        logger.error('Failed to cache synced calendar events', { error: insertErr.message, userId });
        return;
      }
    }

    logger.info(`Synchronized ${mockEvents.length} calendar events`, { userId });
  } catch (err) {
    logger.error('Unhandled error during user calendar synchronization', { error: (err as Error).message, userId });
  }
}

/**
 * Global Sync Scheduler loop. Runs every 5 minutes to poll connected user calendars.
 */
let syncIntervalId: NodeJS.Timeout | null = null;
let calendarApiDisabled = false;

export function resetCalendarApiCircuitBreaker(): void {
  calendarApiDisabled = false;
}

export function startCalendarSyncScheduler(intervalMs = 1000 * 60 * 5): void {
  if (syncIntervalId || calendarApiDisabled) return;

  logger.info('Starting global Google Calendar synchronization scheduler...');
  
  const runSync = async () => {
    if (calendarApiDisabled) return;
    try {
      const supabaseAdmin = createClient(
        env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      );

      // Fetch all users with active Google connections
      const { data: integrations } = await supabaseAdmin
        .from('user_integrations')
        .select('user_id')
        .eq('provider', 'google')
        .eq('is_connected', true);

      if (!integrations || integrations.length === 0) return;

      logger.info(`Polling calendar sync for ${integrations.length} connected users`);
      
      for (const item of integrations) {
        if (calendarApiDisabled) break;
        await syncUserCalendar(item.user_id);
      }
    } catch (err) {
      logger.error('Unhandled error in global calendar sync loop', { error: (err as Error).message });
    }
  };

  // Run immediately on startup, then on interval
  runSync();
  syncIntervalId = setInterval(runSync, intervalMs);
}

export function stopCalendarSyncScheduler(): void {
  if (syncIntervalId) {
    clearInterval(syncIntervalId);
    syncIntervalId = null;
    logger.info('Calendar sync scheduler stopped');
  }
}
