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
 * /api/settings/layout:
 *   patch:
 *     summary: Update dashboard customizable widget layout
 *     description: Merges the widget layout configuration into user_settings.preferences.
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - layout
 *             properties:
 *               layout:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Layout updated successfully.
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
    body('layout')
      .isArray()
      .withMessage('layout must be an array of widget strings')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { layout } = req.body;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch existing preferences
      const { data: existing } = await userClient
        .from('user_settings')
        .select('preferences')
        .eq('id', userId)
        .maybeSingle();

      const mergedPreferences = {
        ...(existing?.preferences || {}),
        widget_layout: layout
      };

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .upsert({
          id: userId,
          preferences: mergedPreferences
        }, { onConflict: 'id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update widget layout preferences', { error: dbErr.message, userId });
        return error(res, 'Failed to update layout preferences', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { preferences: data?.preferences }, 'Widget layout updated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
