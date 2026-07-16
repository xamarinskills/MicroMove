import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter, writeLimiter } from '@/middleware/rateLimiter';
import { AICoachEngine } from '@/services/aiCoachEngine';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/dashboard/ai-insight:
 *   get:
 *     summary: Retrieve personalized AI Coach insights (premium only)
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Insights retrieved successfully.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const userPlan = req.user!.plan || 'free';

      // Premium check
      if (userPlan === 'free') {
        return error(
          res,
          'AI Health Insights require a Pro or Team plan.',
          403,
          ErrorCodes.FORBIDDEN
        );
      }

      const insights = await AICoachEngine.getInsights(userId, req.token!);
      return success(res, insights, 'AI insights fetched successfully');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * @swagger
 * /api/dashboard/ai-insight/refresh:
 *   post:
 *     summary: Manually expire cache and regenerate AI insights
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Insights regenerated successfully.
 */
router.post(
  '/refresh',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const userPlan = req.user!.plan || 'free';

      if (userPlan === 'free') {
        return error(res, 'AI Coach is a premium feature.', 403, ErrorCodes.FORBIDDEN);
      }

      // Expire cache immediately by setting expires_at to past
      const { error: dbErr } = await supabaseAdmin
        .from('ai_insights')
        .update({ expires_at: new Date(Date.now() - 1000).toISOString() })
        .eq('user_id', userId);

      if (dbErr) {
        logger.error('Failed to expire AI insights cache', { error: dbErr.message, userId });
      }

      const insights = await AICoachEngine.getInsights(userId, req.token!);
      return success(res, insights, 'AI insights refreshed successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
