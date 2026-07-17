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

      // Use the consolidated Scheduler Engine to check wellness breaks due
      const schedule = await generateDailySchedule(userId, now, tz);
      
      // Find a slot starting within ±5 minutes of now that is scheduled/current and not yet notified
      const dueSlot = schedule.find((slot: any) => {
        if (slot.status !== 'scheduled' && slot.status !== 'current') return false;
        
        const slotTime = new Date(slot.time_iso).getTime();
        const diffMs = Math.abs(slotTime - now.getTime());
        if (diffMs > 5 * 60 * 1000) return false;

        // If it's a real session, we can check the database session's metadata below.
        // If it is virtual (gen-), it is definitely not notified yet.
        return true;
      });

      if (dueSlot) {
        let shouldNotify = false;
        let finalSessionId = dueSlot.id;

        if (dueSlot.id.startsWith('gen-')) {
          // Virtual slot: create a real session row first so we can record notified state
          const { data: newSess, error: insertErr } = await supabaseAdmin
            .from('scheduled_sessions')
            .insert({
              user_id: userId,
              title: dueSlot.exercise,
              status: 'scheduled',
              scheduled_at: dueSlot.time_iso,
              duration_min: Math.ceil(dueSlot.duration_secs / 60),
              metadata: { notified: true, notified_at: now.toISOString() }
            })
            .select()
            .single();

          if (!insertErr && newSess) {
            finalSessionId = newSess.id;
            shouldNotify = true;
          }
        } else {
          // Real slot: check metadata on the database row to prevent double notifications
          const { data: dbSess } = await supabaseAdmin
            .from('scheduled_sessions')
            .select('metadata')
            .eq('id', dueSlot.id)
            .maybeSingle();

          if (dbSess && !dbSess.metadata?.notified) {
            shouldNotify = true;
            const updatedMetadata = {
              ...(dbSess.metadata || {}),
              notified: true,
              notified_at: now.toISOString()
            };
            await supabaseAdmin
              .from('scheduled_sessions')
              .update({ metadata: updatedMetadata })
              .eq('id', dueSlot.id);
          }
        }

        if (shouldNotify) {
          logger.info(`Sending break reminder to user`, { userId, sessionId: finalSessionId });
          await sendPushNotification(
            userId,
            'Time for a MicroMove! 🧘‍♂️',
            `Your scheduled break "${dueSlot.exercise}" is starting now. Let's do it!`,
            '/dashboard',
            'break'
          );
        }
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
