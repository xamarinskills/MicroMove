import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

const ALLOWED_DAYS = [7, 14, 30, 90] as const;
type AllowedDays = typeof ALLOWED_DAYS[number];

/**
 * @swagger
 * /api/dashboard/pain-logs:
 *   get:
 *     summary: Get historical pain score logs
 *     description: >
 *       Returns pain score entries from `progress_logs` for the specified window.
 *       Restricted to basic+ plans — free users receive 403 PLAN_REQUIRED.
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           enum: [7, 14, 30, 90]
 *           default: 30
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *     responses:
 *       200:
 *         description: Pain logs retrieved successfully.
 *       401:
 *         description: Unauthenticated.
 *       403:
 *         description: Free plan — upgrade to access pain history.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userPlan = req.user!.plan || 'free';

      // Plan gate — free users cannot access historical pain data
      if (userPlan === 'free') {
        return error(
          res,
          'Pain history is available on Basic and above. Please upgrade your plan.',
          403,
          ErrorCodes.FORBIDDEN
        );
      }

      const rawDays = parseInt(req.query.days as string || '30', 10);
      const days: AllowedDays = ALLOWED_DAYS.includes(rawDays as AllowedDays)
        ? (rawDays as AllowedDays)
        : 30;

      const rawLimit = parseInt(req.query.limit as string || '50', 10);
      const limit = Math.min(Math.max(rawLimit, 1), 100);

      const windowStart = new Date();
      windowStart.setDate(windowStart.getDate() - days);
      windowStart.setHours(0, 0, 0, 0);

      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbError } = await userClient
        .from('progress_logs')
        .select('id, value, notes, recorded_at')
        .eq('user_id', userId)
        .eq('metric', 'pain_score')
        .gte('recorded_at', windowStart.toISOString())
        .order('recorded_at', { ascending: false })
        .limit(limit);

      if (dbError) {
        logger.error('Failed to fetch pain logs', { error: dbError, userId });
        return error(res, 'Failed to load pain logs', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const logs = (data || []).map((row: any) => ({
        id: row.id,
        pain_score: row.value,
        notes: row.notes,
        recorded_at: row.recorded_at
      }));

      return success(res, {
        logs,
        count: logs.length,
        query_days: days
      }, 'Pain logs retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
