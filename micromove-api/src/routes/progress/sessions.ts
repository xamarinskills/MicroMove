import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';
import { parseRelativeDate } from '@/utils/date';

const router = Router();

const planWeights: Record<string, number> = {
  free: 0,
  basic: 1,
  pro: 2,
  team: 3
};

/**
 * @swagger
 * /api/progress/sessions:
 *   get:
 *     summary: Retrieve session histories and chart tracking groupings
 *     description: Aggregates historical metrics grouping temporally for Chart UI plotting. Enforces heavy plan-gates evaluating maximum lookup horizons natively (7 days vs unbound).
 *     tags:
 *       - Progress
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: group_by
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *     responses:
 *       200:
 *         description: Sessions pulled successfully.
 *       400:
 *         description: Invalid timeframe structure payload variables.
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
      const userPlan = req.user!.plan || 'free';
      const weight = planWeights[userPlan] || 0;

      let from: Date | null = req.query.from ? parseRelativeDate(req.query.from as string) : null;
      let to: Date | null = req.query.to ? parseRelativeDate(req.query.to as string) : null;
      const status = req.query.status as string;
      const groupBy = (req.query.group_by as string) || 'day';
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : null;

      // Verify date validations initially
      if ((from && isNaN(from.getTime())) || (to && isNaN(to.getTime()))) {
         return error(res, 'Invalid date string configurations mapped inside query payload', 400, ErrorCodes.VALIDATION_ERROR);
      }

      // ── Limit Enforcements ──
      // Calculate delta milliseconds and block constraints explicitly
      if (weight === 0) { // Free Users
         const msLimit = 7 * 24 * 60 * 60 * 1000;
         const boundaryOrigin = new Date();
         boundaryOrigin.setHours(0,0,0,0);
         boundaryOrigin.setDate(boundaryOrigin.getDate() - 7);

         if (!from) from = boundaryOrigin;
         if (!to) to = new Date();

         // Hard clip boundaries explicitly forcing them inwards preventing query leakages natively
         if (from < boundaryOrigin) from = boundaryOrigin;
         if (to.getTime() - from.getTime() > msLimit) {
            to = new Date(from.getTime() + msLimit);
         }
      }

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // We scrape sessions logically
      let query = userClient
        .from('scheduled_sessions')
        .select('*')
        .eq('user_id', userId);

      if (from) query = query.gte('created_at', from.toISOString());
      if (to) query = query.lte('created_at', to.toISOString());
      if (status) query = query.eq('status', status);

      // If limit is provided, fetch the most recent sessions descending
      if (limit && !isNaN(limit)) {
        query = query.order('created_at', { ascending: false }).limit(limit);
      } else {
        query = query.order('created_at', { ascending: true });
      }

      const { data: sessions, error: dbError } = await query;

      if (dbError) {
        logger.error('Failed to load tracked user sessions arrays', { error: dbError, userId });
        return error(res, 'Failed to extract temporal session histories', 500, ErrorCodes.INTERNAL_ERROR);
      }

      let orderedSessions = sessions || [];
      if (limit && !isNaN(limit)) {
        orderedSessions = [...orderedSessions].reverse();
      }

      // ── Node.js Group By Logic Map ──
      const groupings: Record<string, { count: number; duration_min: number }> = {};

      (orderedSessions || []).forEach((session: any) => {
         const dateMarker = new Date(session.created_at);
         let groupingKey = dateMarker.toISOString().split('T')[0]; // generic fallback: YYYY-MM-DD
         
         if (groupBy === 'week') {
            // Standardizing purely based on mathematical week boundaries isn't perfect locally,
            // Simple generic workaround: group by start of ISO Week visually
            dateMarker.setDate(dateMarker.getDate() - dateMarker.getDay());
            groupingKey = dateMarker.toISOString().split('T')[0];
         } else if (groupBy === 'month') {
            groupingKey = `${dateMarker.getFullYear()}-${(dateMarker.getMonth() + 1).toString().padStart(2, '0')}`;
         }

         if (!groupings[groupingKey]) groupings[groupingKey] = { count: 0, duration_min: 0 };
         groupings[groupingKey].count++;
         groupings[groupingKey].duration_min += Number(session.duration_min) || 0;
      });

      // Flattens grouping dictionary output natively matching requested specs
      const chartData = Object.keys(groupings).sort().map(key => ({
         date: key,
         count: groupings[key].count,
         duration_min: groupings[key].duration_min
      }));

      return success(res, {
         sessions: orderedSessions || [],
         chart_data: chartData,
         limited_range: weight === 0
      }, 'Session groupings aggregated successfully');

    } catch (err) {
      return next(err);
    }
  }
);

export default router;
