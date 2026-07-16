import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { createClient } from '@supabase/supabase-js';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/settings/exercise-preferences:
 *   patch:
 *     summary: Update exercise preferences
 *     description: Merges exercise-related preferences into the JSONB preferences column without replacing existing values.
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               preferred_categories:
 *                 type: array
 *                 items:
 *                   type: string
 *               preferred_difficulty:
 *                 type: string
 *                 enum: [beginner, intermediate, advanced, all_levels]
 *               audio_coaching_enabled:
 *                 type: boolean
 *               reduce_motion:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Exercise preferences updated.
 *       400:
 *         description: Validation error.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('preferred_categories').optional().isArray().withMessage('preferred_categories must be an array'),
    body('preferred_categories.*').optional().isString(),
    body('preferred_difficulty').optional().isIn(['beginner', 'intermediate', 'advanced', 'all_levels']),
    body('preferred_difficulties').optional().isArray().withMessage('preferred_difficulties must be an array'),
    body('preferred_difficulties.*').optional().isString(),
    body('audio_coaching_enabled').optional().isBoolean(),
    body('reduce_motion').optional().isBoolean(),
    body('exercise_position').optional().isArray().withMessage('exercise_position must be an array'),
    body('exercise_position.*').optional().isString(),
    body('exercise_randomise').optional().isBoolean(),
    body('pain_areas').optional().isArray().withMessage('pain_areas must be an array'),
    body('pain_areas.*').optional().isString(),
    body('posture_check_enabled').optional().isBoolean(),
    body('always_skip_readiness').optional().isBoolean(),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── SECURITY: Whitelist only exercise preference fields ──
      const {
        preferred_categories,
        preferred_difficulty,
        preferred_difficulties,
        audio_coaching_enabled,
        reduce_motion,
        exercise_position,
        exercise_randomise,
        pain_areas,
        posture_check_enabled,
        always_skip_readiness,
      } = req.body;

      const incomingPrefs: Record<string, unknown> = {};
      if (preferred_categories !== undefined)    incomingPrefs.preferred_categories   = preferred_categories;
      if (preferred_difficulty !== undefined)    incomingPrefs.preferred_difficulty    = preferred_difficulty;
      if (preferred_difficulties !== undefined)  incomingPrefs.preferred_difficulties  = preferred_difficulties;
      if (audio_coaching_enabled !== undefined)  incomingPrefs.audio_coaching_enabled  = audio_coaching_enabled;
      if (reduce_motion !== undefined)           incomingPrefs.reduce_motion           = reduce_motion;
      if (exercise_position !== undefined)       incomingPrefs.exercise_position       = exercise_position;
      if (exercise_randomise !== undefined)      incomingPrefs.exercise_randomise      = exercise_randomise;
      if (pain_areas !== undefined)              incomingPrefs.pain_areas              = pain_areas;
      if (posture_check_enabled !== undefined)   incomingPrefs.posture_check_enabled   = posture_check_enabled;
      if (always_skip_readiness !== undefined)   incomingPrefs.always_skip_readiness   = always_skip_readiness;

      if (Object.keys(incomingPrefs).length === 0) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch and merge — never overwrite the entire preferences object
      const { data: existing } = await userClient
        .from('user_settings')
        .select('preferences')
        .eq('id', userId)
        .maybeSingle();

      const mergedPreferences = {
        ...(existing?.preferences || {}),
        ...incomingPrefs,
      };

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .upsert({ id: userId, preferences: mergedPreferences }, { onConflict: 'id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update exercise preferences', { error: dbErr.message, userId });
        return error(res, 'Failed to update exercise preferences', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { preferences: data?.preferences }, 'Exercise preferences updated');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
