import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter, writeLimiter } from '@/middleware/rateLimiter';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';
import { calculateFocusScore } from '@/services/focusScoreService';

const router = Router();

/**
 * Get or auto-start today's focus session
 */
router.get(
  '/today',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const todayStart = new Date();
      todayStart.setHours(0,0,0,0);

      // Find an active or today's focus session
      let { data: session, error: dbErr } = await supabaseAdmin
        .from('focus_sessions')
        .select('*')
        .eq('user_id', userId)
        .gte('start_time', todayStart.toISOString())
        .order('start_time', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (dbErr) {
        logger.error('Failed to query today focus session', { error: dbErr.message, userId });
        return error(res, 'Failed to fetch focus score', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Auto-start a session if none exists
      if (!session) {
        const { data: settings } = await supabaseAdmin
          .from('user_settings')
          .select('daily_break_goal')
          .eq('id', userId)
          .maybeSingle();

        const breakGoal = settings?.daily_break_goal || 5;

        const { data: newSession, error: createErr } = await supabaseAdmin
          .from('focus_sessions')
          .insert({
            user_id: userId,
            start_time: new Date().toISOString(),
            breaks_completed: 0,
            breaks_scheduled: breakGoal,
            focus_score: 100
          })
          .select()
          .single();

        if (createErr) {
          logger.error('Failed to auto-start focus session', { error: createErr.message, userId });
          return error(res, 'Failed to initialize focus session', 500, ErrorCodes.INTERNAL_ERROR);
        }
        session = newSession;
      }

      return success(res, session, 'Focus session retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * Start a new focus session manually
 */
router.post(
  '/start',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // Close any active focus sessions first
      await supabaseAdmin
        .from('focus_sessions')
        .update({ end_time: new Date().toISOString() })
        .eq('user_id', userId)
        .is('end_time', null);

      const { data: newSession, error: createErr } = await supabaseAdmin
        .from('focus_sessions')
        .insert({
          user_id: userId,
          start_time: new Date().toISOString(),
          breaks_completed: 0,
          breaks_scheduled: 0,
          focus_score: 100
        })
        .select()
        .single();

      if (createErr) {
        logger.error('Failed to start focus session', { error: createErr.message, userId });
        return error(res, 'Failed to start focus session', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, newSession, 'Focus session started');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * Log a completed, skipped, or snoozed break and recompute focus score
 */
router.post(
  '/log-break',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { status } = req.body; // 'completed' | 'snoozed' | 'skipped'

      const todayStart = new Date();
      todayStart.setHours(0,0,0,0);

      // Find active or today's session
      let { data: session } = await supabaseAdmin
        .from('focus_sessions')
        .select('*')
        .eq('user_id', userId)
        .gte('start_time', todayStart.toISOString())
        .order('start_time', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!session) {
        return error(res, 'No active focus session found today', 404, ErrorCodes.NOT_FOUND);
      }

      let completedInc = 0;
      let scheduledInc = 1; // Any notification counts as scheduled
      let wasInterrupted = session.interrupted;

      if (status === 'completed') {
        completedInc = 1;
      } else if (status === 'skipped') {
        wasInterrupted = true;
      } else if (status === 'snoozed') {
        // Snoozed breaks don't count as complete, slightly interrupt focus flow
        completedInc = 0;
      }

      const newCompleted = session.breaks_completed + completedInc;
      const baseScheduled = session.breaks_scheduled > 0 ? session.breaks_scheduled : 5;
      const newScheduled = Math.max(baseScheduled, newCompleted);
      const newScore = Math.max(0, Math.min(100, Math.round((newCompleted / newScheduled) * 100)));

      const { data: updated, error: updateErr } = await supabaseAdmin
        .from('focus_sessions')
        .update({
          breaks_completed: newCompleted,
          breaks_scheduled: newScheduled,
          focus_score: newScore,
          interrupted: wasInterrupted,
          updated_at: new Date().toISOString()
        })
        .eq('id', session.id)
        .select()
        .single();

      if (updateErr) {
        logger.error('Failed to update focus session stats', { error: updateErr.message, userId });
        return error(res, 'Failed to log focus break', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, updated, 'Focus score updated');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * End current active focus session
 */
router.post(
  '/end',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const now = new Date();

      const { data: session, error: fetchErr } = await supabaseAdmin
        .from('focus_sessions')
        .select('*')
        .eq('user_id', userId)
        .is('end_time', null)
        .order('start_time', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (fetchErr || !session) {
        return error(res, 'No active focus session to end', 404, ErrorCodes.NOT_FOUND);
      }

      const diffMs = now.getTime() - new Date(session.start_time).getTime();
      const diffMins = Math.round(diffMs / (1000 * 60));

      const { data: ended, error: endErr } = await supabaseAdmin
        .from('focus_sessions')
        .update({
          end_time: now.toISOString(),
          duration_mins: diffMins
        })
        .eq('id', session.id)
        .select()
        .single();

      if (endErr) {
        logger.error('Failed to end focus session', { error: endErr.message, userId });
        return error(res, 'Failed to end focus session', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, ended, 'Focus session ended');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/dashboard/focus/score
 * Returns dynamic weighted Focus Score (Break 40%, On-Time 20%, Exercise 15%, Hydration 10%, Eye Care 10%, Streak 5%)
 */
router.get(
  '/score',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const period = (req.query.period as any) || 'today';
      const breakdown = await calculateFocusScore(userId, period);
      return success(res, breakdown, 'Focus score calculated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/dashboard/focus/score/breakdown
 */
router.get(
  '/score/breakdown',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const period = (req.query.period as any) || 'today';
      const breakdown = await calculateFocusScore(userId, period);
      return success(res, breakdown, 'Focus score breakdown retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
