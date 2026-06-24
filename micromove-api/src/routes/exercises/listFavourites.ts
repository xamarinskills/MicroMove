import { Router, Request, Response, NextFunction } from 'express';

import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/exercises/favourites:
 *   get:
 *     summary: List user's favourite exercises
 *     description: Retrieves all exercises that the authenticated user has favourited, including primary media and categories.
 *     tags:
 *       - Exercises
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved favourite exercises.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       401:
 *         description: Unauthenticated.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // Ensure RLS works securely, we are querying on user_favourite_exercises.
      // We pass req.token into a scoped client to enforce proper RLS
      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbError } = await userClient
        .from('user_favourite_exercises')
        .select(`
          created_at,
          exercises (
            *,
            exercise_categories (*),
            exercise_media (*)
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (dbError) {
        logger.error('Failed to fetch user favourite exercises', { error: dbError, userId });
        return error(
          res,
          'Failed to load favourite exercises',
          500,
          ErrorCodes.INTERNAL_ERROR
        );
      }

      // Supabase natively joins the arrays. We manually prune media to return 'primary only' if needed
      // based on UI expectations, or just return the full payload.
      const transformed = (data || []).map((fav: any) => {
        const exercise = Array.isArray(fav.exercises) ? fav.exercises[0] : fav.exercises;
        
        // Isolate primary media if available
        let primaryMedia = null;
        if (exercise && Array.isArray(exercise.exercise_media)) {
          primaryMedia = exercise.exercise_media.find((m: any) => m.is_primary) || exercise.exercise_media[0] || null;
        }

        // Normalise Supabase join column name: exercise_categories → category
        const { exercise_categories, exercise_media, ...rest } = exercise ?? {};

        return {
          ...rest,
          category: Array.isArray(exercise_categories) ? exercise_categories[0] : exercise_categories,
          media: primaryMedia ? [primaryMedia] : [],
          is_favourite: true,
          favourited_at: fav.created_at
        };
      });

      return success(res, transformed, 'Favourite exercises retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
