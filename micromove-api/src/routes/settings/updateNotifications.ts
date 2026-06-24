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
    body('sound_alerts').optional().isBoolean(),
    body('desktop_banner').optional().isBoolean(),
    body('floating_widget').optional().isBoolean(),
    body('posture_check').optional().isBoolean(),
    body('hydration_reminder').optional().isBoolean(),
    body('eye_break').optional().isBoolean(),
    body('eod_summary').optional().isBoolean(),
    body('streak_risk').optional().isBoolean(),
    body('badge_unlock').optional().isBoolean(),
    body('quiet_hours_enabled').optional().isBoolean(),
    body('pause_calendar').optional().isBoolean(),
    body('pause_weekends').optional().isBoolean(),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── SECURITY: Explicitly whitelist allowed fields (no mass-assignment) ──
      const {
        notif_breaks, notif_reminders, notif_achievements,
        notif_coach_msgs, notif_quiet_start, notif_quiet_end,
        sound_alerts, desktop_banner, floating_widget,
        posture_check, hydration_reminder, eye_break,
        eod_summary, streak_risk, badge_unlock,
        quiet_hours_enabled, pause_calendar, pause_weekends,
      } = req.body;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // 1. Fetch current settings to get existing preferences JSON
      const { data: currentSettings, error: getErr } = await userClient
        .from('user_settings')
        .select('preferences')
        .eq('id', userId)
        .single();

      if (getErr && getErr.code !== 'PGRST116') {
        logger.error('Failed to retrieve current user settings', { error: getErr.message, userId });
        return error(res, 'Failed to retrieve current settings', 500, ErrorCodes.INTERNAL_ERROR);
      }

      let existingPreferences: Record<string, any> = {};
      if (currentSettings?.preferences && typeof currentSettings.preferences === 'object') {
        existingPreferences = currentSettings.preferences;
      }

      const existingNotifications = existingPreferences.notifications || {};

      const newNotifications = {
        ...existingNotifications,
        ...(sound_alerts !== undefined && { sound_alerts }),
        ...(desktop_banner !== undefined && { desktop_banner }),
        ...(floating_widget !== undefined && { floating_widget }),
        ...(posture_check !== undefined && { posture_check }),
        ...(hydration_reminder !== undefined && { hydration_reminder }),
        ...(eye_break !== undefined && { eye_break }),
        ...(eod_summary !== undefined && { eod_summary }),
        ...(streak_risk !== undefined && { streak_risk }),
        ...(badge_unlock !== undefined && { badge_unlock }),
        ...(quiet_hours_enabled !== undefined && { quiet_hours_enabled }),
        ...(pause_calendar !== undefined && { pause_calendar }),
        ...(pause_weekends !== undefined && { pause_weekends }),
        ...(notif_quiet_start !== undefined && { notif_quiet_start }),
        ...(notif_quiet_end !== undefined && { notif_quiet_end }),
      };

      const updatedPreferences = {
        ...existingPreferences,
        notifications: newNotifications
      };

      const updates: Record<string, unknown> = {
        id: userId,
        preferences: updatedPreferences,
        updated_at: new Date().toISOString()
      };

      if (notif_breaks !== undefined)       updates.notif_breaks = notif_breaks;
      if (notif_reminders !== undefined)    updates.notif_reminders = notif_reminders;
      if (notif_achievements !== undefined) updates.notif_achievements = notif_achievements;
      if (notif_coach_msgs !== undefined)   updates.notif_coach_msgs = notif_coach_msgs;
      if (notif_quiet_start !== undefined)  updates.notif_quiet_start = notif_quiet_start;
      if (notif_quiet_end !== undefined)    updates.notif_quiet_end = notif_quiet_end;

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .upsert(updates, { onConflict: 'id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update notification settings', { error: dbErr.message, userId });
        return error(res, 'Failed to update notification settings', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const formatTime = (t: string | null) => {
        if (!t) return null;
        const match = t.match(/^(\d{2}:\d{2})/);
        return match ? match[1] : t;
      };

      const returnedNotifications = {
        notif_breaks: data.notif_breaks ?? true,
        notif_reminders: data.notif_reminders ?? true,
        notif_achievements: data.notif_achievements ?? true,
        notif_coach_msgs: data.notif_coach_msgs ?? true,
        notif_quiet_start: formatTime(data.notif_quiet_start) || "18:00",
        notif_quiet_end: formatTime(data.notif_quiet_end) || "09:00",
        ...(data.preferences?.notifications || {})
      };

      return success(res, returnedNotifications, 'Notification settings updated');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
