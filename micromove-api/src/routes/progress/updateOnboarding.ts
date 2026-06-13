import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { createClient } from '@supabase/supabase-js';

const router = Router();

/**
 * @swagger
 * /api/progress/onboarding:
 *   patch:
 *     summary: Update onboarding progress
 *     description: Saves the user's current onboarding step and data. Idempotent — safe to call multiple times.
 *     tags:
 *       - Progress
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               step_reached:
 *                 type: integer
 *               fitness_level:
 *                 type: string
 *               primary_goals:
 *                 type: array
 *                 items:
 *                   type: string
 *               work_setup:
 *                 type: string
 *               hours_at_desk:
 *                 type: number
 *               breaks_per_day:
 *                 type: integer
 *               answers:
 *                 type: object
 *               status:
 *                 type: string
 *                 enum: [pending, in_progress, completed]
 *     responses:
 *       200:
 *         description: Onboarding status updated.
 *       400:
 *         description: Validation error.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('step_reached').optional().isInt({ min: 0 }),
    body('fitness_level').optional().isString(),
    body('primary_goals').optional().isArray(),
    body('work_setup').optional().isString(),
    body('hours_at_desk').optional().isNumeric(),
    body('breaks_per_day').optional().isInt({ min: 0 }),
    body('status').optional().isIn(['pending', 'in_progress', 'completed']).withMessage('status must be pending, in_progress, or completed'),
    body('answers').optional().isObject(),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── SECURITY: Whitelist allowed onboarding fields — no mass-assignment ──
      const {
        step_reached, fitness_level, primary_goals,
        work_setup, hours_at_desk, breaks_per_day,
        answers, status,
      } = req.body;

      const updates: Record<string, unknown> = {};
      if (step_reached !== undefined)   updates.step_reached = step_reached;
      if (fitness_level !== undefined)  updates.fitness_level = fitness_level;
      if (primary_goals !== undefined)  updates.primary_goals = primary_goals;
      if (work_setup !== undefined)     updates.work_setup = work_setup;
      if (hours_at_desk !== undefined)  updates.hours_at_desk = hours_at_desk;
      if (breaks_per_day !== undefined) updates.breaks_per_day = breaks_per_day;
      if (answers !== undefined)        updates.answers = answers;
      if (status !== undefined)         updates.status = status;

      if (Object.keys(updates).length === 0) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
      }

      // Auto-stamp completion time
      if (updates.status === 'completed') {
        updates.completed_at = new Date().toISOString();
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbErr } = await userClient
        .from('user_onboarding')
        .upsert({ id: userId, ...updates }, { onConflict: 'id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update onboarding', { error: dbErr.message, userId });
        return error(res, 'Failed to update onboarding', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Onboarding updated');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
