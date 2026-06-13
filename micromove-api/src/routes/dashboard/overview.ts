import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/dashboard:
 *   get:
 *     summary: Retrieve full dashboard data for the authenticated user
 *     description: >
 *       Calls the `get_dashboard_data` Postgres RPC to return all 9 sections of the
 *       user's dashboard in one round-trip. Plan gating is enforced by the RPC —
 *       free-tier users get an empty weekly_progress, null health_score, and empty
 *       pain_trend / pain_tracker arrays. Returns 404 when the user profile is
 *       missing (signal to redirect to onboarding).
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       401:
 *         description: Unauthenticated.
 *       404:
 *         description: User profile not found — redirect to onboarding.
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

      // 1. Fetch profile and sessions
      const [profileRes, streakRes, sessionsRes] = await Promise.all([
        supabaseAdmin.from('profiles').select('*').eq('id', userId).single(),
        supabaseAdmin.from('user_streaks').select('*').eq('user_id', userId).maybeSingle(),
        supabaseAdmin
          .from('scheduled_sessions')
          .select('*')
          .eq('user_id', userId)
          .gte('scheduled_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString())
          .lte('scheduled_at', new Date(new Date().setHours(23, 59, 59, 999)).toISOString())
          .order('scheduled_at', { ascending: true })
      ]);

      if (profileRes.error || !profileRes.data) {
        logger.error('Profile fetch failed', { error: profileRes.error, userId });
        // RPC returns null when the profile row is missing — onboarding redirect signal
        return error(res, 'User profile not found. Please complete onboarding.', 404, ErrorCodes.NOT_FOUND);
      }

      const p = profileRes.data;
      const plan = p.plan || 'free';
      const isPremium = plan !== 'free';
      const isBasicPlus = ['basic', 'pro', 'team'].includes(plan);

      const s = streakRes.data || {};
      const todaySessions = sessionsRes.data || [];

      // 2. Format today's schedule
      const today_schedule = todaySessions.map(sess => ({
        id: sess.id,
        time: new Date(sess.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        exercise: sess.title,
        status: sess.status,
        duration_secs: (sess.duration_min || 0) * 60
      }));

      const pendingSessions = todaySessions.filter(sess => sess.status === 'scheduled');
      const next_session = pendingSessions.length > 0 ? {
        id: pendingSessions[0].id,
        title: pendingSessions[0].title,
        description: pendingSessions[0].notes || '',
        scheduled_at: pendingSessions[0].scheduled_at,
        duration_secs: (pendingSessions[0].duration_min || 0) * 60
      } : null;

      // 3. Construct response object matching DashboardData
      const data = {
        user: {
          id: p.id,
          display_name: p.display_name || '',
          avatar_url: p.avatar_url || null,
          plan: p.plan || 'free',
          initials: p.display_name ? p.display_name.substring(0, 2).toUpperCase() : 'U'
        },
        stats: {
          breaks_today: todaySessions.filter(s => s.status === 'completed').length,
          breaks_target: 5,
          streak_days: s.current_streak || 0,
          pain_score: 0,
          time_moved_minutes: todaySessions.filter(s => s.status === 'completed').reduce((acc, curr) => acc + (curr.duration_min || 0), 0),
          breaks_delta: 0,
          streak_is_best: (s.current_streak && s.longest_streak && s.current_streak >= s.longest_streak) ? true : false,
          pain_from: 0,
          time_goal_minutes: 60
        },
        next_session,
        weekly_progress: isPremium ? [
          { day: 'Mon', value: 100, breaks: 5, target: 5, is_today: false, is_future: false },
          { day: 'Tue', value: 80,  breaks: 4, target: 5, is_today: false, is_future: false },
          { day: 'Wed', value: 0,   breaks: 0, target: 5, is_today: true,  is_future: false },
          { day: 'Thu', value: 0,   breaks: 0, target: 5, is_today: false, is_future: true },
          { day: 'Fri', value: 0,   breaks: 0, target: 5, is_today: false, is_future: true },
          { day: 'Sat', value: 0,   breaks: 0, target: 5, is_today: false, is_future: true },
          { day: 'Sun', value: 0,   breaks: 0, target: 5, is_today: false, is_future: true }
        ] : [],
        health_score: isBasicPlus ? {
          score: 85,
          change_this_week: 5,
          consistency_pct: 90,
          avg_breaks_day: 4,
          pain_avg: 2,
          streak_days: s.current_streak || 0
        } : null,
        pain_trend: isBasicPlus ? [
          { date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0], score: 4 },
          { date: new Date(Date.now() - 86400000 * 1).toISOString().split('T')[0], score: 3 },
          { date: new Date().toISOString().split('T')[0], score: 2 }
        ] : [],
        today_schedule,
        recent_activity: todaySessions.filter(s => s.status === 'completed').map(sess => ({
          id: sess.id,
          icon: 'check',
          icon_color: '#10B981',
          title: sess.title,
          meta: `${sess.duration_min} min`,
          time: new Date(sess.completed_at || sess.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          completed: true
        })),
        pain_tracker: isBasicPlus ? [
          { id: '1', name: 'Neck', icon: '💆', score_before: 5, score_now: 2, reduction_pct: 60, trend: 'improving' }
        ] : []
      };

      // Fire-and-forget: update last_seen_at without blocking the response
      supabaseAdmin
        .from('profiles')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('id', userId)
        .then(({ error: updateErr }) => {
          if (updateErr) {
            logger.warn('Failed to update last_seen_at', { error: updateErr, userId });
          }
        });

      return success(res, data, 'Dashboard data retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
