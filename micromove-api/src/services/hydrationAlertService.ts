/**
 * hydrationAlertService.ts
 *
 * Server-side hydration alert engine for MicroMove.
 *
 * Responsibilities:
 *  1. Fetch all data needed to evaluate one user's hydration state.
 *  2. Run 10 deterministic eligibility criteria in strict order.
 *  3. Persist the alert to `notifications` (idempotent — no duplicates).
 *  4. Dispatch push notification via sendPushNotification.
 *  5. Emit structured observability logs for every decision.
 *
 * Security rules honoured:
 *  - user_id is always passed by the trusted server caller, never from req.body.
 *  - supabaseAdmin is only used here (server-only module).
 *  - No user data is logged beyond userId and non-PII metrics.
 */

import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';
import { sendPushNotification } from '@/services/pushNotification';
import {
  HYDRATION_ALERT,
  type HydrationSeverity,
  type AlertSuppressionReason,
} from '@/services/hydrationAlertConstants';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface HydrationAlertResult {
  evaluated: true;
  userId: string;
  severity: HydrationSeverity;
  totalMl: number;
  goalMl: number;
  expectedMl: number;
  deficitFraction: number;
  alertCreated: boolean;
  notificationId?: string;
  suppressedReason?: AlertSuppressionReason;
}

export interface HydrationAlertSkipped {
  evaluated: false;
  userId: string;
  reason: AlertSuppressionReason;
}

type EvaluateResult = HydrationAlertResult | HydrationAlertSkipped;

// ── Helper: parse "HH:MM" or "HH:MM:SS" to today's local Date ────────────────

function parseLocalTime(timeStr: string, todayLocalStr: string, tz: string): Date {
  // todayLocalStr = "YYYY-MM-DD", timeStr = "HH:MM" or "HH:MM:SS"
  const [h, m] = timeStr.split(':').map(Number);
  // Build a UTC timestamp that corresponds to "todayLocalStr HH:MM" in tz
  const isoStr = `${todayLocalStr}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
  // We need to convert this local time to UTC. Use Intl to compute the UTC offset.
  // Strategy: create a Date in UTC, then measure the tz offset and correct it.
  const naiveUtc = new Date(`${isoStr}Z`); // Treat as UTC naively
  // Get what time "naiveUtc" looks like in the target timezone
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(naiveUtc);
  const tzH = Number(parts.find(p => p.type === 'hour')?.value ?? 0);
  const tzM = Number(parts.find(p => p.type === 'minute')?.value ?? 0);
  const tzOffsetMs = (h * 60 + m - (tzH * 60 + tzM)) * 60 * 1000;
  return new Date(naiveUtc.getTime() + tzOffsetMs);
}

/** Returns local date string "YYYY-MM-DD" in the given timezone. */
function getLocalDateStr(tz: string, now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Returns local "HH:MM" in the given timezone. */
function getLocalTimeStr(tz: string, now: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
}

/** Returns 0=Sun,1=Mon…6=Sat for the given timezone. */
function getLocalDayOfWeek(tz: string, now: Date): number {
  return Number(
    new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(now) === 'Sunday' ? 0
    : new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(now) === 'Monday' ? 1
    : new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(now) === 'Tuesday' ? 2
    : new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(now) === 'Wednesday' ? 3
    : new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(now) === 'Thursday' ? 4
    : new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(now) === 'Friday' ? 5
    : 6 // Saturday
  );
}

/** Convert "HH:MM" string to minutes since midnight. */
function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

// ── Coaching copy ──────────────────────────────────────────────────────────────

function buildNotificationCopy(
  severity: HydrationSeverity,
  totalMl: number,
  goalMl: number
): { title: string; message: string } {
  const pct = Math.round((totalMl / goalMl) * 100);

  if (severity === 'VERY_BEHIND') {
    return {
      title: '💧 Hydration Alert',
      message: `You're at ${totalMl} ml today (${pct}% of your goal). Your next glass will keep you on track — time for a water break!`,
    };
  }

  if (severity === 'BEHIND') {
    return {
      title: '💧 Hydration Alert',
      message: `You're at ${totalMl} ml today. Time for a glass of water? Small sips add up to big results.`,
    };
  }

  // SLIGHTLY_BEHIND
  return {
    title: '💧 Hydration Reminder',
    message: `You're a little behind your hydration goal today. Your next glass will keep the momentum going!`,
  };
}

// ── Main Evaluator ─────────────────────────────────────────────────────────────

/**
 * Evaluate whether a hydration alert should be issued for a user.
 *
 * @param userId  - UUID from req.user.id — never from req.body
 * @param now     - Override current time (for tests); defaults to Date.now()
 */
export async function evaluateHydrationAlert(
  userId: string,
  now: Date = new Date()
): Promise<EvaluateResult> {

  const skip = (reason: AlertSuppressionReason): HydrationAlertSkipped => {
    logger.info('hydration_alert_suppressed', { userId, reason });
    return { evaluated: false, userId, reason };
  };

  try {
    // ── Step 1: Fetch user profile (timezone, is_active) ─────────────────────
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('timezone, is_active')
      .eq('id', userId)
      .maybeSingle();

    if (!profile?.is_active) return skip('inactive_account');

    const tz = profile?.timezone || 'America/New_York';
    const localDateStr = getLocalDateStr(tz, now);
    const localTimeStr = getLocalTimeStr(tz, now);
    const localMinutes = toMinutes(localTimeStr);
    const dayOfWeek = getLocalDayOfWeek(tz, now);
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // ── Step 2: Fetch user_settings (notif_hyd pref, work hours) ─────────────
    const { data: userSettings } = await supabaseAdmin
      .from('user_settings')
      .select('preferences, work_start, work_end, notif_breaks, notif_reminders')
      .eq('id', userId)
      .maybeSingle();

    const prefs = (userSettings as any)?.preferences || {};
    const hydrationNotifsEnabled = prefs.notif_hyd !== false; // default: on
    if (!hydrationNotifsEnabled) return skip('notification_disabled');

    // ── Step 3: Fetch notification_preferences (push_hydration, quiet hours) ──
    const { data: notifPrefs } = await supabaseAdmin
      .from('notification_preferences')
      .select('push_hydration, quiet_hours_enabled, quiet_hours_start, quiet_hours_end, mute_weekends')
      .eq('user_id', userId)
      .maybeSingle();

    const pushHydrationEnabled = notifPrefs?.push_hydration !== false; // default: on
    if (!pushHydrationEnabled) return skip('notification_disabled');

    // Weekend mute
    if (isWeekend && notifPrefs?.mute_weekends) return skip('weekend_muted');

    // Quiet hours
    if (notifPrefs?.quiet_hours_enabled && notifPrefs.quiet_hours_start && notifPrefs.quiet_hours_end) {
      const qStart = toMinutes(notifPrefs.quiet_hours_start);
      const qEnd = toMinutes(notifPrefs.quiet_hours_end);
      const inQuiet = qStart <= qEnd
        ? localMinutes >= qStart && localMinutes < qEnd
        : localMinutes >= qStart || localMinutes < qEnd; // overnight window
      if (inQuiet) return skip('do_not_disturb');
    }

    // ── Step 4: Determine active day window ───────────────────────────────────
    const workStartStr = (userSettings as any)?.work_start || HYDRATION_ALERT.DEFAULT_DAY_START;
    const workEndStr   = (userSettings as any)?.work_end   || HYDRATION_ALERT.DEFAULT_DAY_END;
    const dayStartMin  = toMinutes(workStartStr.substring(0, 5));
    const dayEndMin    = toMinutes(workEndStr.substring(0, 5));

    const minAfterStart = localMinutes - dayStartMin;
    const minBeforeEnd  = dayEndMin - localMinutes;

    if (minAfterStart < HYDRATION_ALERT.MIN_MINUTES_AFTER_DAY_START) return skip('outside_active_hours');
    if (minBeforeEnd  < HYDRATION_ALERT.MIN_MINUTES_BEFORE_DAY_END)  return skip('outside_active_hours');

    // ── Step 5: Fetch hydration goal ──────────────────────────────────────────
    const { data: goalRow } = await supabaseAdmin
      .from('hydration_goals')
      .select('daily_goal_ml')
      .eq('user_id', userId)
      .maybeSingle();

    const goalMl = goalRow?.daily_goal_ml ?? 0;
    if (!goalMl || goalMl <= 0) return skip('no_goal');

    // ── Step 6: Fetch today's hydration summary ───────────────────────────────
    const { data: summary } = await supabaseAdmin
      .from('hydration_daily_summary')
      .select('total_ml, goal_met')
      .eq('user_id', userId)
      .eq('date', localDateStr)
      .maybeSingle();

    const totalMl = summary?.total_ml ?? 0;
    if (summary?.goal_met || totalMl >= goalMl) return skip('goal_completed');

    // ── Step 7: Time-aware Smart Progress Target ──────────────────────────────
    const activeDayMinutes = dayEndMin - dayStartMin;
    const elapsedMinutes   = Math.max(0, localMinutes - dayStartMin);
    const elapsedFraction  = elapsedMinutes / activeDayMinutes;

    const expectedMl = Math.round(goalMl * elapsedFraction);
    const deficit    = expectedMl - totalMl;
    const deficitFraction = expectedMl > 0 ? deficit / expectedMl : 0;

    let severity: HydrationSeverity;
    if (deficitFraction >= HYDRATION_ALERT.VERY_BEHIND_THRESHOLD_FRACTION) {
      severity = 'VERY_BEHIND';
    } else if (deficitFraction >= HYDRATION_ALERT.BEHIND_THRESHOLD_FRACTION) {
      severity = 'BEHIND';
    } else if (deficitFraction > 0) {
      severity = 'SLIGHTLY_BEHIND';
    } else {
      severity = 'ON_TRACK';
    }

    if (severity === 'ON_TRACK') {
      return skip('insufficient_progress_deficit');
    }

    // ── Step 8: Recent water log gate ────────────────────────────────────────
    const minGapMs = HYDRATION_ALERT.MIN_MINUTES_AFTER_LAST_LOG * 60 * 1000;
    const recentLogSince = new Date(now.getTime() - minGapMs).toISOString();

    const { data: recentLogs } = await supabaseAdmin
      .from('hydration_logs')
      .select('id')
      .eq('user_id', userId)
      .gte('logged_at', recentLogSince)
      .limit(1);

    if (recentLogs && recentLogs.length > 0) return skip('recent_water_log');

    // ── Step 9: Cooldown — no alert in past COOLDOWN_MINUTES ─────────────────
    const cooldownSince = new Date(
      now.getTime() - HYDRATION_ALERT.COOLDOWN_MINUTES * 60 * 1000
    ).toISOString();

    const { data: recentAlerts } = await supabaseAdmin
      .from('notifications')
      .select('id')
      .eq('user_id', userId)
      .eq('type', HYDRATION_ALERT.NOTIFICATION_TYPE)
      .gte('created_at', cooldownSince)
      .limit(1);

    if (recentAlerts && recentAlerts.length > 0) return skip('cooldown_active');

    // ── Step 10: Daily limit check ────────────────────────────────────────────
    const dayStart = `${localDateStr}T00:00:00.000Z`;

    const { count: todayCount } = await supabaseAdmin
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('type', HYDRATION_ALERT.NOTIFICATION_TYPE)
      .gte('created_at', dayStart);

    if ((todayCount ?? 0) >= HYDRATION_ALERT.MAX_ALERTS_PER_DAY) {
      return skip('daily_limit_reached');
    }

    // ── Step 11: Idempotency — deduplicate same severity within the cooldown ──
    // (Covered by cooldown check above + notification type + created_at window)

    // ── All criteria passed → create the notification ─────────────────────────
    logger.info('hydration_alert_evaluated', {
      userId,
      severity,
      totalMl,
      goalMl,
      expectedMl,
      deficitFraction: deficitFraction.toFixed(3),
    });

    const { title, message } = buildNotificationCopy(severity, totalMl, goalMl);

    const { data: notifRow, error: notifErr } = await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: userId,
        type: HYDRATION_ALERT.NOTIFICATION_TYPE,
        title,
        message,
        url: HYDRATION_ALERT.CTA_URL,
        status: 'unread',
      })
      .select('id')
      .single();

    if (notifErr) {
      logger.error('hydration_alert_db_error', { userId, error: notifErr.message });
      // Don't throw — fallthrough to push attempt
    } else {
      logger.info('hydration_alert_created', {
        userId,
        notificationId: notifRow?.id,
        severity,
        totalMl,
        goalMl,
      });
    }

    // ── Dispatch push notification (best-effort) ──────────────────────────────
    try {
      await sendPushNotification(
        userId,
        title,
        message,
        HYDRATION_ALERT.CTA_URL,
        'hydration'
      );
    } catch (pushErr: any) {
      logger.warn('hydration_alert_push_failed', { userId, error: pushErr.message });
      // Non-fatal — the in-app notification is already persisted
    }

    return {
      evaluated: true,
      userId,
      severity,
      totalMl,
      goalMl,
      expectedMl,
      deficitFraction,
      alertCreated: !notifErr,
      notificationId: notifRow?.id,
    };

  } catch (err: any) {
    logger.error('hydration_alert_engine_error', { userId, error: err.message });
    return { evaluated: false, userId, reason: 'inactive_account' };
  }
}
