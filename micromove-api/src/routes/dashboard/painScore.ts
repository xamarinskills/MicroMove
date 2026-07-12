import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

const SNAPSHOT_METRIC = 'pain_score';

/**
 * @swagger
 * /api/dashboard/pain-score:
 *   post:
 *     summary: Log a pain score entry
 *     description: >
 *       Appends a new pain_score entry to `progress_logs` (append-only) and
 *       simultaneously upserts the latest snapshot into `user_metrics`.
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - value
 *             properties:
 *               value:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 10
 *               notes:
 *                 type: string
 *                 maxLength: 500
 *               recorded_at:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Pain score logged successfully.
 *       400:
 *         description: Validation error.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal server error.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('value')
      .isFloat({ min: 0, max: 10 })
      .withMessage('Pain score must be a number between 0 and 10'),
    body('notes')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters'),
    body('recorded_at')
      .optional({ nullable: true })
      .isISO8601()
      .withMessage('recorded_at must be a valid ISO 8601 timestamp')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { value, notes, recorded_at } = req.body;
      const userId = req.user!.id;
      const timestamp = recorded_at ?? new Date().toISOString();

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // 1. Append-only insert into progress_logs
      const { data: logEntry, error: logErr } = await userClient
        .from('progress_logs')
        .insert({
          user_id: userId,
          metric: SNAPSHOT_METRIC,
          value,
          notes: notes ?? null,
          recorded_at: timestamp
        })
        .select()
        .single();

      if (logErr) {
        logger.error('Failed to insert pain score log', { error: logErr, userId });
        return error(res, 'Failed to save pain score', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // 2. Upsert latest snapshot into user_metrics (fire-and-forget style, but we still log failures)
      // NOTE: column is `metric` (not `metric_name`) per user_metrics schema
      const { error: upsertErr } = await userClient
        .from('user_metrics')
        .upsert(
          { user_id: userId, metric: SNAPSHOT_METRIC, value, recorded_at: timestamp },
          { onConflict: 'user_id,metric' }
        );


      if (upsertErr) {
        logger.warn('Pain score logged but user_metrics snapshot upsert failed', {
          error: upsertErr,
          userId
        });
      }

      return success(res, logEntry, 'Pain score logged successfully', 201);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
