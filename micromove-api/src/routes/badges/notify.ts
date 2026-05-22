import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/badges/user/{badge_id}/notify:
 *   post:
 *     summary: Mark a badge as notified (seen)
 *     description: Called after the badge unlock celebration modal is shown. Sets notified=true for the specified badge, owned by the authenticated user. Idempotent — safe to call multiple times.
 *     tags:
 *       - Badges
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: badge_id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The UUID of the badge to mark as notified
 *     responses:
 *       200:
 *         description: Badge marked as notified.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       401:
 *         description: Unauthenticated.
 *       404:
 *         description: user_badge record not found or ownership check failed.
 *       500:
 *         description: Internal server error.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { badge_id } = req.params;
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // RLS enforces ownership — the update will affect 0 rows if the badge
      // doesn't belong to this user, which we treat as 404.
      const { data, error: dbError } = await userClient
        .from('user_badges')
        .update({ notified: true })
        .eq('user_id', userId)
        .eq('badge_id', badge_id)
        .select('badge_id, notified')
        .single();

      if (dbError) {
        logger.error('Failed to mark badge as notified', { error: dbError, userId, badge_id });
        // PGRST116 = 0 rows returned (not owner or badge doesn't exist)
        if (dbError.code === 'PGRST116') {
          return error(res, 'Badge not found or you do not own it', 404, ErrorCodes.NOT_FOUND);
        }
        return error(res, 'Failed to update badge notification status', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { notified: true, badge_id: data?.badge_id }, 'Badge marked as notified');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
