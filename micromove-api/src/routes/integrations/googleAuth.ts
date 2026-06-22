import { Router, Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { encrypt, decrypt } from '@/utils/encryption';
import { logger } from '@/utils/logger';
import { env } from '@/config/env';

const router = Router();

// Retrieve Client Configurations
const getGoogleConfig = () => {
  return {
    clientId: process.env.GOOGLE_CLIENT_ID || 'dummy-google-client-id',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'dummy-google-client-secret',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || `${env.FRONTEND_URL.split(',')[0]}/api/integrations/google/callback`
  };
};

/**
 * GET /api/integrations/google/connect
 * Generates the Google OAuth authorization redirect URL.
 */
router.get('/connect', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const { clientId, redirectUri } = getGoogleConfig();

    // Encrypt the user's ID to use as a secure state parameter (CSRF protection + user matching)
    const state = encodeURIComponent(encrypt(userId));
    
    const scopes = 'https://www.googleapis.com/auth/calendar.readonly';
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${clientId}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `response_type=code&` +
      `scope=${encodeURIComponent(scopes)}&` +
      `access_type=offline&` +
      `prompt=consent&` +
      `state=${state}`;

    logger.info('Initiated Google Calendar OAuth connect redirect', { userId });
    return success(res, { url: authUrl }, 'Auth URL generated successfully');
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/integrations/google/callback
 * Handles redirection back from Google, exchanges authorization code for tokens,
 * encrypts them, and persists them to the database.
 */
router.get('/callback', async (req: Request, res: Response) => {
  try {
    const { code, state, error: authError } = req.query;

    const frontendUrl = env.FRONTEND_URL.split(',')[0];

    if (authError) {
      logger.error('Google OAuth callback returned error', { error: authError });
      return res.redirect(`${frontendUrl}/settings?tab=integrations&status=error&message=${encodeURIComponent(String(authError))}`);
    }

    if (!code || !state) {
      return res.redirect(`${frontendUrl}/settings?tab=integrations&status=error&message=Missing+code+or+state`);
    }

    // Decrypt the user's ID from state
    let userId: string;
    try {
      userId = decrypt(decodeURIComponent(String(state)));
    } catch (err) {
      logger.error('Failed to decrypt OAuth callback state', { error: (err as Error).message });
      return res.redirect(`${frontendUrl}/settings?tab=integrations&status=error&message=Invalid+state+parameter`);
    }

    const { clientId, clientSecret, redirectUri } = getGoogleConfig();

    // Exchange authorization code for access/refresh tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code: String(code)
      })
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      logger.error('Failed to exchange Google OAuth code', { error: errText, userId });
      return res.redirect(`${frontendUrl}/settings?tab=integrations&status=error&message=Token+exchange+failed`);
    }

    const tokenData: any = await tokenResponse.json();
    const { access_token, refresh_token, expires_in, scope } = tokenData;

    // Encrypt the credentials
    const encryptedAccess = encrypt(access_token);
    const encryptedRefresh = refresh_token ? encrypt(refresh_token) : null;
    const expiresAt = new Date(Date.now() + (expires_in || 3600) * 1000).toISOString();

    // Retrieve OAuth User Profile (to get their Google email address)
    let email = 'Google Calendar';
    try {
      const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${access_token}` }
      });
      if (profileRes.ok) {
        const profileData: any = await profileRes.json();
        if (profileData.email) email = profileData.email;
      }
    } catch (err) {
      logger.error('Failed to fetch Google profile info (non-fatal)', { error: (err as Error).message, userId });
    }

    // Initialize Supabase Admin Client (required to bypass standard user permissions for token storage writes)
    const supabaseAdmin = createClient(
      env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // 1. Establish User Integration
    const { data: integ, error: integErr } = await supabaseAdmin
      .from('user_integrations')
      .upsert({
        user_id: userId,
        provider: 'google',
        is_connected: true,
        scopes: scope ? String(scope).split(' ') : ['https://www.googleapis.com/auth/calendar.readonly']
      }, { onConflict: 'user_id,provider' })
      .select()
      .single();

    if (integErr || !integ) {
      logger.error('Failed to upsert user integration in callback', { error: integErr?.message, userId });
      return res.redirect(`${frontendUrl}/settings?tab=integrations&status=error&message=Database+write+failed`);
    }

    // 2. Establish Credentials
    // For refresh_token, keep existing one if Google did not send a new one (subsequent reconnects might omit it)
    let finalRefreshToken = encryptedRefresh;
    if (!finalRefreshToken) {
      const { data: existingCreds } = await supabaseAdmin
        .from('integration_credentials')
        .select('refresh_token')
        .eq('id', integ.id)
        .maybeSingle();

      if (existingCreds?.refresh_token) {
        finalRefreshToken = existingCreds.refresh_token;
      }
    }

    const { error: credErr } = await supabaseAdmin
      .from('integration_credentials')
      .upsert({
        id: integ.id,
        user_id: userId,
        access_token: encryptedAccess,
        refresh_token: finalRefreshToken,
        expires_at: expiresAt,
        external_user_id: email, // Save email here for display
        meta_data: { email }
      }, { onConflict: 'id' });

    if (credErr) {
      logger.error('Failed to upsert integration credentials in callback', { error: credErr.message, userId });
      return res.redirect(`${frontendUrl}/settings?tab=integrations&status=error&message=Database+write+failed`);
    }

    logger.info('Google Calendar integration connected successfully', { userId, email });
    return res.redirect(`${frontendUrl}/settings?tab=integrations&status=success&email=${encodeURIComponent(email)}`);
  } catch (err) {
    logger.error('Unhandled error in Google OAuth callback', { error: (err as Error).message });
    const frontendUrl = env.FRONTEND_URL.split(',')[0];
    return res.redirect(`${frontendUrl}/settings?tab=integrations&status=error&message=Internal+server+error`);
  }
});

/**
 * POST /api/integrations/google/disconnect
 * Disconnects the integration and revokes OAuth tokens.
 */
router.post('/disconnect', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const supabaseAdmin = createClient(
      env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Fetch credentials to revoke token
    const { data: integ } = await supabaseAdmin
      .from('user_integrations')
      .select('id')
      .eq('user_id', userId)
      .eq('provider', 'google')
      .maybeSingle();

    if (integ) {
      const { data: creds } = await supabaseAdmin
        .from('integration_credentials')
        .select('access_token, refresh_token')
        .eq('id', integ.id)
        .maybeSingle();

      if (creds) {
        // Try to decrypt and revoke Google tokens
        try {
          const rawAccessToken = decrypt(creds.access_token);
          const rawRefreshToken = creds.refresh_token ? decrypt(creds.refresh_token) : null;
          const tokenToRevoke = rawRefreshToken || rawAccessToken;

          if (tokenToRevoke) {
            await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(tokenToRevoke)}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });
          }
        } catch (err) {
          logger.error('Failed to revoke Google token during disconnect (non-fatal)', { error: (err as Error).message, userId });
        }
      }

      // Delete integration records from DB (cascade deletes credentials)
      await supabaseAdmin.from('user_integrations').delete().eq('id', integ.id);
      // Clean up cached events
      await supabaseAdmin.from('calendar_events_cache').delete().eq('user_id', userId).eq('provider', 'google');
    }

    logger.info('Google Calendar integration disconnected successfully', { userId });
    return success(res, null, 'Google Calendar disconnected successfully');
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/integrations/google/test-sync
 * Developer/QA Only: Injects a mock calendar event starting "now" for 5 minutes,
 * allowing instant manual verification of DND auto-pause reminders behavior.
 */
router.post('/test-sync', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    // Security: Only allow in development or QA mode
    const isDevMode = 
      env.NODE_ENV === 'development' || 
      process.env.VITE_ENABLE_DEV_TOOLS === 'true' ||
      process.env.QA_MODE === 'true';

    if (!isDevMode) {
      return error(res, 'Access denied: Test endpoint only available in Dev/QA mode', 403, ErrorCodes.FORBIDDEN);
    }

    const supabaseAdmin = createClient(
      env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Upsert a test integration connections row if not exists
    await supabaseAdmin.from('user_integrations').upsert({
      user_id: userId,
      provider: 'google',
      is_connected: true,
      scopes: ['https://www.googleapis.com/auth/calendar.readonly']
    }, { onConflict: 'user_id,provider' });

    const now = new Date();
    const mockStart = new Date(now.getTime() - 1000 * 30).toISOString(); // 30 seconds ago
    const mockEnd = new Date(now.getTime() + 1000 * 60 * 5).toISOString(); // 5 minutes from now

    // Inject mock meeting event into calendar cache
    const { data: event, error: cacheErr } = await supabaseAdmin
      .from('calendar_events_cache')
      .upsert({
        user_id: userId,
        provider: 'google',
        external_event_id: 'mock-qa-meeting-dnd-id',
        summary: '👥 Mock QA Sync Meeting',
        start_time: mockStart,
        end_time: mockEnd
      }, { onConflict: 'user_id,provider,external_event_id' })
      .select()
      .single();

    if (cacheErr) {
      logger.error('Failed to inject mock QA event into cache', { error: cacheErr.message, userId });
      return error(res, 'Failed to inject mock event', 500, ErrorCodes.INTERNAL_ERROR);
    }

    logger.info('Injected mock QA meeting event into calendar cache', { userId, event });
    return success(res, { event }, 'Mock meeting injected successfully. DND status is now active for 5 minutes.');
  } catch (err) {
    return next(err);
  }
});

export default router;
