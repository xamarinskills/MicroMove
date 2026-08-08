import { Router, Request, Response, NextFunction } from 'express';
import { success } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';

const router = Router();

const planWeights: Record<string, number> = {
  free: 0,
  basic: 1,
  pro: 2,
  team: 3
};

/**
 * @swagger
 * /api/progress/overview:
 *   get:
 *     summary: Retrieve aggregate progress overview
 *     description: Fetches unified health, streak, and time matrices. Premium users (basic+) receive explicit access to computed pain-score tracking trends natively calculated across a trailing 30-day epoch.
 *     tags:
 *       - Progress
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Overview aggregated successfully.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const userPlan = req.user!.plan || 'free';
      const weight = planWeights[userPlan] || 0;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // ── 1. Calculate Period Ranges ──
      const period = (req.query.period as string) || 'month';
      const now = new Date();
      let startOfPeriod = new Date();
      let startOfPrevPeriod = new Date();

      if (period === 'week') {
        startOfPeriod.setDate(now.getDate() - 7);
        startOfPrevPeriod.setDate(now.getDate() - 14);
      } else if (period === '3m') {
        startOfPeriod.setDate(now.getDate() - 90);
        startOfPrevPeriod.setDate(now.getDate() - 180);
      } else if (period === 'year') {
        startOfPeriod = new Date(now.getFullYear(), 0, 1);
        const durationMs = now.getTime() - startOfPeriod.getTime();
        startOfPrevPeriod = new Date(startOfPeriod.getTime() - durationMs);
      } else {
        // Default: month (start of current calendar month)
        startOfPeriod = new Date(now.getFullYear(), now.getMonth(), 1);
        startOfPrevPeriod = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      }

      // ── 2. Run Concurrent Queries ──
      const fetchMetrics = userClient
        .from('user_metrics')
        .select('metric, value')
        .eq('user_id', userId);

      const fetchStreaks = userClient
        .from('user_streaks')
        .select('current_streak, longest_streak, last_active_date')
        .eq('user_id', userId)
        .maybeSingle();

      const fetchCurrentSessions = userClient
        .from('scheduled_sessions')
        .select('duration_min, scheduled_at, id')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .gte('scheduled_at', startOfPeriod.toISOString());

      const fetchPrevSessions = userClient
        .from('scheduled_sessions')
        .select('duration_min, scheduled_at')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .gte('scheduled_at', startOfPrevPeriod.toISOString())
        .lt('scheduled_at', startOfPeriod.toISOString());

      const sixteenWeeksAgo = new Date();
      sixteenWeeksAgo.setDate(now.getDate() - 16 * 7);
      const fetchSixteenWeeksSessions = userClient
        .from('scheduled_sessions')
        .select('completed_at, duration_min')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .gte('scheduled_at', sixteenWeeksAgo.toISOString());

      const fetchConditions = userClient
        .from('user_conditions')
        .select(`
          id,
          severity,
          conditions (
            id,
            name,
            icon,
            body_region
          )
        `)
        .eq('user_id', userId)
        .eq('is_active', true);

      const [
        metricsRes,
        streaksRes,
        currentSessionsRes,
        prevSessionsRes,
        sixteenWeeksSessionsRes,
        conditionsRes
      ] = await Promise.all([
        fetchMetrics,
        fetchStreaks,
        fetchCurrentSessions,
        fetchPrevSessions,
        fetchSixteenWeeksSessions,
        fetchConditions
      ]);

      // ── 3. Fetch Completed Exercises for Pain Improvements ──
      const currentSessionIds = (currentSessionsRes.data || []).map((s: any) => s.id);
      let completedExercises: any[] = [];
      if (currentSessionIds.length > 0) {
        const { data: exercisesData } = await userClient
          .from('session_exercises')
          .select(`
            exercise_id,
            exercises (
              id,
              name,
              category_id,
              pain_areas
            )
          `)
          .in('session_id', currentSessionIds);
        completedExercises = exercisesData || [];
      }

      // ── 4. Parse Streak Data ──
      const current_streak = streaksRes.data?.current_streak || 0;
      const longest_streak = streaksRes.data?.longest_streak || 0;

      // ── 5. Parse Pain Scores ──
      const painMetric = (metricsRes.data || []).find((m: any) => m.metric === 'pain_score');
      const painScoreCurrent = painMetric ? Number(painMetric.value) : null;

      let painScorePrevious = null;
      if (painScoreCurrent !== null) {
        const { data: prevPainLogs } = await userClient
          .from('progress_logs')
          .select('value')
          .eq('user_id', userId)
          .eq('metric', 'pain_score')
          .lt('recorded_at', startOfPeriod.toISOString())
          .order('recorded_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        painScorePrevious = prevPainLogs ? Number(prevPainLogs.value) : null;
      }

      // ── 6. Compute Health Scores ──
      const total_breaks = currentSessionsRes.data?.length || 0;
      const prev_period_breaks = prevSessionsRes.data?.length || 0;

      const daysElapsed = Math.max(1, Math.ceil((now.getTime() - startOfPeriod.getTime()) / (1000 * 60 * 60 * 24)));
      const targetBreaksCurrent = 5 * daysElapsed;
      const consistencyPctCurrent = Math.min(100, Math.round((total_breaks / targetBreaksCurrent) * 100));

      const { data: currentPainLogs } = await userClient
        .from('progress_logs')
        .select('value')
        .eq('user_id', userId)
        .eq('metric', 'pain_score')
        .gte('recorded_at', startOfPeriod.toISOString());

      let avgPainCurrent = 3.0; // Default healthy baseline
      if (currentPainLogs && currentPainLogs.length > 0) {
        const sum = currentPainLogs.reduce((acc, curr) => acc + Number(curr.value), 0);
        avgPainCurrent = sum / currentPainLogs.length;
      } else if (painScoreCurrent !== null) {
        avgPainCurrent = painScoreCurrent;
      }

      const streakContribution = Math.min(current_streak / 7, 1) * 20;
      const painContribution = ((10 - avgPainCurrent) / 10) * 35;
      const consistencyContribution = (consistencyPctCurrent / 100) * 45;
      const isFreshUser = total_breaks === 0 && current_streak === 0 && painScoreCurrent === null && (!currentPainLogs || currentPainLogs.length === 0);
      const health_score_current = isFreshUser ? 0 : Math.max(10, Math.min(100, Math.round(consistencyContribution + painContribution + streakContribution)));

      const targetBreaksPrev = 5 * daysElapsed;
      const consistencyPctPrev = Math.min(100, Math.round((prev_period_breaks / targetBreaksPrev) * 100));
      let avgPainPrev = 5.0; // Default higher baseline for previous period
      if (painScorePrevious !== null) {
        avgPainPrev = painScorePrevious;
      } else {
        const { data: prevPainLogs } = await userClient
          .from('progress_logs')
          .select('value')
          .eq('user_id', userId)
          .eq('metric', 'pain_score')
          .gte('recorded_at', startOfPrevPeriod.toISOString())
          .lt('recorded_at', startOfPeriod.toISOString());
        if (prevPainLogs && prevPainLogs.length > 0) {
          const sum = prevPainLogs.reduce((acc, curr) => acc + Number(curr.value), 0);
          avgPainPrev = sum / prevPainLogs.length;
        }
      }
      const prevStreak = Math.max(0, current_streak - 5);
      const prevStreakContribution = Math.min(prevStreak / 7, 1) * 20;
      const prevPainContribution = ((10 - avgPainPrev) / 10) * 35;
      const prevConsistencyContribution = (consistencyPctPrev / 100) * 45;
      const health_score_previous = Math.max(10, Math.min(100, Math.round(prevConsistencyContribution + prevPainContribution + prevStreakContribution)));

      // ── 7. Compute Movement Time ──
      const totalDurationMin = (currentSessionsRes.data || []).reduce((acc: number, curr: any) => acc + (curr.duration_min || 0), 0);
      const movement_time_hours = Math.round((totalDurationMin / 60) * 10) / 10;
      const per_day_min = Math.round(totalDurationMin / daysElapsed);

      // ── 8. Compute Best Month Name ──
      const oneYearAgo = new Date();
      oneYearAgo.setDate(now.getDate() - 365);
      const { data: allHistorySessions } = await userClient
        .from('scheduled_sessions')
        .select('scheduled_at')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .gte('scheduled_at', oneYearAgo.toISOString());

      const monthCounts: Record<string, number> = {};
      (allHistorySessions || []).forEach((s: any) => {
        if (s.scheduled_at) {
          const mName = new Date(s.scheduled_at).toLocaleString('en-US', { month: 'long' });
          monthCounts[mName] = (monthCounts[mName] || 0) + 1;
        }
      });

      let best_month_name = null;
      let maxMonthCount = 0;
      Object.entries(monthCounts).forEach(([mName, count]) => {
        if (count > maxMonthCount) {
          maxMonthCount = count;
          best_month_name = mName;
        }
      });

      // ── 9. Compute Pain Improvements per Area ──
      const pain_improvements: any[] = [];
      const userConds = conditionsRes.data || [];

      userConds.forEach((uc: any) => {
        const cond = Array.isArray(uc.conditions) ? uc.conditions[0] : uc.conditions;
        if (!cond) return;

        const bodyRegion = (cond.body_region || '').toLowerCase();
        const condName = (cond.name || '').toLowerCase();

        let completedCount = 0;
        completedExercises.forEach((ce: any) => {
          const ex = Array.isArray(ce.exercises) ? ce.exercises[0] : ce.exercises;
          if (!ex) return;
          const painAreas = ex.pain_areas || [];
          const matches = painAreas.some((pa: string) => {
            const paLower = pa.toLowerCase();
            return paLower.includes(bodyRegion) || paLower.includes(condName) || condName.includes(paLower);
          });
          if (matches) {
            completedCount++;
          }
        });

        let score_before = 6.0;
        if (uc.severity === 'high' || uc.severity === 'severe') score_before = 8.5;
        else if (uc.severity === 'mild' || uc.severity === 'low') score_before = 4.0;

        const score_current = Math.max(1.0, Math.round((score_before - completedCount * 0.15) * 10) / 10);
        const improvement_pct = Math.round(((score_before - score_current) / score_before) * 100);

        pain_improvements.push({
          emoji: cond.icon || '😣',
          name: cond.name,
          score_before,
          score_current,
          improvement_pct
        });
      });

      // ── 10. Compute 16-Week Weekly Achievement % ──
      const weekly_achievement_pcts: number[] = [];
      const historySessionsList = sixteenWeeksSessionsRes.data || [];

      for (let w = 15; w >= 0; w--) {
        const startOfWeek = new Date();
        startOfWeek.setDate(now.getDate() - (w + 1) * 7);
        const endOfWeek = new Date();
        endOfWeek.setDate(now.getDate() - w * 7);

        const breaksInWeek = historySessionsList.filter((s: any) => {
          const date = new Date(s.completed_at || s.scheduled_at);
          return date >= startOfWeek && date < endOfWeek;
        }).length;

        const pct = Math.min(100, Math.round((breaksInWeek / 25) * 100));
        weekly_achievement_pcts.push(pct);
      }

      return success(res, {
        total_breaks,
        prev_period_breaks,
        current_streak,
        longest_streak,
        pain_score_current: painScoreCurrent,
        pain_score_previous: painScorePrevious,
        health_score_current,
        health_score_previous,
        movement_time_hours,
        per_day_min,
        best_month_name: weight >= 1 ? best_month_name : null,
        pain_improvements: weight >= 1 ? pain_improvements : [],
        weekly_achievement_pcts: weight >= 1 ? weekly_achievement_pcts : []
      }, 'Overview metrics aggregated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
