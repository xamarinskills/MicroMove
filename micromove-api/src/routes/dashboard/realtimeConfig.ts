import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/dashboard/realtime-config:
 *   get:
 *     summary: Get Supabase Realtime channel configuration for dashboard
 *     description: >
 *       Returns the Supabase URL, anon key (safe to expose), and the exact channel
 *       definitions the client should subscribe to for live dashboard updates.
 *       NEVER returns the service_role key.
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Realtime config retrieved successfully.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Environment misconfigured.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const supabaseUrl = process.env.SUPABASE_URL;
      const anonKey    = process.env.SUPABASE_ANON_KEY;

      if (!supabaseUrl || !anonKey) {
        logger.error('Supabase environment variables are not configured');
        return error(res, 'Realtime configuration is unavailable', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const userId = req.user!.id;

      const channels = [
        {
          name:    `dashboard:streaks:${userId}`,
          table:   'user_streaks',
          event:   'UPDATE',
          filter:  `user_id=eq.${userId}`,
          purpose: 'Live streak and points updates after session completion'
        },
        {
          name:    `dashboard:sessions:${userId}`,
          table:   'scheduled_sessions',
          event:   'UPDATE',
          filter:  `user_id=eq.${userId}`,
          purpose: 'Session status changes (scheduled → in_progress → completed)'
        },
        {
          name:    `dashboard:badges:${userId}`,
          table:   'user_badges',
          event:   'INSERT',
          filter:  `user_id=eq.${userId}`,
          purpose: 'New badge earned — trigger the unlock celebration overlay'
        },
        {
          name:    `dashboard:subscription:${userId}`,
          table:   'subscriptions',
          event:   'UPDATE',
          filter:  `user_id=eq.${userId}`,
          purpose: 'Plan upgrade/downgrade — refresh plan-gated UI sections'
        }
      ];

      return success(res, {
        supabase_url: supabaseUrl,
        anon_key:     anonKey,   // anon key is designed to be public — safe to embed in frontend
        user_id:      userId,
        channels
      }, 'Realtime configuration retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
