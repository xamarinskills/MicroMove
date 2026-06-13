import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/settings/privacy:
 *   patch:
 *     summary: Update privacy settings
 *     description: Modifies privacy choices across profiles and user_settings simultaneously.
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
 *               analytics_enabled:
 *                 type: boolean
 *               profile_public:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Privacy preferences updated.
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
    body('analytics_enabled').optional().isBoolean(),
    body('profile_public').optional().isBoolean()
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { analytics_enabled, profile_public } = req.body;
      const userId = req.user!.id;

      if (analytics_enabled === undefined && profile_public === undefined) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
      }

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Execute cross-table updates concurrently
      const tasks = [];

      if (profile_public !== undefined) {
         tasks.push(
           userClient.from('profiles').update({ profile_public }).eq('id', userId)
         );
      }

      if (analytics_enabled !== undefined) {
         tasks.push(
           userClient.from('user_settings').upsert({ id: userId, analytics_enabled }, { onConflict: 'id' })
         );
      }

      const results = await Promise.all(tasks);

      for (const { error: dbErr } of results) {
         if (dbErr) {
            logger.error('Failed updating privacy setting', { error: dbErr, userId });
            return error(res, 'Failed to update privacy settings', 500, ErrorCodes.INTERNAL_ERROR);
         }
      }

      return success(res, { analytics_enabled, profile_public }, 'Privacy settings updated');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
