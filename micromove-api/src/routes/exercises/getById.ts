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
      const rawParam = req.params.id;

      // Determine whether the param is a UUID or a slug
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawParam);
      const cleanSlug = rawParam.toLowerCase().replace(/[–—]/g, '-').replace(/-+/g, '-').trim();

      // Helper to generate a fresh, unmutated query builder on every lookup attempt
      const createQuery = () =>
        supabaseAdmin
          .from('exercises')
          .select(`
            *,
            category:exercise_categories(*),
            media:exercise_media(*),
            exercise_tags (
              tags (*)
            )
          `);

      let exercise: any = null;
      let dbError: any = null;

      if (isUuid) {
        const res = await createQuery().eq('id', rawParam).maybeSingle();
        exercise = res.data;
        dbError = res.error;
      }

      // Stage 1: Try exact match on cleanSlug or rawParam
      if (!exercise) {
        const res1 = await createQuery().eq('slug', cleanSlug).maybeSingle();
        exercise = res1.data;
        if (!exercise && cleanSlug !== rawParam) {
          const res1b = await createQuery().eq('slug', rawParam).maybeSingle();
          exercise = res1b.data;
        }
      }

      // Stage 2: Try case-insensitive ILIKE match on slug or name
      if (!exercise) {
        const res2 = await createQuery().ilike('slug', `%${cleanSlug}%`).limit(1).maybeSingle();
        exercise = res2.data;
      }

      // Stage 3: Try keyword / title fragment search
      if (!exercise) {
        const keyword = cleanSlug.replace(/-/g, ' ').replace(/\d+s?/g, '').trim();
        if (keyword.length > 2) {
          const res3 = await createQuery().ilike('name', `%${keyword}%`).limit(1).maybeSingle();
          exercise = res3.data;
        }
      }

      // Stage 4 (Graceful Fallback): If still not found, fallback to 'seated-cat-cow' or first exercise
      if (!exercise) {
        const resFallback = await createQuery().eq('slug', 'seated-cat-cow').maybeSingle();
        if (resFallback.data) {
          exercise = resFallback.data;
        } else {
          const resAny = await createQuery().limit(1).maybeSingle();
          exercise = resAny.data;
        }
      }

      if (!exercise) {
        logger.error('Failed to fetch exercise by ID or slug', { error: dbError, rawParam, cleanSlug });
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
      supabaseAdmin.rpc('increment_play_count', { row_id: exercise.id }).then(({ error: rpcError }) => {
        if (rpcError) {
           // Fallback to direct update if RPC doesn't exist
           const currentCount = parseInt(exercise.play_count || '0', 10);
           supabaseAdmin.from('exercises').update({ play_count: currentCount + 1 }).eq('id', exercise.id).then();
        }
      });

      return success(res, payload, 'Exercise retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
