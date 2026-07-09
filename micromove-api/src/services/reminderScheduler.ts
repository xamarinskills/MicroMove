import { createClient } from '@supabase/supabase-js';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { sendPushNotification } from '@/services/pushNotification';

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

    logger.info(`Processing wellness reminders for ${userIds.length} active users`);

    const now = new Date();

    for (const userId of userIds) {
      // Check for scheduled breaks around the current time (within ±5 minutes window)
      const tenMinsAgo = new Date(now.getTime() - 5 * 60 * 1000).toISOString();
      const tenMinsLater = new Date(now.getTime() + 5 * 60 * 1000).toISOString();

      const { data: pendingBreaks } = await supabaseAdmin
        .from('scheduled_sessions')
        .select('id, title, scheduled_at, metadata')
        .eq('user_id', userId)
        .eq('status', 'scheduled')
        .gte('scheduled_at', tenMinsAgo)
        .lte('scheduled_at', tenMinsLater);

      const dueBreaks = (pendingBreaks || []).filter(
        (b: any) => !b.metadata?.notified
      );

      if (dueBreaks.length > 0) {
        const breakItem = dueBreaks[0];
        logger.info(`Sending break reminder to user`, { userId, breakId: breakItem.id });
        await sendPushNotification(
          userId,
          'Time for a MicroMove! 🧘‍♂️',
          `Your scheduled break "${breakItem.title || 'Wellness Stretch'}" is starting now. Let's do it!`,
          '/dashboard',
          'break'
        );

        // Mark as notified in metadata to prevent repeat triggers
        const updatedMetadata = {
          ...(breakItem.metadata || {}),
          notified: true,
          notified_at: new Date().toISOString()
        };

        await supabaseAdmin
          .from('scheduled_sessions')
          .update({ metadata: updatedMetadata })
          .eq('id', breakItem.id);
      }

      // ── 3. Hydration Reminders ──
      // Check if user has logged hydration in the last 2 hours.
      // If not, send a friendly hydration reminder!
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
