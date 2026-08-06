import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * GET /api/exercises/featured
 * Returns one exercise personalized to the user's active pain conditions.
 * Falls back to a random active exercise if no conditions are set.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // Get user's active conditions to personalize the exercise selection
      const { data: userConditions } = await supabaseAdmin
        .from('user_conditions')
        .select('conditions(name, category)')
        .eq('user_id', userId)
        .eq('is_active', true);

      const conditionCategories: string[] = (userConditions ?? [])
        .map((uc: any) => uc.conditions?.category)
        .filter((cat: any): cat is string => typeof cat === 'string' && cat.length > 0);

      // Build exercise query — try to match user's conditions first
      let exerciseQuery = supabaseAdmin
        .from('exercises')
        .select('id, name, slug, duration_sec, category, thumbnail_url, description')
        .eq('is_active', true);

      if (conditionCategories.length > 0) {
        exerciseQuery = exerciseQuery.in('category', conditionCategories);
      }

      const { data: exercises, error: exError } = await exerciseQuery.limit(20);

      if (exError) {
        logger.error('Failed to fetch featured exercise', { error: exError.message, userId });
        return error(res, 'Failed to fetch exercise', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // If no condition-matched exercises found, fall back to all exercises
      let pool = exercises ?? [];
      if (pool.length === 0) {
        const { data: allExercises } = await supabaseAdmin
          .from('exercises')
          .select('id, name, slug, duration_sec, category, thumbnail_url, description')
          .eq('is_active', true)
          .limit(20);
        pool = allExercises ?? [];
      }

      if (pool.length === 0) {
        return error(res, 'No exercises available', 404, ErrorCodes.NOT_FOUND);
      }

      // Pick a random exercise from the pool
      const featured = pool[Math.floor(Math.random() * pool.length)];

      return success(res, featured, 'Featured exercise retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
