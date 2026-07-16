import { Router, Request, Response, NextFunction } from 'express';
import { error, success, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/exercises/{id}/favourite:
 *   post:
 *     summary: Favourite an exercise
 *     description: Adds an exercise to the authenticated user's favourites list. Idempotent (safe to call multiple times).
 *     tags:
 *       - Exercises
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The UUID of the exercise to favourite
 *     responses:
 *       201:
 *         description: Successfully favourited the exercise.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       401:
 *         description: Unauthenticated.
 *       429:
 *         description: Too many requests.
 *       500:
 *         description: Internal server error.
 *   delete:
 *     summary: Remove an exercise from favourites
 *     description: Removes an exercise from the authenticated user's favourites list. Idempotent.
 *     tags:
 *       - Exercises
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The UUID of the exercise to remove from favourites
 *     responses:
 *       200:
 *         description: Successfully removed.
 *       401:
 *         description: Unauthenticated.
 *       429:
 *         description: Too many requests.
 *       500:
 *         description: Internal server error.
 */
router.route('/')
  .post(
    writeLimiter,
    requireAuth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const exerciseId = req.params.id;
        const userId = req.user!.id;

        const { createClient } = await import('@supabase/supabase-js');
        const userClient = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_ANON_KEY!,
          { global: { headers: { Authorization: `Bearer ${req.token}` } } }
        );

        const { error: dbError } = await userClient
          .from('user_favourite_exercises')
          .upsert(
            { user_id: userId, exercise_id: exerciseId },
            { onConflict: 'user_id,exercise_id', ignoreDuplicates: true }
          );

        if (dbError) {
          logger.error('Failed to add favourite exercise', { error: dbError, userId, exerciseId });
          return error(
            res,
            'Failed to favourite exercise',
            500,
            ErrorCodes.INTERNAL_ERROR
          );
        }

        res.status(201).json({
          success: true,
          data: { favourited: true },
          message: 'Exercise favourited successfully',
          timestamp: new Date().toISOString()
        });
      } catch (err) {
        return next(err);
      }
    }
  )
  .delete(
    writeLimiter,
    requireAuth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const exerciseId = req.params.id;
        const userId = req.user!.id;

        const { createClient } = await import('@supabase/supabase-js');
        const userClient = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_ANON_KEY!,
          { global: { headers: { Authorization: `Bearer ${req.token}` } } }
        );

        const { error: dbError } = await userClient
          .from('user_favourite_exercises')
          .delete()
          .eq('user_id', userId)
          .eq('exercise_id', exerciseId);

        if (dbError) {
          logger.error('Failed to remove favourite exercise', { error: dbError, userId, exerciseId });
          return error(
            res,
            'Failed to remove favourite exercise',
            500,
            ErrorCodes.INTERNAL_ERROR
          );
        }

        return success(res, { favourited: false }, 'Exercise removed from favourites');
      } catch (err) {
        return next(err);
      }
    }
  );

export default router;
