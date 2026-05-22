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
 * /api/settings/schedule:
 *   patch:
 *     summary: Update working schedule settings
 *     description: Updates the user_settings table with schedule preferences.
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
 *               work_start:
 *                 type: string
 *                 format: time
 *                 example: "09:00"
 *               work_end:
 *                 type: string
 *                 format: time
 *                 example: "17:00"
 *               break_interval_min:
 *                 type: integer
 *                 minimum: 10
 *                 maximum: 120
 *               break_duration_min:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 30
 *     responses:
 *       200:
 *         description: Schedule updated.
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
    body('work_start').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Must be HH:mm format'),
    body('work_end').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Must be HH:mm format'),
    body('break_interval_min').optional().isInt({ min: 10, max: 120 }),
    body('break_duration_min').optional().isInt({ min: 1, max: 30 }),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── SECURITY: Explicitly whitelist only allowed fields (prevent mass-assignment) ──
      const { work_start, work_end, break_interval_min, break_duration_min } = req.body;

      const updates: Record<string, unknown> = {};
      if (work_start !== undefined)       updates.work_start = work_start;
      if (work_end !== undefined)         updates.work_end = work_end;
      if (break_interval_min !== undefined) updates.break_interval_min = break_interval_min;
      if (break_duration_min !== undefined) updates.break_duration_min = break_duration_min;

      if (Object.keys(updates).length === 0) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
      }

      // Cross-field: work_end must be after work_start
      if (work_start && work_end && work_start >= work_end) {
        return error(res, 'work_end must be later than work_start', 400, ErrorCodes.VALIDATION_ERROR);
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .upsert({ id: userId, ...updates }, { onConflict: 'id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update schedule settings', { error: dbErr.message, userId });
        return error(res, 'Failed to update schedule settings', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Schedule settings updated');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
