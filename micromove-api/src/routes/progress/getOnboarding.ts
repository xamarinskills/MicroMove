import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/progress/onboarding:
 *   get:
 *     summary: Retrieve user mapping extracting boundaries dynamically tracking onboarding logic cleanly
 *     tags:
 *       - Progress
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Output grouping bounds natively collected safely matching schemas
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal Error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbError } = await userClient
        .from('user_onboarding')
        .select('*')
        .eq('id', userId)
        .single();

      // Missing rows gracefully mapped securely safely natively instead of cleanly crashing heavily globally natively
      if (dbError && dbError.code !== 'PGRST116') {
         logger.error('Database payload query failed globally mapped tracking onboarding natively securely manually cleanly mapping internally', { error: dbError, userId });
         return error(res, 'Failed securely extracting perfectly mapped constraints gracefully cleanly', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data || { id: userId, status: 'pending', step_reached: 0 }, 'Tracking logic explicitly securely natively perfectly cleanly structurally explicitly smoothly safely securely properly successfully executed natively globally');
    } catch (err) {
       return next(err);
    }
  }
);

export default router;
