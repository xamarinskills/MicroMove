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

interface SessionRow {
  id: string;
  exercise_name: string;
  category_name: string;
  category_slug: string;
  duration_sec: number;
  completed_at: string;
  pain_zone?: string;
}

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
      if (weight === 0) { // Free Users
         const msLimit = 7 * 24 * 60 * 60 * 1000;
         const boundaryOrigin = new Date();
         boundaryOrigin.setHours(0,0,0,0);
         boundaryOrigin.setDate(boundaryOrigin.getDate() - 7);

         if (!from) from = boundaryOrigin;
         if (!to) to = new Date();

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

      // Fetch sessions
      let query = userClient
        .from('scheduled_sessions')
        .select('*')
        .eq('user_id', userId);

      if (from) query = query.gte('scheduled_at', from.toISOString());
      if (to) query = query.lte('scheduled_at', to.toISOString());
      if (status) query = query.eq('status', status);

      if (limit && !isNaN(limit)) {
        query = query.order('scheduled_at', { ascending: false }).limit(limit);
      } else {
        query = query.order('scheduled_at', { ascending: true });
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

      // ── Retrieve Joined Exercise Details ──
      const sessionIds = orderedSessions.map((s: any) => s.id);
      let exercisesMap: Record<string, any[]> = {};

      if (sessionIds.length > 0) {
        const { data: seData, error: seErr } = await userClient
          .from('session_exercises')
          .select(`
            session_id,
            exercise_id,
            duration_sec,
            exercises (
              id,
              name,
              pain_areas,
              exercise_categories (
                name,
                slug
              )
            )
          `)
          .in('session_id', sessionIds);

        if (seErr) {
          logger.error('Failed to load session exercises details', { error: seErr, userId });
        } else {
          (seData || []).forEach((se: any) => {
            if (!exercisesMap[se.session_id]) {
              exercisesMap[se.session_id] = [];
            }
            exercisesMap[se.session_id].push(se);
          });
        }
      }

      // ── Transform sessions into detailed SessionRow list ──
      const transformedSessions: SessionRow[] = [];
      orderedSessions.forEach((session: any) => {
        const sesExs = exercisesMap[session.id] || [];
        if (sesExs.length === 0) {
          transformedSessions.push({
            id: session.id,
            exercise_name: session.title,
            category_name: 'General',
            category_slug: 'general',
            duration_sec: (session.duration_min || 0) * 60,
            completed_at: session.completed_at || session.scheduled_at,
            pain_zone: 'General'
          });
        } else {
          sesExs.forEach((se: any) => {
            const ex = Array.isArray(se.exercises) ? se.exercises[0] : se.exercises;
            const cat = ex ? (Array.isArray(ex.exercise_categories) ? ex.exercise_categories[0] : ex.exercise_categories) : null;
            
            transformedSessions.push({
              id: `${session.id}-${se.exercise_id || Math.random()}`,
              exercise_name: ex ? ex.name : session.title,
              category_name: cat ? cat.name : 'General',
              category_slug: cat ? cat.slug : 'general',
              duration_sec: se.duration_sec || (session.duration_min || 0) * 60 || 60,
              completed_at: session.completed_at || session.scheduled_at,
              pain_zone: ex && ex.pain_areas && ex.pain_areas.length > 0 ? ex.pain_areas[0] : 'General'
            });
          });
        }
      });

      // ── Node.js Group By Logic Map ──
      const groupings: Record<string, { count: number; duration_min: number }> = {};

      orderedSessions.forEach((session: any) => {
         const dateMarker = new Date(session.scheduled_at);
         let groupingKey = dateMarker.toISOString().split('T')[0]; // generic fallback: YYYY-MM-DD
         
         if (groupBy === 'week') {
            dateMarker.setDate(dateMarker.getDate() - dateMarker.getDay());
            groupingKey = dateMarker.toISOString().split('T')[0];
         } else if (groupBy === 'month') {
            groupingKey = `${dateMarker.getFullYear()}-${(dateMarker.getMonth() + 1).toString().padStart(2, '0')}`;
         }

         if (!groupings[groupingKey]) groupings[groupingKey] = { count: 0, duration_min: 0 };
         groupings[groupingKey].count++;
         groupings[groupingKey].duration_min += Number(session.duration_min) || 0;
      });

      const chartData = Object.keys(groupings).sort().map(key => ({
         date: key,
         count: groupings[key].count,
         duration_min: groupings[key].duration_min
      }));

      // For heatmap
      const dailyCounts = chartData.map(c => {
        let level: 0 | 1 | 2 | 3 | 4 = 0;
        if (c.count >= 8) level = 4;
        else if (c.count >= 5) level = 3;
        else if (c.count >= 3) level = 2;
        else if (c.count >= 1) level = 1;
        return {
          date: c.date,
          count: c.count,
          level
        };
      });

      return success(res, {
         sessions: transformedSessions,
         chart_data: chartData,
         daily_counts: dailyCounts,
         limited_range: weight === 0
      }, 'Session groupings aggregated successfully');

    } catch (err) {
      return next(err);
    }
  }
);

export default router;
