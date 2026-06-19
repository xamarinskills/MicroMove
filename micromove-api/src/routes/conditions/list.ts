import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/conditions:
 *   get:
 *     summary: List all conditions
 *     description: Retrieves publicly readable conditions. Supports filtering by body_region and text search.
 *     tags:
 *       - Conditions
 *     parameters:
 *       - in: query
 *         name: body_region
 *         schema:
 *           type: string
 *         description: Filter conditions specifically impacting a body region
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Full text search against the condition name
 *     responses:
 *       200:
 *         description: Successfully retrieved conditions array.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 */
router.get(
  '/',
  generalLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body_region, search } = req.query;

      let query = supabaseAnon
        .from('conditions')
        .select(`
          id, name, slug, description, body_region, icon,
          category, category_label, severity, medical_alias, exercise_count,
          accent_color, severity_color, gradient_start, gradient_end, is_featured, display_order,
          short_cause, tags
        `)
        .order('display_order', { ascending: true });

      if (body_region && typeof body_region === 'string') {
        query = query.eq('body_region', body_region);
      }

      if (search && typeof search === 'string' && search.trim() !== '') {
        query = query.ilike('name', `%${search.trim()}%`);
      }

      const { data, error: dbError } = await query;

      if (dbError) {
        logger.error('Failed to fetch conditions list', { error: dbError });
        return error(
          res,
          'Failed to load conditions',
          500,
          ErrorCodes.INTERNAL_ERROR
        );
      }

      res.setHeader('Cache-Control', 'public, max-age=3600');
      return success(res, { conditions: data || [] }, 'Conditions retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
