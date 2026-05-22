import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/progress/metrics:
 *   get:
 *     summary: Extract specific user metrics logging details and their tracking calculation trends map.
 *     tags:
 *       - Progress
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: metric
 *         schema:
 *           type: string
 *         description: Type of metric filter bound parsing constraints natively
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date-time
 *     responses:
 *       200:
 *         description: Logs and metric trends collected cleanly.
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
      const { metric, from, to } = req.query;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      let query = userClient
        .from('progress_logs')
        .select('*')
        .eq('user_id', userId)
        .order('recorded_at', { ascending: true }); // chronological

      if (metric) query = query.eq('metric', metric);
      if (from) query = query.gte('recorded_at', new Date(from as string).toISOString());
      if (to) query = query.lte('recorded_at', new Date(to as string).toISOString());

      const { data, error: dbError } = await query;

      if (dbError) {
         logger.error('Failed fetching progress explicit matrices mapping logs array', { error: dbError, userId });
         return error(res, 'Failed checking matrices arrays', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Calculate overarching tracking global drift constraints map seamlessly
      let changePct = null;
      if (data && data.length > 1) {
         const first = Number(data[0].value);
         const last = Number(data[data.length - 1].value);

         if (first !== 0 && !isNaN(first) && !isNaN(last)) {
            changePct = ((last - first) / first) * 100;
         }
      }

      return success(res, {
         logs: data || [],
         trend: {
            first_value: data && data.length > 0 ? Number(data[0].value) : null,
            last_value: data && data.length > 0 ? Number(data[data.length - 1].value) : null,
            change_pct: changePct 
         }
      }, 'Metrics mapping fetched successfully');

    } catch (err) {
      return next(err);
    }
  }
);

export default router;
