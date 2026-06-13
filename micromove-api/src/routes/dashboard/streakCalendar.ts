import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

// Month format regex — strictly YYYY-MM
const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * @swagger
 * /api/dashboard/streak/calendar:
 *   get:
 *     summary: Get streak calendar data for a given month
 *     description: >
 *       Returns streak stats and the set of dates the user completed at least one
 *       session in the requested month. Month label is always computed dynamically
 *       — never hardcoded.
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           example: '2025-04'
 *         description: Target month in YYYY-MM format. Defaults to the current month.
 *     responses:
 *       200:
 *         description: Calendar data retrieved successfully.
 *       400:
 *         description: Invalid month format.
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

      // ── Resolve & validate month ────────────────────────────────────────
      const now = new Date();
      const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const monthParam = (req.query.month as string) || defaultMonth;

      if (!MONTH_REGEX.test(monthParam)) {
        return error(
          res,
          'Invalid month format. Use YYYY-MM (e.g. 2025-04).',
          400,
          ErrorCodes.VALIDATION_ERROR
        );
      }

      const [year, month] = monthParam.split('-').map(Number);
      const startDate = new Date(year, month - 1, 1).toISOString();
      const endDate   = new Date(year, month, 0, 23, 59, 59, 999).toISOString(); // last ms of month

      // Dynamic month label — e.g. "April 2025" — never hardcoded
      const currentMonth = new Date(year, month - 1, 1).toLocaleString('en-US', {
        month: 'long',
        year: 'numeric'
      });

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const [streakResult, sessionsResult] = await Promise.all([
        userClient
          .from('user_streaks')
          .select('current_streak, highest_streak, last_active_date, total_sessions, total_points')
          .eq('user_id', userId)
          .maybeSingle(),

        userClient
          .from('scheduled_sessions')
          .select('completed_at')
          .eq('user_id', userId)
          .eq('status', 'completed')
          .gte('completed_at', startDate)
          .lte('completed_at', endDate)
      ]);

      if (streakResult.error) {
        logger.error('Failed to fetch user streaks for calendar', { error: streakResult.error, userId });
        return error(res, 'Failed to load streak data', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (sessionsResult.error) {
        logger.error('Failed to fetch completed sessions for calendar', { error: sessionsResult.error, userId });
        return error(res, 'Failed to load session data', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Deduplicate completed dates to plain YYYY-MM-DD strings
      const completedDatesSet = new Set<string>();
      (sessionsResult.data || []).forEach((row: any) => {
        if (row.completed_at) {
          completedDatesSet.add(row.completed_at.split('T')[0]);
        }
      });

      const streak = streakResult.data ?? {
        current_streak: 0,
        highest_streak: 0,
        last_active_date: null,
        total_sessions: 0,
        total_points: 0
      };

      return success(res, {
        current_streak:    streak.current_streak,
        longest_streak:    streak.highest_streak,
        last_active_date:  streak.last_active_date,
        total_sessions:    streak.total_sessions,
        total_points:      streak.total_points,
        current_month:      currentMonth,
        completed_dates:   Array.from(completedDatesSet).sort()
      }, 'Streak calendar data retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
