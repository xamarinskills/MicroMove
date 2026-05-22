import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/progress/goals:
 *   get:
 *     summary: Retrieve categorized tracking goals constraints gracefully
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
        .from('goals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (dbError) {
         logger.error('Database payload query failed globally mapped', { error: dbError, userId });
         return error(res, 'Failed securely extracting goals configuration layouts', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Group outputs deterministically safely
      const grouped: Record<string, any[]> = {
         active: [],
         achieved: [],
         paused: []
      };

      (data || []).forEach((goal: any) => {
         // Generic fallback securely parses explicit missing definitions safely bridging legacy items naturally
         const status = goal.status || 'active';
         if (grouped[status]) {
            grouped[status].push(goal);
         } else {
            // Unmapped statuses grouped natively cleanly into generic fallbacks mapping explicitly safely
            grouped['active'].push(goal);
         }
      });

      return success(res, grouped, 'Goal dictionaries filtered appropriately securely');
    } catch (err) {
       return next(err);
    }
  }
);

export default router;
