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
 * /api/settings/appearance:
 *   patch:
 *     summary: Update appearance preferences
 *     description: Merges appearance configurations (theme, accent color, font size) into the preferences column.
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
 *               theme:
 *                 type: string
 *                 enum: [dark, light, auto]
 *               accent_color:
 *                 type: string
 *                 pattern: '^#[0-9A-Fa-f]{6}$'
 *               font_size:
 *                 type: string
 *                 enum: [sm, md, lg]
 *     responses:
 *       200:
 *         description: Appearance preferences updated.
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
    body('theme').optional().isIn(['dark', 'light', 'auto']).withMessage('theme must be dark, light, or auto'),
    body('accent').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('accent must be a valid 6-digit hex color'),
    body('accent_color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('accent_color must be a valid 6-digit hex color'),
    body('font_size').optional().custom((val) => {
      if (typeof val === 'number') {
        return val >= 12 && val <= 20;
      }
      return ['sm', 'md', 'lg', 'small', 'medium', 'large'].includes(val);
    }).withMessage('font_size must be a number between 12 and 20 or an enum string'),
    body('compact_layout').optional().isBoolean(),
    body('animations').optional().isBoolean(),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── SECURITY: Whitelist only appearance fields ──
      const { theme, accent, accent_color, font_size, compact_layout, animations } = req.body;

      const incomingPrefs: Record<string, unknown> = {};
      const dbUpdate: Record<string, any> = { id: userId };

      if (theme !== undefined) {
        incomingPrefs.theme = theme;
        dbUpdate.theme = theme;
      }

      const chosenAccent = accent || accent_color;
      if (chosenAccent !== undefined) {
        incomingPrefs.accent_color = chosenAccent;
        dbUpdate.accent_color = chosenAccent;
      }

      if (font_size !== undefined) {
        incomingPrefs.font_size = font_size;
        if (typeof font_size === 'number') {
          dbUpdate.font_size = font_size <= 13 ? 'small' : font_size >= 17 ? 'large' : 'medium';
        } else {
          dbUpdate.font_size = font_size === 'sm' ? 'small' : font_size === 'lg' ? 'large' : font_size;
        }
      }

      if (compact_layout !== undefined) incomingPrefs.compact_layout = compact_layout;
      if (animations !== undefined)     incomingPrefs.animations = animations;

      if (Object.keys(incomingPrefs).length === 0) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch existing preferences to merge (not overwrite)
      const { data: existing } = await userClient
        .from('user_settings')
        .select('preferences')
        .eq('id', userId)
        .maybeSingle();

      const mergedPreferences = {
        ...(existing?.preferences || {}),
        ...incomingPrefs,
      };

      dbUpdate.preferences = mergedPreferences;

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .upsert(dbUpdate, { onConflict: 'id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update appearance settings', { error: dbErr.message, userId });
        return error(res, 'Failed to update appearance settings', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { preferences: data?.preferences }, 'Appearance settings updated');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
