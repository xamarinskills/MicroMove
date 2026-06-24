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
 * /api/settings/integrations:
 *   patch:
 *     summary: Update integrations settings (connections list fallback)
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
 *               connections:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Connections updated successfully
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('connections').optional().isArray().withMessage('connections must be an array'),
    body('connections.*').optional().isString().withMessage('connections items must be strings'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { connections } = req.body;

      if (!connections) {
        return success(res, null, 'No connection changes applied');
      }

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
        integrations: {
          ...(existing?.preferences?.integrations || {}),
          connections
        }
      };

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .upsert({ id: userId, preferences: mergedPreferences }, { onConflict: 'id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update integrations connections list', { error: dbErr.message, userId });
        return error(res, 'Failed to update integrations connections list', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(
        res,
        { connections: data?.preferences?.integrations?.connections || [] },
        'Integrations connections list updated'
      );
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
