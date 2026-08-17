import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { supabaseAdmin } from '@/config/supabase';

const router = Router({ mergeParams: true });

const FIVE_MINUTES_MS = 5 * 60 * 1000;
const VALID_TRANSITIONS: Record<string, string[]> = {
  in_progress: ['completed'],
  scheduled:   ['completed'] // allow direct completion in edge cases
};

/**
 * @swagger
 * /api/dashboard/sessions/{id}/complete:
 *   patch:
 *     summary: Complete a scheduled session
 *     description: >
 *       Transitions a session to `completed`. Validates that `completed_at`
 *       (if provided) is within ±5 minutes of the server clock. The streak engine
 *       fires automatically via a Postgres DB trigger — no manual call needed.
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               mood_after:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *               completed_at:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Session completed successfully.
 *       400:
 *         description: completed_at is more than 5 minutes from server time.
 *       403:
 *         description: Ownership check failed.
 *       409:
 *         description: Invalid status transition.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('mood_after')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 5 })
      .withMessage('mood_after must be an integer between 1 and 5'),
    body('completed_at')
      .optional({ nullable: true })
      .isISO8601()
      .withMessage('completed_at must be a valid ISO 8601 timestamp')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sessionId = req.params.id;
      const userId = req.user!.id;
      const { mood_after, completed_at } = req.body;

      // ── Validate completed_at clock drift ─────────────────────────────
      const serverNow = Date.now();
      if (completed_at) {
        const clientTime = new Date(completed_at).getTime();
        if (Math.abs(serverNow - clientTime) > FIVE_MINUTES_MS) {
          return error(
            res,
            'completed_at is more than ±5 minutes from server time. Use server time or omit the field.',
            400,
            ErrorCodes.VALIDATION_ERROR
          );
        }
      }

      // ── Ownership check via user client (RLS enforcement) ──────────────────
      // We deliberately use a temporary user-scoped client ONLY for the
      // ownership read — so RLS guarantees the caller can only complete their
      // own sessions. The UPDATE itself uses supabaseAdmin so the
      // handle_session_completion trigger fires as postgres (SECURITY DEFINER)
      // and can INSERT into xp_transactions without auth.uid() being NULL.
      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch + ownership check
      const { data: session, error: fetchErr } = await userClient
        .from('scheduled_sessions')
        .select('id, user_id, status')
        .eq('id', sessionId)
        .maybeSingle();

      if (fetchErr || !session) {
        return error(res, 'Session not found', 404, ErrorCodes.NOT_FOUND);
      }

      if (session.user_id !== userId) {
        return error(res, 'You do not have permission to complete this session', 403, ErrorCodes.FORBIDDEN);
      }

      // Validate transition
      const allowed = VALID_TRANSITIONS[session.status] || [];
      if (!allowed.includes('completed')) {
        return error(
          res,
          `Cannot complete a session with status '${session.status}'.`,
          409,
          ErrorCodes.CONFLICT
        );
      }

      const resolvedCompletedAt = completed_at ?? new Date(serverNow).toISOString();

      // ── UPDATE via supabaseAdmin ────────────────────────────────────────────
      // Using service-role client so the handle_session_completion trigger
      // can INSERT into xp_transactions and user_badges without RLS blocking
      // auth.uid() (which is NULL in trigger context with anon key calls).
      const { data: updated, error: updateErr } = await supabaseAdmin
        .from('scheduled_sessions')
        .update({
          status: 'completed',
          completed_at: resolvedCompletedAt,
          mood_after: mood_after ?? null
        })
        .eq('id', sessionId)
        .eq('user_id', userId)          // belt-and-suspenders ownership guard
        .select('id, status, completed_at, mood_after, duration_min, title')
        .single();

      if (updateErr) {
        logger.error('Failed to complete session', { error: updateErr, sessionId, userId });
        return error(res, 'Failed to complete session', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // ── Asynchronously log progress metrics and award XP ────────────────────
      const logsToInsert: any[] = [
        {
          user_id: userId,
          session_id: sessionId,
          metric: 'custom',
          value: 1,
          unit: 'count',
          notes: `Completed break: ${updated.title || 'Session'}`,
          recorded_at: resolvedCompletedAt
        },
        {
          user_id: userId,
          session_id: sessionId,
          metric: 'duration_sec',
          value: (updated.duration_min || 2) * 60,
          unit: 'sec',
          notes: `Completed break: ${updated.title || 'Session'}`,
          recorded_at: resolvedCompletedAt
        }
      ]

      // Log mood_after if provided (mood_before comes from the session start payload)
      if (mood_after != null) {
        logsToInsert.push({
          user_id: userId,
          session_id: sessionId,
          metric: 'mood_after',
          value: mood_after,
          unit: 'score',
          notes: `Post-session mood for: ${updated.title || 'Session'}`,
          recorded_at: resolvedCompletedAt
        })
      };

      // Execute both insertions in background (admin client bypasses RLS cleanly)
      Promise.all([
        supabaseAdmin.from('progress_logs').insert(logsToInsert),
        supabaseAdmin.from('xp_transactions').insert({
          user_id: userId,
          amount: 200,
          reason: 'session_complete',
          source_id: sessionId,
          created_at: resolvedCompletedAt
        })
      ]).then(([logRes, xpRes]) => {
        if (logRes.error) {
          logger.warn('Failed to insert progress logs for completed session', { error: logRes.error, sessionId });
        }
        if (xpRes.error) {
          logger.warn('Failed to award XP for completed session', { error: xpRes.error, sessionId });
        }
      });

      return success(res, {
        id: updated.id,
        status: updated.status,
        completed_at: updated.completed_at,
        mood_after: updated.mood_after,
        streak_update_via: 'realtime'  // streak engine fires via DB trigger
      }, 'Session completed successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
