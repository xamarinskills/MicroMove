import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/badges/user:
 *   get:
 *     summary: Get current user's earned badges and points total
 *     description: Returns all badges earned by the authenticated user, joined with badge details, plus streaks total_points and an unnotified count.
 *     tags:
 *       - Badges
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User badge data retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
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

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const [badgesResult, streakResult, allBadgesResult] = await Promise.all([
        userClient
          .from('user_badges')
          .select(`
            earned_at,
            notified,
            badges (
              id,
              name,
              slug,
              description,
              icon_url,
              category,
              condition_type,
              condition_value,
              points,
              emoji,
              difficulty,
              tooltip,
              visual_theme,
              accent_color,
              progress_color,
              card_border_color,
              status_type,
              display_order,
              is_featured,
              gradient_start,
              gradient_end,
              category_label
            )
          `)
          .eq('user_id', userId)
          .order('earned_at', { ascending: false }),

        userClient
          .from('user_streaks')
          .select('total_points, total_sessions, longest_streak, current_streak')
          .eq('user_id', userId)
          .maybeSingle(),

        userClient
          .from('badges')
          .select(`
            id, name, slug, description, icon_url, category, condition_type, condition_value, points,
            emoji, difficulty, tooltip, visual_theme, accent_color, progress_color, card_border_color,
            status_type, display_order, is_featured, gradient_start, gradient_end, category_label
          `)
          .eq('is_secret', false)
          .order('display_order', { ascending: true })
      ]);

      if (badgesResult.error) {
        logger.error('Failed to fetch user badges', { error: badgesResult.error, userId });
        return error(res, 'Failed to load user badges', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (allBadgesResult.error) {
        logger.error('Failed to fetch public badges catalog', { error: allBadgesResult.error, userId });
        return error(res, 'Failed to load badges catalog', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const earned = (badgesResult.data || []).map((ub: any) => ({
        ...(Array.isArray(ub.badges) ? ub.badges[0] : ub.badges),
        earned_at: ub.earned_at,
        notified: ub.notified
      }));

      const unnotified_count = earned.filter((b: any) => !b.notified).length;

      const total_sessions = streakResult.data?.total_sessions ?? 0;
      const longest_streak = streakResult.data?.longest_streak ?? 0;
      const earnedIds = new Set(earned.map((b: any) => b.id));
      const in_progress: any[] = [];

      if (allBadgesResult.data) {
        for (const badge of allBadgesResult.data) {
          if (earnedIds.has(badge.id)) {
            continue;
          }

          let progress_pct = 0;
          if (badge.condition_type === 'session_count' && badge.condition_value) {
            progress_pct = Math.min(100, Math.round((total_sessions / badge.condition_value) * 100));
          } else if (badge.condition_type === 'streak_days' && badge.condition_value) {
            progress_pct = Math.min(100, Math.round((longest_streak / badge.condition_value) * 100));
          }

          if (progress_pct > 0) {
            in_progress.push({
              id: badge.id,
              badge_id: badge.id,
              progress_pct
            });
          }
        }
      }

      return success(res, {
        earned,
        in_progress,
        total_earned: earned.length,
        total_points: streakResult.data?.total_points ?? 0,
        unnotified_count
      }, 'User badges retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
