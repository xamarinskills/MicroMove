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
 * /api/settings/accessibility:
 *   patch:
 *     summary: Update accessibility configurations
 *     description: Merges accessibility preferences (reduced motion, high contrast, font scale) into the preferences column.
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
 *               reduce_motion:
 *                 type: boolean
 *               high_contrast:
 *                 type: boolean
 *               font_scale:
 *                 type: number
 *                 minimum: 0.8
 *                 maximum: 1.4
 *     responses:
 *       200:
 *         description: Accessibility preferences updated.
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
    body('reduce_motion').optional().isBoolean(),
    body('high_contrast').optional().isBoolean(),
    body('font_scale').optional().isFloat({ min: 0.8, max: 1.4 }).withMessage('font_scale must be between 0.8 and 1.4'),
    body('color_blind').optional().isBoolean(),
    body('custom_cursor').optional().isBoolean(),
    body('audio_voice').optional().isString().isIn(['Off', 'Voice (EN-US)', 'Voice (EN-GB)', 'Voice (EN-AU)']).withMessage('Invalid audio voice value'),
    body('keyboard_shortcuts').optional().isBoolean(),
    body('screen_reader').optional().isBoolean(),
    body('volume').optional().isInt({ min: 0, max: 100 }).withMessage('volume must be an integer between 0 and 100'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── SECURITY: Whitelist only accessibility fields ──
      const {
        reduce_motion,
        high_contrast,
        font_scale,
        color_blind,
        custom_cursor,
        audio_voice,
        keyboard_shortcuts,
        screen_reader,
        volume
      } = req.body;

      const incomingPrefs: Record<string, unknown> = {};
      if (reduce_motion !== undefined)      incomingPrefs.reduce_motion = reduce_motion;
      if (high_contrast !== undefined)      incomingPrefs.high_contrast = high_contrast;
      if (font_scale !== undefined)         incomingPrefs.font_scale = font_scale;
      if (color_blind !== undefined)        incomingPrefs.color_blind = color_blind;
      if (custom_cursor !== undefined)      incomingPrefs.custom_cursor = custom_cursor;
      if (audio_voice !== undefined)        incomingPrefs.audio_voice = audio_voice;
      if (keyboard_shortcuts !== undefined) incomingPrefs.keyboard_shortcuts = keyboard_shortcuts;
      if (screen_reader !== undefined)      incomingPrefs.screen_reader = screen_reader;
      if (volume !== undefined)             incomingPrefs.volume = volume;

      if (Object.keys(incomingPrefs).length === 0) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data: existing } = await userClient
        .from('user_settings')
        .select('preferences')
        .eq('id', userId)
        .maybeSingle();

      const mergedPreferences = {
        ...(existing?.preferences || {}),
        ...incomingPrefs,
      };

      // Construct db update with column sync and preferences
      const dbUpdate: Record<string, any> = {
        id: userId,
        preferences: mergedPreferences,
      };
      if (reduce_motion !== undefined) dbUpdate.reduce_motion = reduce_motion;
      if (high_contrast !== undefined) dbUpdate.high_contrast = high_contrast;

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .upsert(dbUpdate, { onConflict: 'id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update accessibility settings', { error: dbErr.message, userId });
        return error(res, 'Failed to update accessibility settings', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { preferences: data?.preferences }, 'Accessibility settings updated');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
