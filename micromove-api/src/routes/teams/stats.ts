import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

const PREMIUM_PLANS = ['pro', 'team'];

/**
 * @swagger
 * /api/teams/{teamId}/stats:
 *   get:
 *     summary: HR wellness dashboard for a team (coach+)
 *     description: >
 *       Aggregates wellness metrics across all team members including break counts,
 *       average pain score, participation rate, and a per-member breakdown.
 *       Requires premium (pro/team) plan and coach role.
 *     tags:
 *       - Teams
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: teamId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Team wellness stats retrieved.
 *       403:
 *         description: Insufficient role or plan.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  requireTeamRole('coach'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const teamId = req.params.teamId;
      const userPlan = req.user!.plan || 'free';

      // Plan gate
      if (!PREMIUM_PLANS.includes(userPlan)) {
        return error(
          res,
          'Team wellness stats require a Pro or Team plan.',
          403,
          ErrorCodes.FORBIDDEN
        );
      }

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch all members first
      const { data: members, error: membersErr } = await userClient
        .from('team_members')
        .select('user_id')
        .eq('team_id', teamId);

      if (membersErr) {
        logger.error('Failed to load team members for stats', { error: membersErr, teamId });
        return error(res, 'Failed to load team stats', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const memberIds = (members || []).map((m: any) => m.user_id);
      const totalMembers = memberIds.length;

      if (totalMembers === 0) {
        return success(res, {
          total_members: 0,
          breaks_this_week: 0,
          breaks_this_month: 0,
          avg_pain_score: null,
          participation_rate_pct: 0,
          leaderboard: [],
          per_member: []
        }, 'Team stats retrieved (no members)');
      }

      const weekAgo  = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);   weekAgo.setHours(0,0,0,0);
      const monthAgo = new Date(); monthAgo.setDate(monthAgo.getDate() - 30); monthAgo.setHours(0,0,0,0);

      // Parallel data fetches
      const [streaksRes, sessionWeekRes, sessionMonthRes, painRes] = await Promise.all([
        // Streaks + points (for leaderboard + per-member)
        supabaseAnon
          .from('user_streaks')
          .select('user_id, current_streak, total_points')
          .in('user_id', memberIds),

        // Sessions completed this week (breaks)
        supabaseAnon
          .from('scheduled_sessions')
          .select('user_id')
          .in('user_id', memberIds)
          .eq('status', 'completed')
          .gte('completed_at', weekAgo.toISOString()),

        // Sessions completed this month
        supabaseAnon
          .from('scheduled_sessions')
          .select('user_id')
          .in('user_id', memberIds)
          .eq('status', 'completed')
          .gte('completed_at', monthAgo.toISOString()),

        // Latest pain scores per member
        supabaseAnon
          .from('user_metrics')
          .select('user_id, value')
          .in('user_id', memberIds)
          .eq('metric_name', 'pain_score')
      ]);

      // Build lookup maps
      const streakMap: Record<string, any>  = {};
      (streaksRes.data  || []).forEach((r: any) => { streakMap[r.user_id] = r; });

      const weekBreaksByUser: Record<string, number> = {};
      (sessionWeekRes.data || []).forEach((r: any) => {
        weekBreaksByUser[r.user_id] = (weekBreaksByUser[r.user_id] || 0) + 1;
      });

      const monthBreaksByUser: Record<string, number> = {};
      (sessionMonthRes.data || []).forEach((r: any) => {
        monthBreaksByUser[r.user_id] = (monthBreaksByUser[r.user_id] || 0) + 1;
      });

      const painMap: Record<string, number | null> = {};
      (painRes.data || []).forEach((r: any) => { painMap[r.user_id] = r.value; });

      // Aggregates
      const breaksThisWeek  = Object.values(weekBreaksByUser).reduce((a, b) => a + b, 0);
      const breaksThisMonth = Object.values(monthBreaksByUser).reduce((a, b) => a + b, 0);

      const painValues = Object.values(painMap).filter((v): v is number => v !== null);
      const avgPainScore = painValues.length > 0
        ? Math.round((painValues.reduce((a, b) => a + b, 0) / painValues.length) * 10) / 10
        : null;

      const activeThisWeek = new Set(Object.keys(weekBreaksByUser)).size;
      const participationRatePct = totalMembers > 0
        ? Math.round((activeThisWeek / totalMembers) * 100)
        : 0;

      // Leaderboard top 10
      const leaderboard = memberIds
        .map((uid: string) => ({ user_id: uid, total_points: streakMap[uid]?.total_points ?? 0 }))
        .sort((a: any, b: any) => b.total_points - a.total_points)
        .slice(0, 10)
        .map((entry: any, idx: number) => ({ rank: idx + 1, ...entry }));

      // Per-member breakdown
      const perMember = memberIds.map((uid: string) => ({
        user_id:        uid,
        current_streak: streakMap[uid]?.current_streak ?? 0,
        breaks_week:    weekBreaksByUser[uid] ?? 0,
        pain_score:     painMap[uid] ?? null
      }));

      return success(res, {
        total_members:          totalMembers,
        breaks_this_week:       breaksThisWeek,
        breaks_this_month:      breaksThisMonth,
        avg_pain_score:         avgPainScore,
        participation_rate_pct: participationRatePct,
        leaderboard,
        per_member:             perMember
      }, 'Team wellness stats retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
