import { Router, Request, Response, NextFunction } from 'express';
import { success } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';

const router = Router();

/**
 * GET /api/notifications
 * Returns an empty list of notifications to prevent 404s
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      return success(res, [], 'Notifications retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
