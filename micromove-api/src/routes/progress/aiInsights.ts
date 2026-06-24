import { Router, Request, Response, NextFunction } from 'express';
import { success } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { InsightEngine } from '@/services/insightEngine';

const router = Router();

/**
 * @swagger
 * /api/progress/ai-insights:
 *   get:
 *     summary: Retrieve user progress insights generated via Rules Engine
 *     tags:
 *       - Progress
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Insights generated successfully.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const insights = await InsightEngine.generateInsights(userId, req.token!);
      return success(res, insights, 'Progress insights retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
