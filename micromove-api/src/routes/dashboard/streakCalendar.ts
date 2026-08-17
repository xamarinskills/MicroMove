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

      const [streakResult, sessionsResult, profileResult, settingsResult] = await Promise.all([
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
          .lte('completed_at', endDate),

        userClient
          .from('profiles')
          .select('timezone')
          .eq('id', userId)
          .maybeSingle(),

        userClient
          .from('user_settings')
          .select('preferences')
          .eq('id', userId)
          .maybeSingle()
      ]);

      if (streakResult.error) {
        logger.error('Failed to fetch user streaks for calendar', { error: streakResult.error, userId });
        return error(res, 'Failed to load streak data', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (sessionsResult.error) {
        logger.error('Failed to fetch completed sessions for calendar', { error: sessionsResult.error, userId });
        return error(res, 'Failed to load session data', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Helper function to format local date string (YYYY-MM-DD)
      const getLocalDateString = (date: Date, timeZone: string): string => {
        try {
          const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          });
          return formatter.format(date);
        } catch (e) {
          const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/New_York',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          });
          return formatter.format(date);
        }
      };

      const rawTimezone = profileResult.data?.timezone || 'America/New_York';
      let normalizedTz = 'America/New_York';
      if (rawTimezone.includes('Eastern Time') || rawTimezone === 'America/New_York') normalizedTz = 'America/New_York';
      else if (rawTimezone.includes('Central Time') || rawTimezone === 'America/Chicago') normalizedTz = 'America/Chicago';
      else if (rawTimezone.includes('Mountain Time') || rawTimezone === 'America/Denver') normalizedTz = 'America/Denver';
      else if (rawTimezone.includes('Pacific Time') || rawTimezone === 'America/Los_Angeles') normalizedTz = 'America/Los_Angeles';
      else if (rawTimezone.includes('GMT') || rawTimezone === 'Europe/London') normalizedTz = 'Europe/London';
      else if (rawTimezone.includes('Central European') || rawTimezone === 'Europe/Paris') normalizedTz = 'Europe/Paris';
      else if (rawTimezone.includes('India') || rawTimezone === 'Asia/Kolkata') normalizedTz = 'Asia/Kolkata';
      else if (rawTimezone.includes('China') || rawTimezone === 'Asia/Shanghai') normalizedTz = 'Asia/Shanghai';
      else if (rawTimezone.includes('Japan') || rawTimezone === 'Asia/Tokyo') normalizedTz = 'Asia/Tokyo';
      else normalizedTz = rawTimezone;

      // Deduplicate completed dates to plain YYYY-MM-DD strings adjusted for user timezone
      const completedDatesSet = new Set<string>();
      (sessionsResult.data || []).forEach((row: any) => {
        if (row.completed_at) {
          completedDatesSet.add(getLocalDateString(new Date(row.completed_at), normalizedTz));
        }
      });

      const streak = streakResult.data ?? {
        current_streak: 0,
        highest_streak: 0,
        last_active_date: null,
        total_sessions: 0,
        total_points: 0
      };

      const activeDays = settingsResult.data?.preferences?.active_days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

      return success(res, {
        current_streak:    streak.current_streak || 0,
        longest_streak:    streak.highest_streak || 0,
        last_active_date:  streak.last_active_date,
        total_sessions:    streak.total_sessions || 0,
        total_points:      streak.total_points || 0,
        current_month:     currentMonth,
        year_month:        monthParam,
        completed_dates:   Array.from(completedDatesSet).sort(),
        active_days:       activeDays,
        total_days:        new Date(year, month, 0).getDate(),
        completed_count:   completedDatesSet.size,
        best_streak:       streak.highest_streak || 0
      }, 'Streak calendar data retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
