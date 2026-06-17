import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/badges:
 *   get:
 *     summary: List all public badges
 *     description: Returns all non-secret badges available in the system. Optionally filter by category. Heavily cached.
 *     tags:
 *       - Badges
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter badges by category slug
 *     responses:
 *       200:
 *         description: Badges retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { category } = req.query;

      let query = supabaseAnon
        .from('badges')
        .select(`
          id, name, slug, description, icon_url, category, condition_type, condition_value, points,
          emoji, difficulty, tooltip, visual_theme, accent_color, progress_color, card_border_color,
          status_type, display_order, is_featured, gradient_start, gradient_end, category_label
        `)
        .eq('is_secret', false)
        .order('display_order', { ascending: true });

      if (category && typeof category === 'string') {
        query = query.eq('category', category);
      }

      const { data, error: dbError } = await query;

      if (dbError) {
        logger.error('Failed to fetch badges list', { error: dbError });
        return error(res, 'Failed to load badges', 500, ErrorCodes.INTERNAL_ERROR);
      }

      res.setHeader('Cache-Control', 'public, max-age=3600');
      return success(res, { badges: data || [] }, 'Badges retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
