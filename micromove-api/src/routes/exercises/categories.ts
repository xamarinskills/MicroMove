import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/exercises/categories:
 *   get:
 *     summary: List all exercise categories
 *     description: Retrieves all exercise categories ordered by sort_order. This endpoint is public and heavily cached.
 *     tags:
 *       - Exercises
 *     responses:
 *       200:
 *         description: Successfully retrieved categories.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       429:
 *         description: Too many requests.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/',
  generalLimiter,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const { data, error: dbError } = await supabaseAnon
        .from('exercise_categories')
        .select('*')
        .order('sort_order', { ascending: true });

      if (dbError) {
        logger.error('Failed to fetch exercise categories', { error: dbError });
        return error(
          res,
          'Failed to load categories',
          500,
          ErrorCodes.INTERNAL_ERROR
        );
      }

      // Add heavy cache control layer
      res.setHeader('Cache-Control', 'public, max-age=3600');

      return success(res, data, 'Categories retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
