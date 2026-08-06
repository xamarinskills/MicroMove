import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

export interface WellnessScoreResult {
  score: number;
  break_completion: number;
  exercise_completion: number;
  time_moved: number;
  hydration: number;
  streak: number;
  trend_vs_yesterday: string;
  label: string;
  disclaimer: string;
}

/**
 * Calculates the Estimated Wellness Improvement Score (0–100%)
 * based on healthy work habits & daily activity:
 * - Break Completion (40%)
 * - Exercise Completion (25%)
 * - Time Moved (15%)
 * - Hydration (10%)
 * - Daily Streak (10%)
 *
 * This score is a non-medical estimation of habit consistency.
 */
export async function calculateWellnessScore(
  userId: string,
  userTz: string = 'America/New_York'
): Promise<WellnessScoreResult> {
  try {
    const now = new Date();

    // Determine local today start (midnight)
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: userTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const todayStr = formatter.format(now);
    const todayStart = new Date(`${todayStr}T00:00:00.000Z`);

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = formatter.format(yesterday);
    const yesterdayStart = new Date(`${yesterdayStr}T00:00:00.000Z`);

    // Parallel data fetch
    const [
      sessionsRes,
      yesterdaySessionsRes,
      goalsRes,
      hydGoalsRes,
      hydLogsRes,
      yesterdayHydLogsRes,
      streakRes,
    ] = await Promise.all([
      // Today sessions
      supabaseAdmin
        .from('scheduled_sessions')
        .select('id, title, status, duration_min, completed_at, scheduled_at')
        .eq('user_id', userId)
        .gte('scheduled_at', todayStart.toISOString())
        .neq('status', 'cancelled'),

      // Yesterday sessions (for trend)
      supabaseAdmin
        .from('scheduled_sessions')
        .select('id, status, duration_min')
        .eq('user_id', userId)
        .gte('scheduled_at', yesterdayStart.toISOString())
        .lt('scheduled_at', todayStart.toISOString())
        .eq('status', 'completed'),

      // Goals
      supabaseAdmin
        .from('goals')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active'),

      // Hydration goal
      supabaseAdmin
        .from('hydration_goals')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle(),

      // Today hydration logs
      supabaseAdmin
        .from('hydration_logs')
        .select('amount_ml')
        .eq('user_id', userId)
        .gte('logged_at', todayStart.toISOString()),

      // Yesterday hydration logs
      supabaseAdmin
        .from('hydration_logs')
        .select('amount_ml')
        .eq('user_id', userId)
        .gte('logged_at', yesterdayStart.toISOString())
        .lt('logged_at', todayStart.toISOString()),

      // Streaks
      supabaseAdmin
        .from('user_streaks')
        .select('current_streak')
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    // 1. Break Completion (40%)
    let breaks_target = 5;
    let time_goal_minutes = 60;
    const activeGoals = goalsRes.data || [];
    const breaksGoal = activeGoals.find(
      (g) => g.metric === 'breaks_count' || g.title?.toLowerCase().includes('breaks')
    );
    if (breaksGoal) breaks_target = Number(breaksGoal.target_value);

    const timeGoal = activeGoals.find(
      (g) =>
        g.metric === 'duration_min' ||
        g.title?.toLowerCase().includes('time') ||
        g.title?.toLowerCase().includes('duration')
    );
    if (timeGoal) time_goal_minutes = Number(timeGoal.target_value);

    const todaySessions = sessionsRes.data || [];
    const completedSessions = todaySessions.filter((s) => s.status === 'completed');
    const breaks_today = completedSessions.length;
    const break_completion = Math.min(100, Math.round((breaks_today / Math.max(1, breaks_target)) * 100));

    // 2. Exercise Completion (25%)
    const totalScheduled = todaySessions.length;
    const uniqueExercisesCompleted = new Set(
      completedSessions.map((s) => s.title).filter(Boolean)
    ).size;
    const exercise_completion = totalScheduled > 0
      ? Math.min(100, Math.round((uniqueExercisesCompleted / Math.max(1, totalScheduled)) * 100))
      : (breaks_today > 0 ? 100 : 0);

    // 3. Time Moved (15%)
    const time_moved_today = completedSessions.reduce(
      (sum, s) => sum + (s.duration_min || 0),
      0
    );
    const time_moved = Math.min(100, Math.round((time_moved_today / Math.max(1, time_goal_minutes)) * 100));

    // 4. Hydration (10%)
    const hydGoal = hydGoalsRes.data || { daily_goal_ml: 2000, glass_size_ml: 250 };
    const daily_goal_ml = hydGoal.daily_goal_ml || 2000;
    const glass_size_ml = hydGoal.glass_size_ml || 250;
    const target_glasses = Math.ceil(daily_goal_ml / glass_size_ml);

    const todayHydMl = (hydLogsRes.data || []).reduce(
      (sum, log) => sum + (log.amount_ml || 0),
      0
    );
    const glasses_today = Math.floor(todayHydMl / glass_size_ml);
    const hydration = Math.min(100, Math.round((glasses_today / Math.max(1, target_glasses)) * 100));

    // 5. Daily Streak (10%)
    const current_streak = streakRes.data?.current_streak || 0;
    const streak = Math.min(100, Math.round((current_streak / 7) * 100));

    // Weighted Total Score Formula
    const rawScore =
      0.40 * break_completion +
      0.25 * exercise_completion +
      0.15 * time_moved +
      0.10 * hydration +
      0.10 * streak;

    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    // Calculate Yesterday's Score for Trend
    const yesterdayBreaks = (yesterdaySessionsRes.data || []).length;
    const yesterdayBreakComp = Math.min(100, Math.round((yesterdayBreaks / Math.max(1, breaks_target)) * 100));
    const yesterdayHydMl = (yesterdayHydLogsRes.data || []).reduce(
      (sum, log) => sum + (log.amount_ml || 0),
      0
    );
    const yesterdayGlasses = Math.floor(yesterdayHydMl / glass_size_ml);
    const yesterdayHydComp = Math.min(100, Math.round((yesterdayGlasses / Math.max(1, target_glasses)) * 100));
    const yesterdayScore = Math.round(
      0.40 * yesterdayBreakComp + 0.25 * yesterdayBreakComp + 0.15 * yesterdayBreakComp + 0.10 * yesterdayHydComp + 0.10 * streak
    );

    const scoreDelta = score - yesterdayScore;
    const trend_vs_yesterday = scoreDelta > 0 ? `+${scoreDelta}%` : scoreDelta < 0 ? `${scoreDelta}%` : '0%';

    return {
      score,
      break_completion,
      exercise_completion,
      time_moved,
      hydration,
      streak,
      trend_vs_yesterday,
      label: 'Estimated Wellness Improvement',
      disclaimer: 'This score estimates how today\'s healthy habits help reduce the risk of desk-related discomfort over time.',
    };
  } catch (err: any) {
    logger.error('Error calculating wellness score', { error: err.message, userId });
    return {
      score: 0,
      break_completion: 0,
      exercise_completion: 0,
      time_moved: 0,
      hydration: 0,
      streak: 0,
      trend_vs_yesterday: '0%',
      label: 'Estimated Wellness Improvement',
      disclaimer: 'This score estimates how today\'s healthy habits help reduce the risk of desk-related discomfort over time.',
    };
  }
}
