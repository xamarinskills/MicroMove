import { Router, Request, Response, NextFunction } from 'express';
import { error, ErrorCodes } from '@/utils/response';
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
router.post(
  '/',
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

      // Perform upsert (ON CONFLICT DO NOTHING internally processed natively by Supabase when IGNORE is used, 
      // or we just use an upsert with onConflict handles)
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
);

export default router;
