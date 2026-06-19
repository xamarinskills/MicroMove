import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/badges/user/unnotified:
 *   get:
 *     summary: Get unnotified (unseen) earned badges
 *     description: Returns all badges earned by the authenticated user that have not yet been marked as notified. Used to trigger the badge unlock celebration overlay on the frontend.
 *     tags:
 *       - Badges
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Unnotified badges retrieved successfully.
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

      const { data, error: dbError } = await userClient
        .from('user_badges')
        .select(`
          earned_at,
          badges (
            id,
            name,
            slug,
            description,
            icon_url,
            category,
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
        .eq('notified', false)
        .order('earned_at', { ascending: true });

      if (dbError) {
        logger.error('Failed to fetch unnotified badges', { error: dbError, userId });
        return error(res, 'Failed to load unnotified badges', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const badges = (data || []).map((ub: any) => ({
        ...(Array.isArray(ub.badges) ? ub.badges[0] : ub.badges),
        earned_at: ub.earned_at
      }));

      return success(res, { badges, count: badges.length }, 'Unnotified badges retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
