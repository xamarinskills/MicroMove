import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { supabaseAdmin } from '@/config/supabase';
import { sendPushNotification } from '@/services/pushNotification';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/settings/notifications/register:
 *   post:
 *     summary: Register a device token for push notifications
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
 *               - token
 *               - platform
 *             properties:
 *               token:
 *                 type: string
 *               platform:
 *                 type: string
 *                 enum: [web, ios, android]
 *     responses:
 *       200:
 *         description: Device registered successfully.
 */
router.post(
  '/register',
  writeLimiter,
  requireAuth,
  [
    body('token').isString().notEmpty().withMessage('Token is required'),
    body('platform').isIn(['web', 'ios', 'android']).withMessage('Platform must be web, ios, or android'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { token, platform } = req.body;

      // Upsert device token to avoid duplicates
      const { data, error: dbErr } = await supabaseAdmin
        .from('user_devices')
        .upsert(
          { user_id: userId, token, platform, updated_at: new Date().toISOString() },
          { onConflict: 'token' }
        )
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to register device token', { error: dbErr.message, userId });
        return error(res, 'Failed to register device', 500, ErrorCodes.INTERNAL_ERROR);
      }

      logger.info('Device token registered successfully', { userId, platform });
      return success(res, data, 'Device registered successfully');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/settings/notifications/deregister:
 *   post:
 *     summary: Deregister a device token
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
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *     responses:
 *       200:
 *         description: Device deregistered successfully.
 */
router.post(
  '/deregister',
  writeLimiter,
  requireAuth,
  [
    body('token').isString().notEmpty().withMessage('Token is required'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { token } = req.body;

      const { error: dbErr } = await supabaseAdmin
        .from('user_devices')
        .delete()
        .eq('user_id', userId)
        .eq('token', token);

      if (dbErr) {
        logger.error('Failed to deregister device token', { error: dbErr.message, userId });
        return error(res, 'Failed to deregister device', 500, ErrorCodes.INTERNAL_ERROR);
      }

      logger.info('Device token deregistered successfully', { userId });
      return success(res, null, 'Device deregistered successfully');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/settings/notifications/test:
 *   post:
 *     summary: Dispatch a test push notification
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Test notification dispatched.
 */
router.post(
  '/test',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      logger.info('Test push notification requested', { userId });
      await sendPushNotification(
        userId,
        'Test Notification 🔔',
        'This is a test notification from the MicroMove developer panel!',
        '/settings'
      );

      return success(res, null, 'Test push notification dispatched');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/settings/notifications/test-break:
 *   post:
 *     summary: Dispatch a test Micromove break notification
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Test break notification dispatched.
 */
router.post(
  '/test-break',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      logger.info('Test break notification requested', { userId });
      await sendPushNotification(
        userId,
        '⏰ Time for a 60-Second Movement Break!',
        'Stand up, stretch your neck and shoulders to keep your posture aligned.',
        '/exercise/brugger-relief/start',
        'break'
      );

      return success(res, null, 'Test break notification dispatched');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/settings/notifications/test-email:
 *   post:
 *     summary: Dispatch a test email notification
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Test email notification dispatched.
 */
router.post(
  '/test-email',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      logger.info('Test email notification requested', { userId });
      await supabaseAdmin.from('notifications').insert({
        user_id: userId,
        type: 'email_summary',
        title: 'Daily Summary Email Sent 📧',
        message: 'Your daily health summary report has been sent to your registered email address.',
        url: '/settings',
        status: 'unread'
      });

      return success(res, null, 'Test email notification dispatched');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/settings/notifications/test-upcoming-break:
 *   post:
 *     summary: Dispatch a test upcoming exercise pre-alert notification (5 min warning)
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Test upcoming break pre-alert notification dispatched.
 */
router.post(
  '/test-upcoming-break',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      logger.info('Test upcoming break pre-alert requested', { userId });
      await sendPushNotification(
        userId,
        'MicroMove in 5 minutes! ⏰',
        'Your upcoming break "Seated Cat-Cow" starts in 5 minutes. Get ready to stretch!',
        '/exercise/seated-cat-cow/start',
        'break_pre_alert'
      );

      return success(res, null, 'Test upcoming break pre-alert notification dispatched');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
