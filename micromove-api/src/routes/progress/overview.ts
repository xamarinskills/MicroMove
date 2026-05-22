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

      // Define concurrent logical queries cleanly
      const fetchMetrics = userClient
        .from('user_metrics')
        .select('*')
        .eq('user_id', userId);

      const fetchStreaks = userClient
        .from('user_streaks')
        .select('current_streak, highest_streak, last_activity_date')
        .eq('user_id', userId)
        .single();

      // Aggregate counts (we safely evaluate using memory limit checks, or pull native groupings if implemented)
      // Usually standard tracking logs record active minutes/counts. 
      // We'll scrape progress_logs mapping session durations and explicitly check dates.
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const fetchLogs = userClient
        .from('progress_logs')
        .select('metric, value, recorded_at')
        .eq('user_id', userId)
        .gte('recorded_at', startOfMonth.toISOString());

      // ── Resolve concurrently ──
      const [
        { data: metrics },
        { data: streaks },
        { data: logs }
      ] = await Promise.all([fetchMetrics, fetchStreaks, fetchLogs]);

      // ── Safely parse logical matrices ──
      const healthScoreMetric = (metrics || []).find((m: any) => m.metric_name === 'health_score');
      let painScoreCurrent = null;
      let painScore30DaysAgo = null;
      let painImprovementPct = null;

      // Extract aggregations logic from log outputs natively
      let totalBreaks = 0;
      let totalTimeMovedMin = 0;

      (logs || []).forEach((log: any) => {
         if (log.metric === 'break_completed') totalBreaks++;
         if (log.metric === 'duration_min') totalTimeMovedMin += Number(log.value) || 0;
      });

      // ── Apply Plan Logic Gate strictly isolating Pain Score trends ──
      if (weight >= 1) { // basic+ only
         const painCurrentMetric = (metrics || []).find((m: any) => m.metric_name === 'pain_score');
         if (painCurrentMetric) {
             painScoreCurrent = painCurrentMetric.value;
             // Calculate 30-day epoch drift logically
             const thirtyDaysAgo = new Date();
             thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
             
             // Fetch trailing data explicitly
             const { data: trailingData } = await userClient
               .from('progress_logs')
               .select('value')
               .eq('user_id', userId)
               .eq('metric', 'pain_score')
               .lte('recorded_at', thirtyDaysAgo.toISOString())
               .order('recorded_at', { ascending: false })
               .limit(1)
               .single();
               
             painScore30DaysAgo = trailingData ? Number(trailingData.value) : null;

             if (painScoreCurrent !== null && painScore30DaysAgo !== null && painScore30DaysAgo !== 0) {
                 painImprovementPct = ((painScore30DaysAgo - painScoreCurrent) / painScore30DaysAgo) * 100; // Lower pain is better
             }
         }
      }

      return success(res, {
        health_score: healthScoreMetric ? Number(healthScoreMetric.value) : null,
        streak: streaks ? streaks.current_streak : 0,
        total_breaks_this_month: totalBreaks,
        total_time_moved_min: totalTimeMovedMin,
        pain_score_current: painScoreCurrent,
        pain_score_30_days_ago: painScore30DaysAgo,
        pain_improvement_pct: painImprovementPct
      }, 'Overview metrics aggregated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
