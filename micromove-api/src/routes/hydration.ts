import { Router, Request, Response, NextFunction } from 'express';
import { body, query } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter, generalLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { supabaseAdmin } from '@/config/supabase';
import { evaluateHydrationAlert } from '@/services/hydrationAlertService';

const router = Router();

// Helper to get local date from timezone
function getLocalDate(timezone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(new Date());
  } catch {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(new Date());
  }
}

/**
 * GET /api/hydration/today
 * Retrieve today's hydration metrics
 */
router.get(
  '/today',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // 1. Fetch user timezone
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('timezone')
        .eq('id', userId)
        .single();
      
      const tz = profile?.timezone || 'America/New_York';
      const localDate = getLocalDate(tz);

      // 2. Fetch goal
      let { data: goal } = await supabaseAdmin
        .from('hydration_goals')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (!goal) {
        // Create default goal if not present
        const { data: newGoal } = await supabaseAdmin
          .from('hydration_goals')
          .insert({ user_id: userId, daily_goal_ml: 2000, glass_size_ml: 250 })
          .select()
          .single();
        goal = newGoal;
      }

      // 3. Fetch daily summary
      const { data: summary } = await supabaseAdmin
        .from('hydration_daily_summary')
        .select('*')
        .eq('user_id', userId)
        .eq('date', localDate)
        .maybeSingle();

      const total_ml = summary?.total_ml || 0;
      const glasses_count = summary?.glasses_count || 0;
      const goal_ml = goal.daily_goal_ml;
      const glass_size = goal.glass_size_ml;
      const goal_glasses = Math.ceil(goal_ml / glass_size);
      const pct = Math.min(100, Math.round((total_ml / goal_ml) * 100));

      return success(res, {
        date: localDate,
        total_ml,
        glasses_count,
        goal_ml,
        glass_size,
        goal_glasses,
        pct,
        goal_met: total_ml >= goal_ml
      }, 'Today\'s hydration retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/hydration/log
 * Log water intake
 */
router.post(
  '/log',
  writeLimiter,
  requireAuth,
  [
    body('amount_ml')
      .optional()
      .isInt({ min: 10, max: 2000 })
      .withMessage('amount_ml must be between 10 and 2000'),
    body('source')
      .optional()
      .isString()
      .withMessage('source must be a string')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { amount_ml, source = 'manual' } = req.body;

      // 1. Fetch user timezone & goal
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('timezone')
        .eq('id', userId)
        .single();
      const tz = profile?.timezone || 'America/New_York';
      const localDate = getLocalDate(tz);

      let { data: goal } = await supabaseAdmin
        .from('hydration_goals')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (!goal) {
        const { data: newGoal } = await supabaseAdmin
          .from('hydration_goals')
          .insert({ user_id: userId, daily_goal_ml: 2000, glass_size_ml: 250 })
          .select()
          .single();
        goal = newGoal;
      }

      const logAmount = amount_ml ?? goal.glass_size_ml;

      // 2. Fetch summary BEFORE log insert to check goal transition
      const { data: summaryBefore } = await supabaseAdmin
        .from('hydration_daily_summary')
        .select('*')
        .eq('user_id', userId)
        .eq('date', localDate)
        .maybeSingle();

      const alreadyMetBefore = (summaryBefore?.total_ml || 0) >= goal.daily_goal_ml;
      const wasFirstGlass = (summaryBefore?.glasses_count || 0) === 0;

      // 3. Log intake
      const { data: logEntry, error: logErr } = await supabaseAdmin
        .from('hydration_logs')
        .insert({
          user_id: userId,
          amount_ml: logAmount,
          source
        })
        .select()
        .single();

      if (logErr) {
        logger.error('Failed to log water intake', { error: logErr, userId });
        return error(res, 'Failed to log water intake', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // 4. Fetch summary AFTER trigger updates it
      const { data: summaryAfter } = await supabaseAdmin
        .from('hydration_daily_summary')
        .select('*')
        .eq('user_id', userId)
        .eq('date', localDate)
        .single();

      // 5. XP Awarding logic
      const xpAwards = [];

      // Award 50 XP for the first glass of the day
      if (wasFirstGlass) {
        const { data: xpTx } = await supabaseAdmin
          .from('xp_transactions')
          .insert({
            user_id: userId,
            amount: 50,
            reason: 'hydration_start',
            source_id: logEntry.id
          })
          .select()
          .single();
        if (xpTx) xpAwards.push({ type: 'first_glass', amount: 50 });
      }

      // Award 100 XP for meeting daily goal
      const metGoalNow = summaryAfter.total_ml >= goal.daily_goal_ml;
      if (metGoalNow && !alreadyMetBefore) {
        const { data: xpTx } = await supabaseAdmin
          .from('xp_transactions')
          .insert({
            user_id: userId,
            amount: 100,
            reason: 'hydration_goal',
            source_id: logEntry.id
          })
          .select()
          .single();
        if (xpTx) xpAwards.push({ type: 'goal_met', amount: 100 });
      }

      const goal_ml = goal.daily_goal_ml;
      const glass_size = goal.glass_size_ml;
      const goal_glasses = Math.ceil(goal_ml / glass_size);
      const pct = Math.min(100, Math.round((summaryAfter.total_ml / goal_ml) * 100));

      return success(res, {
        log: logEntry,
        summary: {
          date: localDate,
          total_ml: summaryAfter.total_ml,
          glasses_count: summaryAfter.glasses_count,
          goal_ml,
          glass_size,
          goal_glasses,
          pct,
          goal_met: metGoalNow
        },
        xp_awarded: xpAwards
      }, 'Water intake logged successfully');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PUT /api/hydration/goal
 * Set hydration goal
 */
router.put(
  '/goal',
  writeLimiter,
  requireAuth,
  [
    body('daily_goal_ml')
      .isInt({ min: 500, max: 8000 })
      .withMessage('daily_goal_ml must be between 500 and 8000'),
    body('glass_size_ml')
      .isInt({ min: 50, max: 1000 })
      .withMessage('glass_size_ml must be between 50 and 1000'),
    body('reminder_times')
      .optional()
      .isArray()
      .withMessage('reminder_times must be an array of time strings')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { daily_goal_ml, glass_size_ml, reminder_times = [] } = req.body;

      const { data: goal, error: goalErr } = await supabaseAdmin
        .from('hydration_goals')
        .upsert({
          user_id: userId,
          daily_goal_ml,
          glass_size_ml,
          reminder_times,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (goalErr) {
        logger.error('Failed to set goal', { error: goalErr, userId });
        return error(res, 'Failed to set hydration goal', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, goal, 'Hydration goal updated');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/hydration/history
 * Get daily summary history
 */
router.get(
  '/history',
  generalLimiter,
  requireAuth,
  [
    query('days')
      .optional()
      .isInt({ min: 1, max: 90 })
      .withMessage('days must be between 1 and 90')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const days = parseInt(req.query.days as string || '7', 10);

      const { data: history, error: historyErr } = await supabaseAdmin
        .from('hydration_daily_summary')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(days);

      if (historyErr) {
        logger.error('Failed to fetch history', { error: historyErr, userId });
        return error(res, 'Failed to fetch hydration history', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, history, 'Hydration history retrieved');
    } catch (err) {
      return next(err);
    }
  }
);


/**
 * POST /api/hydration/evaluate-alert
 *
 * Manually triggers the server-side hydration alert evaluation for the
 * authenticated user. Called by the frontend after a hydration log is created
 * so that any freshly-resolved alert can appear in the notification bell
 * without waiting for the next scheduler tick.
 *
 * This endpoint is idempotent — calling it multiple times in quick succession
 * will NOT generate duplicate notifications because the engine's cooldown and
 * daily-limit checks prevent it.
 *
 * Security: user_id is always derived from req.user!.id — never from req.body.
 */
router.post(
  '/evaluate-alert',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      logger.info('hydration_evaluate_alert_requested', { userId });

      const result = await evaluateHydrationAlert(userId);

      return success(res, result, 'Hydration alert evaluation complete');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
