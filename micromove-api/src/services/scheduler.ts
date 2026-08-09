import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

export interface ScheduleSlot {
  id: string;
  time: string;
  time_iso: string;
  exercise: string;
  /** Slug of the real exercise in the library — used for frontend navigation */
  exercise_slug: string | null;
  /** UUID of the real exercise in the library */
  exercise_db_id: string | null;
  type: 'ex' | 'hyd' | 'pos' | 'eye';
  status: 'completed' | 'skipped' | 'current' | 'scheduled';
  duration_secs: number;
  is_completed: boolean;
  is_skipped: boolean;
  is_missed: boolean;
  scheduled_at: string;
  completed_at: string | null;
}

// Helper to format date string YYYY-MM-DD in local timezone
export function getLocalDateString(date: Date, tz: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(date);
  } catch {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(date);
  }
}

// Helper to parse local hour/minute from ISO string in target timezone
export function getLocalTimeParts(isoStr: string, tz: string): { hour: number; minute: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: 'numeric',
      minute: 'numeric',
      hour12: false
    }).formatToParts(new Date(isoStr));
    return {
      hour: Number(parts.find(p => p.type === 'hour')?.value ?? 0),
      minute: Number(parts.find(p => p.type === 'minute')?.value ?? 0),
    };
  } catch {
    const d = new Date(isoStr);
    return { hour: d.getHours(), minute: d.getMinutes() };
  }
}

/**
 * Generate a deterministic personalized daily schedule for a user.
 */
export async function generateDailySchedule(
  userId: string,
  targetDate: Date,
  timezone: string
): Promise<ScheduleSlot[]> {
  try {
    const todayStr = getLocalDateString(targetDate, timezone);

    // 1. Fetch user onboarding, settings, streaking, and logged sessions/hydration in parallel
    const startOfDay = new Date(`${todayStr}T00:00:00`);
    const rangeStart = new Date(startOfDay);
    rangeStart.setDate(startOfDay.getDate() - 1);
    const rangeEnd = new Date(startOfDay);
    rangeEnd.setDate(startOfDay.getDate() + 2);

    const [onboardingRes, settingsRes, sessionsRes, hydrationLogsRes, exercisesRes] = await Promise.all([
      supabaseAdmin.from('user_onboarding').select('*').eq('id', userId).maybeSingle(),
      supabaseAdmin.from('user_settings').select('*').eq('id', userId).maybeSingle(),
      supabaseAdmin
        .from('scheduled_sessions')
        .select('*')
        .eq('user_id', userId)
        .neq('status', 'cancelled')
        .gte('scheduled_at', rangeStart.toISOString())
        .lte('scheduled_at', rangeEnd.toISOString())
        .order('scheduled_at', { ascending: true }),
      supabaseAdmin
        .from('hydration_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('logged_at', rangeStart.toISOString())
        .lte('logged_at', rangeEnd.toISOString())
        .order('logged_at', { ascending: true }),
      supabaseAdmin.from('exercises').select('*').eq('is_published', true).order('display_order', { ascending: true })
    ]);

    const onboarding = onboardingRes.data || {};
    const settings = settingsRes.data || {};
    const dbExercises = exercisesRes.data || [];
    const allDbSessions = sessionsRes.data || [];
    const allDbHydrationLogs = hydrationLogsRes.data || [];

    // ── 1a. Active days guard — determines whether to generate NEW slots ──────
    // NOTE: We do NOT early-return here — existing DB sessions for today must
    // still be surfaced (completed/in_progress breaks already logged). We only
    // skip generating new scheduled slots for inactive days.
    const activeDays: string[] = settings.preferences?.active_days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const todayDayName = DAY_NAMES[new Date(targetDate).getDay()];
    const isActiveDay = activeDays.includes(todayDayName);
    if (!isActiveDay) {
      logger.info('generateDailySchedule: today is not an active day — will only surface existing DB sessions', { userId, todayDayName, activeDays });
    }

    // Filter sessions and hydration logs to target local day
    const todaySessions = allDbSessions.filter(sess =>
      getLocalDateString(new Date(sess.scheduled_at), timezone) === todayStr
    );
    const todayHydrationLogs = allDbHydrationLogs.filter(log =>
      getLocalDateString(new Date(log.logged_at), timezone) === todayStr
    );


    // 2. Resolve work hours and break interval settings
    const workStartStr = settings.work_start || '09:00';
    const workEndStr = settings.work_end || '18:00';
    const intervalMin = Number(settings.break_interval_min) || 45;

    const [startHour, startMin] = workStartStr.split(':').map(Number);
    const [endHour, endMin] = workEndStr.split(':').map(Number);
    const startMinutesTotal = startHour * 60 + startMin;
    const endMinutesTotal = endHour * 60 + endMin;

    // 3. Spacing & Lunch Pause math for exercise slots
    // Default lunch window: 13:00–13:30 (1:00 PM – 1:30 PM)
    const lunchStartMin = 13 * 60; // 780 mins
    const lunchEndMin = 13 * 60 + 30; // 810 mins

    const userFitness = onboarding.fitness_level || 'beginner';
    
    // Filter exercises matching fitness level
    const filteredExercises = dbExercises.filter(ex => {
      if (userFitness === 'beginner' && ex.difficulty === 'advanced') return false;
      if (userFitness === 'intermediate' && ex.difficulty === 'advanced') return false;
      return true;
    });

    const exercisePool = filteredExercises.length > 0 ? filteredExercises : dbExercises;

    const rawSlots: Array<{ timeMin: number; type: 'ex' | 'hyd' | 'pos' | 'eye'; defaultTitle: string; exerciseSlug: string | null; exerciseDbId: string | null }> = [];

    // Only generate new break slots on active work days
    if (isActiveDay) {
      // First break starts after one full interval (e.g. 09:00 + 45m = 09:45 AM)
      let currentBreakMin = startMinutesTotal + intervalMin;
      let exIdx = 0;

      while (currentBreakMin <= endMinutesTotal - 15) {
        // Pause during lunch window
        if (currentBreakMin >= lunchStartMin && currentBreakMin < lunchEndMin) {
          currentBreakMin = lunchEndMin + intervalMin;
          if (currentBreakMin > endMinutesTotal - 15) break;
        }

        const ex = exercisePool[exIdx % exercisePool.length];
        const name = ex?.name || 'Movement Break';
        let type: 'ex' | 'pos' | 'eye' = 'ex';
        if (name.toLowerCase().includes('posture')) type = 'pos';
        else if (name.toLowerCase().includes('eye') || name.toLowerCase().includes('20-20-20')) type = 'eye';

        rawSlots.push({
          timeMin: currentBreakMin,
          type,
          defaultTitle: name,
          exerciseSlug: ex?.slug || null,
          exerciseDbId: ex?.id || null,
        });

        exIdx++;
        currentBreakMin += intervalMin;
      }
    }

    // 4. Hydration reminders are handled via notifications (processReminders in reminderScheduler.ts)
    // and excluded from Today's Schedule timeline as per product specification.

    // Sort all slots chronologically
    rawSlots.sort((a, b) => a.timeMin - b.timeMin);

    // 5. Match slots to database records using nearest-neighbor
    const matchedSessionIds = new Set<string>();
    const matchedHydrationIds = new Set<string>();

    // Parse current local time
    const tzFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone, hour: 'numeric', minute: 'numeric', hour12: false
    });
    const [nowHour, nowMin] = tzFormatter.format(new Date()).split(':').map(Number);
    const nowMinutesTotal = nowHour * 60 + nowMin;

    const schedule: ScheduleSlot[] = [];

    for (let i = 0; i < rawSlots.length; i++) {
      const slot = rawSlots[i];
      const slotHour = Math.floor(slot.timeMin / 60) % 24;
      const slotMin = slot.timeMin % 60;

      // AmPm formatting
      const ampm = slotHour >= 12 ? 'PM' : 'AM';
      const dispHour = slotHour % 12 || 12;
      const timeStr = `${String(dispHour).padStart(2, '0')}:${String(slotMin).padStart(2, '0')} ${ampm}`;

      // ISO Timestamp
      const slotDate = new Date(startOfDay);
      slotDate.setHours(slotHour, slotMin, 0, 0);
      const timeIso = slotDate.toISOString();

      let matchedId = `gen-${slot.type}-${i}-${slot.timeMin}`;
      let slotStatus: 'completed' | 'skipped' | 'current' | 'scheduled' = 'scheduled';
      let exerciseName = slot.defaultTitle;
      let exerciseSlug = slot.exerciseSlug;
      let exerciseDbId = slot.exerciseDbId;
      let completedAt: string | null = null;
      let durationSecs = slot.type === 'hyd' ? 30 : 90;

      if (slot.type === 'hyd') {
        // Match hydration logs
        const matchingLog = todayHydrationLogs
          .filter(log => !matchedHydrationIds.has(log.id))
          .map(log => {
            const { hour, minute } = getLocalTimeParts(log.logged_at, timezone);
            const logMin = hour * 60 + minute;
            return { log, distance: Math.abs(logMin - slot.timeMin) };
          })
          .filter(({ distance }) => distance <= 90)
          .sort((a, b) => a.distance - b.distance)[0]?.log;

        if (matchingLog) {
          matchedHydrationIds.add(matchingLog.id);
          matchedId = matchingLog.id;
          slotStatus = 'completed';
          completedAt = matchingLog.logged_at;
          exerciseName = `Hydration Break — ${matchingLog.amount_ml}ml 💧`;
        }
      } else {
        // Match exercise sessions
        const matchingSess = todaySessions
          .filter(sess => !matchedSessionIds.has(sess.id))
          .map(sess => {
            const { hour, minute } = getLocalTimeParts(sess.scheduled_at, timezone);
            const sessMin = hour * 60 + minute;
            return { sess, distance: Math.abs(sessMin - slot.timeMin) };
          })
          .filter(({ distance }) => distance <= 90)
          .sort((a, b) => a.distance - b.distance)[0]?.sess;

        if (matchingSess) {
          matchedSessionIds.add(matchingSess.id);
          matchedId = matchingSess.id;
          exerciseName = matchingSess.title;
          durationSecs = (matchingSess.duration_min || 1) * 60;
          // Try to resolve the slug/dbId from the exercise pool by name
          const sessEx = exercisePool.find(e => e.name.toLowerCase() === matchingSess.title?.toLowerCase());
          if (sessEx) {
            exerciseSlug = sessEx.slug;
            exerciseDbId = sessEx.id;
          }

          if (matchingSess.status === 'completed') {
            slotStatus = 'completed';
            completedAt = matchingSess.completed_at;
          } else if (matchingSess.status === 'skipped') {
            slotStatus = 'skipped';
          } else if (matchingSess.status === 'in_progress') {
            slotStatus = 'current';
          }
        }
      }

      // Base time-based evaluation if status remains scheduled
      if (slotStatus === 'scheduled') {
        // Grace period: past slots older than 10 minutes ago are marked skipped (missed)
        if (slot.timeMin < nowMinutesTotal - 10) {
          slotStatus = 'skipped';
        }
      }

      schedule.push({
        id: matchedId,
        time: timeStr,
        time_iso: timeIso,
        exercise: exerciseName,
        exercise_slug: exerciseSlug,
        exercise_db_id: exerciseDbId,
        type: slot.type,
        status: slotStatus,
        duration_secs: durationSecs,
        is_completed: slotStatus === 'completed',
        is_skipped: slotStatus === 'skipped',
        is_missed: slotStatus === 'skipped' && !completedAt,
        scheduled_at: timeIso,
        completed_at: completedAt
      });
    }

    // 6a. Orphaned session passthrough — surface any DB sessions that were not matched
    // to a generated slot (e.g. on inactive days where rawSlots is empty, or sessions
    // that fall outside work hours). This keeps ExerciseLibrary and Dashboard correct.
    const unmatchedSessions = todaySessions.filter(sess => !matchedSessionIds.has(sess.id));
    for (const sess of unmatchedSessions) {
      const { hour, minute } = getLocalTimeParts(sess.scheduled_at, timezone);
      const slotHour = hour;
      const slotMin = minute;
      const ampm = slotHour >= 12 ? 'PM' : 'AM';
      const dispHour = slotHour % 12 || 12;
      const timeStr = `${String(dispHour).padStart(2, '0')}:${String(slotMin).padStart(2, '0')} ${ampm}`;
      const timeIso = sess.scheduled_at;

      let slotStatus: 'completed' | 'skipped' | 'current' | 'scheduled' = 'scheduled';
      if (sess.status === 'completed') slotStatus = 'completed';
      else if (sess.status === 'skipped') slotStatus = 'skipped';
      else if (sess.status === 'in_progress') slotStatus = 'current';

      const sessEx = exercisePool.find(e => e.name?.toLowerCase() === sess.title?.toLowerCase());

      schedule.push({
        id: sess.id,
        time: timeStr,
        time_iso: timeIso,
        exercise: sess.title || 'Movement Break',
        exercise_slug: sessEx?.slug || null,
        exercise_db_id: sessEx?.id || null,
        type: 'ex',
        status: slotStatus,
        duration_secs: (sess.duration_min || 1) * 60,
        is_completed: slotStatus === 'completed',
        is_skipped: slotStatus === 'skipped',
        is_missed: slotStatus === 'skipped' && !sess.completed_at,
        scheduled_at: timeIso,
        completed_at: sess.completed_at || null,
      });
    }

    // Sort the full schedule chronologically before applying NEXT_UP rule
    schedule.sort((a, b) => new Date(a.time_iso).getTime() - new Date(b.time_iso).getTime());

    // 6b. Enforce STRICTLY SINGLE NEXT_UP (current) slot rule:
    // Exactly ONE upcoming break can be "NEXT UP" (current) at any time (the earliest pending break).
    // All subsequent pending breaks MUST be "scheduled" (UPCOMING).
    let foundNextUp = false;
    for (let idx = 0; idx < schedule.length; idx++) {
      const slot = schedule[idx];
      if (slot.status === 'completed' || slot.status === 'skipped') {
        continue;
      }
      if (!foundNextUp) {
        slot.status = 'current';
        foundNextUp = true;
      } else {
        slot.status = 'scheduled';
      }
    }

    return schedule;
  } catch (err) {
    logger.error('Failed to generate daily schedule', { error: err, userId });
    throw err;
  }
}

/**
 * Fetch the active NEXT UP slot and countdown details.
 */
export async function getNextBreak(
  userId: string,
  timezone: string
): Promise<{ session: ScheduleSlot | null; total_schedule: ScheduleSlot[] }> {
  const now = new Date();
  const schedule = await generateDailySchedule(userId, now, timezone);
  const nextUp = schedule.find(s => s.status === 'current') || null;
  return {
    session: nextUp,
    total_schedule: schedule
  };
}
