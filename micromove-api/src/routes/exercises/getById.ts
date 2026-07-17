import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon, supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { optionalAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

const planWeights: Record<string, number> = {
  free: 0,
  basic: 1,
  pro: 2,
  team: 3
};

/**
 * @swagger
 * /api/exercises/{id}:
 *   get:
 *     summary: Retrieves a specific exercise
 *     description: Fetches an exercise by its UUID, including its category, all media elements, and defined tags. Increments play count implicitly. Gated based on subscription limits.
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
 *         description: Exercise UUID
 *     responses:
 *       200:
 *         description: Successfully retrieved.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       403:
 *         description: Plan requirement restricts access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Exercise not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const exerciseId = req.params.id;

      // Determine whether the param is a UUID or a slug
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(exerciseId);
      const isSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(exerciseId);

      if (!isUuid && !isSlug) {
        return error(res, 'Invalid exercise ID or slug format', 400, ErrorCodes.VALIDATION_ERROR);
      }

      const query = supabaseAnon
        .from('exercises')
        .select(`
          *,
          category:exercise_categories(*),
          media:exercise_media(*),
          exercise_tags (
            tags (*)
          )
        `);

      const { data: exercise, error: dbError } = isUuid
        ? await query.eq('id', exerciseId).single()
        : await query.eq('slug', exerciseId).single();

      if (dbError || !exercise) {
        logger.error('Failed to fetch exercise by ID', { error: dbError, exerciseId });
        return error(
          res,
          'Exercise not found',
          404,
          ErrorCodes.NOT_FOUND
        );
      }


      // ── Plan Requirement Gate ──
      const userPlanWeight = req.user ? planWeights[req.user.plan] || 0 : 0;
      const exercisePlanWeight = planWeights[exercise.min_plan_required] || 0;

      if (exercisePlanWeight > userPlanWeight) {
        return error(
          res,
          `This exercise requires a ${exercise.min_plan_required} plan. Please upgrade your subscription to access it.`,
          403,
          ErrorCodes.FORBIDDEN
        );
      }

      // Format Tags to collapse Join table logically
      const flatTags = (exercise.exercise_tags || [])
        .map((et: any) => et.tags)
        .filter(Boolean);

      // Format Media to be strictly ordered by sort_order
      let mediaOrdered = exercise.media || [];
      if (Array.isArray(mediaOrdered)) {
         mediaOrdered = mediaOrdered.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
      }

      const payload = {
        ...exercise,
        media: mediaOrdered,
        tags: flatTags,
      };
      // Clean up raw exercise_tags
      delete payload.exercise_tags;

      // ── Fire-And-Forget Increment Counter ──
      // Use RPC if available, or just a blind direct update (note: direct update is prone to race conditions, RPC is better)
      supabaseAdmin.rpc('increment_play_count', { row_id: exerciseId }).then(({ error: rpcError }) => {
        if (rpcError) {
           // Fallback to direct update if RPC doesn't exist
           const currentCount = parseInt(exercise.play_count || '0', 10);
           supabaseAdmin.from('exercises').update({ play_count: currentCount + 1 }).eq('id', exerciseId).then();
        }
      });

      return success(res, payload, 'Exercise retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
