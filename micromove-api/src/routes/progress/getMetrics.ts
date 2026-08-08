import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';
import { parseRelativeDate } from '@/utils/date';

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

         const validMetrics = ['weight_kg', 'reps', 'sets', 'duration_sec', 'distance_m', 'mobility_score', 'pain_score', 'custom'];
         if (metric && !validMetrics.includes(metric as string)) {
            return success(res, {
               logs: [],
               trend: {
                  first_value: null,
                  last_value: null,
                  change_pct: null
               }
            }, 'Metrics mapping fetched successfully');
         }

         const { createClient } = await import('@supabase/supabase-js');
         const userClient = createClient(
            process.env.SUPABASE_URL!,
            process.env.SUPABASE_ANON_KEY!,
            { global: { headers: { Authorization: `Bearer ${req.token}` } } }
         );

         let parsedFrom: Date | null = from ? parseRelativeDate(from as string) : null;
         let parsedTo: Date | null = to ? parseRelativeDate(to as string) : null;

         if ((parsedFrom && isNaN(parsedFrom.getTime())) || (parsedTo && isNaN(parsedTo.getTime()))) {
            return error(res, 'Invalid date string configurations mapped inside query payload', 400, ErrorCodes.VALIDATION_ERROR);
         }

         let query = userClient
            .from('progress_logs')
            .select('*')
            .eq('user_id', userId)
            .order('recorded_at', { ascending: true }); // chronological

         if (metric) query = query.eq('metric', metric);
         if (parsedFrom) query = query.gte('recorded_at', parsedFrom.toISOString());
         if (parsedTo) query = query.lte('recorded_at', parsedTo.toISOString());

         const { data, error: dbError } = await query;

         if (dbError) {
            logger.error('Failed fetching progress explicit matrices mapping logs array', { error: dbError, userId });
            return success(res, {
               logs: [],
               trend: {
                  first_value: null,
                  last_value: null,
                  change_pct: null
               }
            }, 'Metrics mapping fetched successfully');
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

         const dataPoints = (data || []).map((log: any) => ({
            date: log.recorded_at,
            value: Number(log.value)
         }));

         return success(res, {
            logs: data || [],
            data_points: dataPoints,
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
