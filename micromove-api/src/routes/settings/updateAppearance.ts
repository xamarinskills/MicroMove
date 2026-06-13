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
    body('accent_color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('accent_color must be a valid 6-digit hex color'),
    body('font_size').optional().isIn(['sm', 'md', 'lg']).withMessage('font_size must be sm, md, or lg'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── SECURITY: Whitelist only appearance fields — no mass-assignment ──
      const { theme, accent_color, font_size } = req.body;

      const incomingPrefs: Record<string, unknown> = {};
      if (theme !== undefined)        incomingPrefs.theme = theme;
      if (accent_color !== undefined) incomingPrefs.accent_color = accent_color;
      if (font_size !== undefined)    incomingPrefs.font_size = font_size;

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

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .upsert({ id: userId, preferences: mergedPreferences }, { onConflict: 'id' })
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
