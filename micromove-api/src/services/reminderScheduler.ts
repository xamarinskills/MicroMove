import { createClient } from '@supabase/supabase-js';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { sendPushNotification } from '@/services/pushNotification';
import { generateDailySchedule } from '@/services/scheduler';

let reminderIntervalId: NodeJS.Timeout | null = null;

export async function processReminders(): Promise<void> {
  try {
    const supabaseAdmin = createClient(
      env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // 1. Fetch all users with registered device tokens
    const { data: devices, error: devErr } = await supabaseAdmin
      .from('user_devices')
      .select('user_id')
      .order('user_id');

    if (devErr || !devices) {
      if (devErr) logger.error('Failed to fetch user devices for reminders', { error: devErr.message });
      return;
    }

    // Get unique user IDs
    const userIds = Array.from(new Set(devices.map((d: any) => d.user_id)));
    if (userIds.length === 0) return;

    // 2. Fetch profiles for timezone lookup
    const { data: profiles } = await supabaseAdmin
      .from('profiles')
      .select('id, timezone')
      .in('id', userIds);

    const timezoneMap = new Map((profiles || []).map((p: any) => [p.id, p.timezone || 'America/New_York']));

    const now = new Date();

    for (const userId of userIds) {
      const tz = timezoneMap.get(userId) || 'America/New_York';

      // R6.1: Fetch user notification preferences before sending anything
      const { data: userSettings } = await supabaseAdmin
        .from('user_settings')
        .select('preferences')
        .eq('id', userId)
        .maybeSingle();

      const prefs = (userSettings as any)?.preferences || {};
      const movementNotifsEnabled = prefs.notif_movement !== false; // default: enabled
      const hydrationNotifsEnabled = prefs.notif_hyd !== false;     // default: enabled

      // Use the consolidated Scheduler Engine to check wellness breaks due
      const schedule = await generateDailySchedule(userId, now, tz);
      
      // ── MS Teams Style Pre-Alert (T-5m) and Start Alert (T-0m) ──
      const nextSlot = schedule.find((slot: any) => slot.status === 'current' || slot.status === 'scheduled');

      if (nextSlot && movementNotifsEnabled) {
        const slotTimeMs = new Date(nextSlot.time_iso).getTime();
        const diffMs = slotTimeMs - now.getTime();
        const diffMins = diffMs / (1000 * 60);

        // Fetch DB metadata for session tracking
        let sessionRow: any = null;
        if (!nextSlot.id.startsWith('gen-')) {
          const { data: dbSess } = await supabaseAdmin
            .from('scheduled_sessions')
            .select('id, metadata')
            .eq('id', nextSlot.id)
            .maybeSingle();
          sessionRow = dbSess;
        }

        const meta = sessionRow?.metadata || {};

        // 1. T-5 Min Pre-Start Warning Alert (3 to 6 mins out)
        if (diffMins >= 3 && diffMins <= 6 && !meta.pre_notified_5m) {
          logger.info(`Sending MS Teams style T-5m pre-alert`, { userId, exercise: nextSlot.exercise });
          await sendPushNotification(
            userId,
            'MicroMove in 5 minutes! ⏰',
            `Your break "${nextSlot.exercise}" starts in 5 minutes. Get ready to stretch!`,
            `/exercise/${nextSlot.exercise_slug || 'seated-cat-cow'}/start`,
            'break_pre_alert'
          );

          if (sessionRow) {
            await supabaseAdmin
              .from('scheduled_sessions')
              .update({ metadata: { ...meta, pre_notified_5m: true, pre_notified_at: now.toISOString() } })
              .eq('id', sessionRow.id);
          }
        }

        // 2. T-0 Min Break Starting Now Alert (-2 to +2 mins out)
        if (diffMins >= -2 && diffMins <= 2 && !meta.notified_0m) {
          logger.info(`Sending MS Teams style T-0m start prompt`, { userId, exercise: nextSlot.exercise });
          await sendPushNotification(
            userId,
            'Time to Move! 🏃‍♂️',
            `Your scheduled break "${nextSlot.exercise}" is starting now. Click to launch!`,
            `/exercise/${nextSlot.exercise_slug || 'seated-cat-cow'}/start`,
            'break'
          );

          if (sessionRow) {
            await supabaseAdmin
              .from('scheduled_sessions')
              .update({ metadata: { ...meta, notified_0m: true, notified_at: now.toISOString() } })
              .eq('id', sessionRow.id);
          }
        }
      }

      // ── 3. Hydration Reminders ──
      // R6.1: Skip entirely if user has disabled hydration notifications
      if (!hydrationNotifsEnabled) continue;

      // Check if user has logged hydration in the last 2 hours.
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
      const { data: recentHydration } = await supabaseAdmin
        .from('hydration_logs')
        .select('id')
        .eq('user_id', userId)
        .gte('logged_at', twoHoursAgo)
        .limit(1);

      if (!recentHydration || recentHydration.length === 0) {
        // Double check: don't spam reminders if they met their goal today
        const todayStr = now.toISOString().split('T')[0];
        const { data: dailySummary } = await supabaseAdmin
          .from('hydration_daily_summary')
          .select('goal_met')
          .eq('user_id', userId)
          .eq('date', todayStr)
          .maybeSingle();

        if (!dailySummary?.goal_met) {
          logger.info(`Sending hydration reminder to user`, { userId });
          await sendPushNotification(
            userId,
            'Stay Hydrated! 💧',
            'You haven\'t logged water in the last 2 hours. Take a sip to keep your focus sharp!',
            '/dashboard',
            'hydration'
          );
        }
      }
    }
  } catch (err: any) {
    logger.error('Error in wellness reminders job', { error: err.message });
  }
}

export function startReminderScheduler(intervalMs = 1000 * 60 * 5): void {
  if (reminderIntervalId) return;

  logger.info('Starting global MicroMove wellness reminder scheduler...');
  reminderIntervalId = setInterval(async () => {
    await processReminders();
  }, intervalMs);
}

export function stopReminderScheduler(): void {
  if (reminderIntervalId) {
    clearInterval(reminderIntervalId);
    reminderIntervalId = null;
    logger.info('Wellness reminder scheduler stopped');
  }
}
