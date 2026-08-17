import webpush from 'web-push';
import { initializeApp } from 'firebase-admin/app';
import { cert } from 'firebase-admin';
import { getMessaging } from 'firebase-admin/messaging';
import { env } from '@/config/env';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

// ── VAPID KEYS CONFIGURATION ──────────────────────────────────────────────────
const vapidPublic = env.VAPID_PUBLIC_KEY;
const vapidPrivate = env.VAPID_PRIVATE_KEY;

if (vapidPublic && vapidPrivate) {
  try {
    webpush.setVapidDetails(
      'mailto:admin@micromove.com',
      vapidPublic,
      vapidPrivate
    );
    logger.info('Web Push VAPID details configured successfully');
  } catch (err: any) {
    logger.error('Failed to configure Web Push VAPID details', { error: err.message });
  }
} else {
  logger.warn('Web Push VAPID keys not configured in environment. Web push notifications will be skipped.');
}

// ── FIREBASE ADMIN SDK CONFIGURATION ──────────────────────────────────────────
let firebaseInitialized = false;

if (env.FIREBASE_SERVICE_ACCOUNT) {
  try {
    let serviceAccount: any;
    if (env.FIREBASE_SERVICE_ACCOUNT.trim().startsWith('{')) {
      serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
    } else {
      // Treat as path to file
      const fs = require('fs');
      const fileContent = fs.readFileSync(env.FIREBASE_SERVICE_ACCOUNT, 'utf8');
      serviceAccount = JSON.parse(fileContent);
    }

    initializeApp({
      credential: cert(serviceAccount),
    });
    firebaseInitialized = true;
    logger.info('Firebase Admin SDK initialized successfully for mobile push notifications');
  } catch (err: any) {
    logger.error('Failed to initialize Firebase Admin SDK', { error: err.message });
  }
} else {
  logger.warn('FIREBASE_SERVICE_ACCOUNT environment variable not set. Mobile push notifications will be skipped.');
}

// ── CORE PUSH DISPATCH SERVICE ────────────────────────────────────────────────

/**
 * Sends a push notification to all registered devices of a user.
 * Automatically cleans up expired/invalid tokens from the database.
 */
export async function sendPushNotification(
  userId: string,
  title: string,
  body: string,
  url: string = '/',
  type: string = 'general'
): Promise<void> {
  try {
    // 1. Log the notification in history (in-app notifications table) first
    const { error: logErr } = await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: userId,
        type,
        title,
        message: body,
        url,
        status: 'unread'
      });

    if (logErr) {
      logger.error('Failed to log notification in history table', { error: logErr.message, userId });
    }

    // 2. Fetch user notification preferences
    const { data: prefs, error: prefsErr } = await supabaseAdmin
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (prefsErr && prefsErr.code !== 'PGRST116') {
      logger.error('Failed to retrieve notification preferences', { error: prefsErr.message, userId });
    }

    // 3. Evaluate filter criteria (Channel Enablers, Weekend Mute, Quiet Hours)
    if (prefs) {
      // 3.1. Channel Opt-In check
      let isPushEnabled = true;
      if (type === 'break') isPushEnabled = prefs.push_breaks ?? true;
      else if (type === 'streak') isPushEnabled = prefs.push_streaks ?? true;
      else if (type === 'badge') isPushEnabled = prefs.push_badges ?? true;
      else if (type === 'hydration') isPushEnabled = prefs.push_hydration ?? true;

      if (!isPushEnabled) {
        logger.info('Push notification skipped: Channel type disabled by user preferences', { userId, type });
        return;
      }

      // 3.2. Weekend Mute check
      if (prefs.mute_weekends) {
        const day = new Date().getDay(); // 0 = Sunday, 6 = Saturday
        if (day === 0 || day === 6) {
          logger.info('Push notification skipped: Weekend mute active', { userId, type });
          return;
        }
      }

      // 3.3. Quiet Hours check
      if (prefs.quiet_hours_enabled && prefs.quiet_hours_start && prefs.quiet_hours_end) {
        const now = new Date();
        const current = now.toTimeString().split(' ')[0]; // "HH:mm:ss"
        const start = prefs.quiet_hours_start;
        const end = prefs.quiet_hours_end;

        let isQuiet = false;
        if (start <= end) {
          isQuiet = current >= start && current <= end;
        } else {
          // Wrapped over midnight (e.g. 22:00:00 to 07:00:00)
          isQuiet = current >= start || current <= end;
        }

        if (isQuiet) {
          logger.info('Push notification skipped: Quiet hours active', { userId, type, current, start, end });
          return;
        }
      }
    }

    // 3.4. Auto-Pause Calendar DND check
    const { data: userSettings } = await supabaseAdmin
      .from('user_settings')
      .select('preferences')
      .eq('id', userId)
      .maybeSingle();

    const settingsPrefs = userSettings?.preferences || {};
    const pauseCalendar = settingsPrefs.dnd_calendar !== false;

    if (pauseCalendar) {
      const nowStr = new Date().toISOString();
      const { data: activeMeetings, error: cacheErr } = await supabaseAdmin
        .from('calendar_events_cache')
        .select('summary')
        .eq('user_id', userId)
        .lte('start_time', nowStr)
        .gte('end_time', nowStr);

      if (!cacheErr && activeMeetings && activeMeetings.length > 0) {
        logger.info('Push notification skipped: User is currently in a calendar meeting (DND)', {
          userId,
          type,
          meetings: activeMeetings.map((m: any) => m.summary)
        });
        return;
      }
    }

    // 4. Query all registered device tokens for the user
    const { data: devices, error: dbErr } = await supabaseAdmin
      .from('user_devices')
      .select('id, token, platform')
      .eq('user_id', userId);

    if (dbErr) {
      logger.error('Failed to fetch user devices for notification dispatch', { error: dbErr.message, userId });
      return;
    }

    if (!devices || devices.length === 0) {
      logger.info('No registered devices found for user, skipping push notification', { userId });
      return;
    }

    logger.info(`Sending push notification to ${devices.length} device(s) for user`, { userId, title });

    // 2. Dispatch notifications concurrently
    const promises = devices.map(async (device) => {
      if (device.platform === 'web') {
        if (!vapidPublic || !vapidPrivate) {
          logger.warn('Skipping web push notification: VAPID keys not configured in environment', { deviceId: device.id });
          return;
        }
        try {
          const subscription = JSON.parse(device.token);
          const payload = JSON.stringify({ title, body, url });
          await webpush.sendNotification(subscription, payload);
          logger.info('Web push notification delivered successfully', { deviceId: device.id, userId });
        } catch (pushErr: any) {
          logger.warn('Web push delivery failed', { deviceId: device.id, statusCode: pushErr.statusCode, error: pushErr.message });
          
          // Purge token on 404 (Not Found) or 410 (Gone/Expired)
          if (pushErr.statusCode === 404 || pushErr.statusCode === 410) {
            await purgeDeviceToken(device.id, 'web');
          }
        }
      } else if (device.platform === 'ios' || device.platform === 'android') {
        if (!firebaseInitialized) {
          logger.warn('Skipping mobile push notification: Firebase Admin SDK not initialized', { deviceId: device.id, platform: device.platform });
          return;
        }

        try {
          await getMessaging().send({
            token: device.token,
            notification: { title, body },
            data: { url },
          });
          logger.info('Mobile push notification delivered successfully', { deviceId: device.id, userId, platform: device.platform });
        } catch (fcmErr: any) {
          logger.warn('Mobile push delivery failed', { deviceId: device.id, code: fcmErr.code, error: fcmErr.message });
          
          // Purge token on invalid/unregistered token errors
          if (
            fcmErr.code === 'messaging/registration-token-not-registered' ||
            fcmErr.code === 'messaging/invalid-argument'
          ) {
            await purgeDeviceToken(device.id, device.platform);
          }
        }
      }
    });

    await Promise.all(promises);
  } catch (err: any) {
    logger.error('Unexpected error in sendPushNotification service', { error: err.message, userId });
  }
}

/**
 * Removes an invalid or expired token from the database.
 */
async function purgeDeviceToken(id: string, platform: string): Promise<void> {
  try {
    const { error: deleteErr } = await supabaseAdmin
      .from('user_devices')
      .delete()
      .eq('id', id);

    if (deleteErr) {
      logger.error('Failed to delete invalid device token from database', { error: deleteErr.message, deviceId: id });
    } else {
      logger.info(`Successfully purged expired/invalid ${platform} device token from database`, { deviceId: id });
    }
  } catch (err: any) {
    logger.error('Error executing device token purge', { error: err.message, deviceId: id });
  }
}
