import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { createClient } from '@supabase/supabase-js';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter, generalLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/notifications:
 *   get:
 *     summary: Retrieve recent in-app notifications
 *     tags:
 *       - Notifications
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Notifications retrieved successfully.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch unread count
      const { count: unreadCount, error: countErr } = await userClient
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'unread');

      if (countErr) {
        logger.error('Failed to count unread notifications', { error: countErr.message, userId });
        return error(res, 'Failed to retrieve notification status', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Fetch last 15 notifications
      const { data: notifications, error: fetchErr } = await userClient
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(15);

      if (fetchErr) {
        logger.error('Failed to fetch notifications list', { error: fetchErr.message, userId });
        return error(res, 'Failed to fetch notifications list', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, {
        notifications: notifications || [],
        unreadCount: unreadCount || 0
      }, 'Notifications fetched successfully');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/notifications/{id}/read:
 *   patch:
 *     summary: Mark a specific notification as read
 *     tags:
 *       - Notifications
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Notification marked as read.
 */
router.patch(
  '/:id/read',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbErr } = await userClient
        .from('notifications')
        .update({ status: 'read', read_at: new Date().toISOString() })
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to mark notification as read', { error: dbErr.message, id, userId });
        return error(res, 'Failed to update notification', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Notification marked as read');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/notifications/read-all:
 *   post:
 *     summary: Mark all unread notifications as read
 *     tags:
 *       - Notifications
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as read.
 */
router.post(
  '/read-all',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbErr } = await userClient
        .from('notifications')
        .update({ status: 'read', read_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('status', 'unread')
        .select();

      if (dbErr) {
        logger.error('Failed to mark all notifications as read', { error: dbErr.message, userId });
        return error(res, 'Failed to update notifications', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'All notifications marked as read');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/notifications/preferences:
 *   get:
 *     summary: Retrieve notification preferences
 *     tags:
 *       - Notifications
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Preferences retrieved.
 */
router.get(
  '/preferences',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      let { data, error: dbErr } = await userClient
        .from('notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (dbErr && dbErr.code === 'PGRST116') {
        // Create defaults if record doesn't exist
        const defaults = {
          user_id: userId,
          email_breaks: true,
          email_streaks: true,
          email_reports: true,
          push_breaks: true,
          push_streaks: true,
          push_badges: true,
          push_hydration: true,
          quiet_hours_enabled: false,
          quiet_hours_start: '22:00:00',
          quiet_hours_end: '07:00:00',
          mute_weekends: false,
        };

        const { data: inserted, error: insertErr } = await userClient
          .from('notification_preferences')
          .insert(defaults)
          .select()
          .single();

        if (insertErr) {
          logger.error('Failed to create default notification preferences', { error: insertErr.message, userId });
          return error(res, 'Failed to load preferences', 500, ErrorCodes.INTERNAL_ERROR);
        }

        data = inserted;
      } else if (dbErr) {
        logger.error('Failed to fetch notification preferences', { error: dbErr.message, userId });
        return error(res, 'Failed to fetch preferences', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Notification preferences retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/notifications/preferences:
 *   patch:
 *     summary: Update notification preferences
 *     tags:
 *       - Notifications
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email_breaks:
 *                 type: boolean
 *               email_streaks:
 *                 type: boolean
 *               email_reports:
 *                 type: boolean
 *               push_breaks:
 *                 type: boolean
 *               push_streaks:
 *                 type: boolean
 *               push_badges:
 *                 type: boolean
 *               push_hydration:
 *                 type: boolean
 *               quiet_hours_enabled:
 *                 type: boolean
 *               quiet_hours_start:
 *                 type: string
 *               quiet_hours_end:
 *                 type: string
 *               mute_weekends:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Preferences updated successfully.
 */
router.patch(
  '/preferences',
  writeLimiter,
  requireAuth,
  [
    body('email_breaks').optional().isBoolean(),
    body('email_streaks').optional().isBoolean(),
    body('email_reports').optional().isBoolean(),
    body('push_breaks').optional().isBoolean(),
    body('push_streaks').optional().isBoolean(),
    body('push_badges').optional().isBoolean(),
    body('push_hydration').optional().isBoolean(),
    body('quiet_hours_enabled').optional().isBoolean(),
    body('quiet_hours_start').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/).withMessage('Must be HH:mm or HH:mm:ss format'),
    body('quiet_hours_end').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/).withMessage('Must be HH:mm or HH:mm:ss format'),
    body('mute_weekends').optional().isBoolean(),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const {
        email_breaks, email_streaks, email_reports,
        push_breaks, push_streaks, push_badges, push_hydration,
        quiet_hours_enabled, quiet_hours_start, quiet_hours_end,
        mute_weekends,
      } = req.body;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const updates: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (email_breaks !== undefined) updates.email_breaks = email_breaks;
      if (email_streaks !== undefined) updates.email_streaks = email_streaks;
      if (email_reports !== undefined) updates.email_reports = email_reports;
      if (push_breaks !== undefined) updates.push_breaks = push_breaks;
      if (push_streaks !== undefined) updates.push_streaks = push_streaks;
      if (push_badges !== undefined) updates.push_badges = push_badges;
      if (push_hydration !== undefined) updates.push_hydration = push_hydration;
      if (quiet_hours_enabled !== undefined) updates.quiet_hours_enabled = quiet_hours_enabled;
      if (quiet_hours_start !== undefined) updates.quiet_hours_start = quiet_hours_start;
      if (quiet_hours_end !== undefined) updates.quiet_hours_end = quiet_hours_end;
      if (mute_weekends !== undefined) updates.mute_weekends = mute_weekends;

      const { data, error: dbErr } = await userClient
        .from('notification_preferences')
        .upsert({ user_id: userId, ...updates }, { onConflict: 'user_id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update notification preferences', { error: dbErr.message, userId });
        return error(res, 'Failed to update preferences', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Notification preferences updated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
