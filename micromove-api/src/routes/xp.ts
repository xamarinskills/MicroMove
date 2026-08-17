import { Router, Request, Response, NextFunction } from 'express';
import { query, body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { supabaseAdmin } from '@/config/supabase';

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
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * GET /api/xp/total
 * Get user points overview
 */
router.get(
  '/total',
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
      
      // 2. Fetch total_points from streaks
      const { data: streak } = await supabaseAdmin
        .from('user_streaks')
        .select('total_points')
        .eq('user_id', userId)
        .maybeSingle();

      const total_points = streak?.total_points || 0;

      // 3. Calculate today's points
      const localDateStr = getLocalDate(tz);
      const startOfToday = new Date(`${localDateStr}T00:00:00`).toISOString();
      
      const { data: todayTx } = await supabaseAdmin
        .from('xp_transactions')
        .select('amount')
        .eq('user_id', userId)
        .gte('created_at', startOfToday);

      const today_points = (todayTx || []).reduce((acc, curr) => acc + curr.amount, 0);

      // 4. Calculate this week's points
      const today = new Date();
      const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const diffToMonday = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      const startOfMonday = new Date(today.setDate(diffToMonday));
      const startOfMondayStr = startOfMonday.toISOString().split('T')[0];
      const startOfMondayISO = new Date(`${startOfMondayStr}T00:00:00`).toISOString();

      const { data: weekTx } = await supabaseAdmin
        .from('xp_transactions')
        .select('amount')
        .eq('user_id', userId)
        .gte('created_at', startOfISO(startOfMondayISO));

      const week_points = (weekTx || []).reduce((acc, curr) => acc + curr.amount, 0);

      return success(res, {
        total_points,
        today_points,
        week_points
      }, 'XP totals retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

// Helper to sanitize start date ISO strings
function startOfISO(isoStr: string): string {
  try {
    return new Date(isoStr).toISOString();
  } catch {
    return new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  }
}

/**
 * GET /api/xp/history
 * Paginated history of XP transactions
 */
router.get(
  '/history',
  generalLimiter,
  requireAuth,
  [
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('limit must be between 1 and 100'),
    query('offset')
      .optional()
      .isInt({ min: 0 })
      .withMessage('offset must be >= 0')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const limit = parseInt(req.query.limit as string || '20', 10);
      const offset = parseInt(req.query.offset as string || '0', 10);

      const { data: transactions, error: txErr, count } = await supabaseAdmin
        .from('xp_transactions')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (txErr) {
        logger.error('Failed to fetch XP transactions', { error: txErr, userId });
        return error(res, 'Failed to fetch XP transactions', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, {
        transactions,
        total: count || 0,
        limit,
        offset
      }, 'XP transaction history retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/xp/award
 * Exposes endpoint to award points manually (e.g. for onboarding completion, streak milestones)
 */
router.post(
  '/award',
  generalLimiter,
  requireAuth,
  [
    body('amount')
      .isInt({ min: 1, max: 1000 })
      .withMessage('amount must be between 1 and 1000'),
    body('reason')
      .isString()
      .trim()
      .notEmpty()
      .withMessage('reason is required')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const amount = parseInt(req.body.amount, 10);
      const { reason, source_id } = req.body;

      const { data: tx, error: txErr } = await supabaseAdmin
        .from('xp_transactions')
        .insert({
          user_id: userId,
          amount,
          reason,
          source_id: source_id || null
        })
        .select()
        .single();

      if (txErr) {
        logger.error('Failed to award manual XP', { error: txErr, userId });
        return error(res, 'Failed to award XP', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, tx, 'XP awarded successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
