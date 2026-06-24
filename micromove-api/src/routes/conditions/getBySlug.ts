import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/conditions/{slug}:
 *   get:
 *     summary: Retrieves a condition by slug
 *     description: Fetches a single medical condition matching the slug parameter. Automatically joins and groups safety restriction dictionaries (safe vs blocked exercises).
 *     tags:
 *       - Conditions
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Hyphenated condition slug
 *     responses:
 *       200:
 *         description: Successfully retrieved.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       404:
 *         description: Condition not found.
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
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { slug } = req.params;

      const { data: condition, error: condError } = await supabaseAnon
        .from('conditions')
        .select('*')
        .eq('slug', slug)
        .single();

      if (condError || !condition) {
        return error(
          res,
          'Condition not found',
          404,
          ErrorCodes.NOT_FOUND
        );
      }

      // Fetch exercise restriction joints 
      const { data: restrictions, error: restrError } = await supabaseAnon
        .from('exercise_restrictions')
        .select(`
          is_blocked,
          exercises (
            id,
            name,
            slug,
            difficulty,
            duration_sec,
            metadata
          )
        `)
        .eq('condition_id', condition.id);

      if (restrError) {
        logger.error('Failed to load exercise restrictions for condition', { error: restrError, conditionId: condition.id });
      }

      const safeExercises: any[] = [];
      const blockedExercises: any[] = [];

      (restrictions || []).forEach((r: any) => {
        const payload: any = r.exercises;
        if (!payload) return; // DB null constraint sanity check
        
        const emoji = payload.metadata?.emoji || payload.metadata?.icon || '🧘';
        const dur = payload.duration_sec ? `${Math.round(payload.duration_sec / 60)}m` : '1m';
        
        const mappedPayload = {
          ...payload,
          emoji,
          dur
        };

        // Push single flat object
        if (!r.is_blocked) {
            safeExercises.push(mappedPayload);
        } else {
            blockedExercises.push(mappedPayload);
        }
      });

      return success(res, {
        ...condition,
        safe_exercises: safeExercises,
        blocked_exercises: blockedExercises
      }, 'Condition retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
