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
 * /api/settings/notifications:
 *   patch:
 *     summary: Update notification settings
 *     description: Updates the user_settings table with notification preferences.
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
 *               notif_breaks:
 *                 type: boolean
 *               notif_reminders:
 *                 type: boolean
 *               notif_achievements:
 *                 type: boolean
 *               notif_coach_msgs:
 *                 type: boolean
 *               notif_quiet_start:
 *                 type: string
 *                 format: time
 *               notif_quiet_end:
 *                 type: string
 *                 format: time
 *     responses:
 *       200:
 *         description: Notifications updated.
 *       400:
 *         description: Validation error or no fields.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('notif_breaks').optional().isBoolean(),
    body('notif_reminders').optional().isBoolean(),
    body('notif_achievements').optional().isBoolean(),
    body('notif_coach_msgs').optional().isBoolean(),
    body('notif_quiet_start').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Must be HH:mm format'),
    body('notif_quiet_end').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Must be HH:mm format'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── SECURITY: Explicitly whitelist allowed fields (no mass-assignment) ──
      const {
        notif_breaks, notif_reminders, notif_achievements,
        notif_coach_msgs, notif_quiet_start, notif_quiet_end,
      } = req.body;

      const updates: Record<string, unknown> = {};
      if (notif_breaks !== undefined)       updates.notif_breaks = notif_breaks;
      if (notif_reminders !== undefined)    updates.notif_reminders = notif_reminders;
      if (notif_achievements !== undefined) updates.notif_achievements = notif_achievements;
      if (notif_coach_msgs !== undefined)   updates.notif_coach_msgs = notif_coach_msgs;
      if (notif_quiet_start !== undefined)  updates.notif_quiet_start = notif_quiet_start;
      if (notif_quiet_end !== undefined)    updates.notif_quiet_end = notif_quiet_end;

      if (Object.keys(updates).length === 0) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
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
        logger.error('Failed to update notification settings', { error: dbErr.message, userId });
        return error(res, 'Failed to update notification settings', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Notification settings updated');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
