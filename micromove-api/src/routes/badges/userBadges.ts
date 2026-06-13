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

      const [badgesResult, streakResult] = await Promise.all([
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
              points
            )
          `)
          .eq('user_id', userId)
          .order('earned_at', { ascending: false }),

        userClient
          .from('user_streaks')
          .select('total_points')
          .eq('user_id', userId)
          .single()
      ]);

      if (badgesResult.error) {
        logger.error('Failed to fetch user badges', { error: badgesResult.error, userId });
        return error(res, 'Failed to load user badges', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const earned = (badgesResult.data || []).map((ub: any) => ({
        ...(Array.isArray(ub.badges) ? ub.badges[0] : ub.badges),
        earned_at: ub.earned_at,
        notified: ub.notified
      }));

      const unnotified_count = earned.filter((b: any) => !b.notified).length;

      return success(res, {
        earned,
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
