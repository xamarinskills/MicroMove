import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { createClient } from '@supabase/supabase-js';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/progress/goals/{id}:
 *   patch:
 *     summary: Update a fitness goal
 *     description: Updates progress or status of a user-owned goal. Ownership verified before mutation.
 *     tags:
 *       - Progress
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
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               current_value:
 *                 type: number
 *               status:
 *                 type: string
 *                 enum: [active, achieved, paused]
 *               target_date:
 *                 type: string
 *                 format: date
 *               description:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       200:
 *         description: Goal updated.
 *       400:
 *         description: Validation error.
 *       401:
 *         description: Unauthenticated.
 *       404:
 *         description: Goal not found or not owned by user.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('current_value').optional().isNumeric(),
    body('status').optional().isIn(['active', 'achieved', 'paused']),
    body('target_date').optional({ nullable: true }).isISO8601(),
    body('description').optional({ nullable: true }).isLength({ max: 500 }),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rowId = req.params.id;
      const userId = req.user!.id;

      // ── SECURITY: Whitelist allowed update fields ──
      const { current_value, status, target_date, description } = req.body;

      const updates: Record<string, unknown> = {};
      if (current_value !== undefined) updates.current_value = current_value;
      if (status !== undefined)        updates.status = status;
      if (target_date !== undefined)   updates.target_date = target_date;
      if (description !== undefined)   updates.description = description;

      if (Object.keys(updates).length === 0) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch goal first to verify ownership and check target_value
      const { data: goal, error: fetchErr } = await userClient
        .from('goals')
        .select('target_value')
        .eq('id', rowId)
        .eq('user_id', userId) // ownership check
        .single();

      if (fetchErr || !goal) {
        return error(res, 'Goal not found', 404, ErrorCodes.NOT_FOUND);
      }

      // Auto-mark as achieved if current_value meets or exceeds target
      if (updates.current_value !== undefined) {
        if (Number(updates.current_value) >= Number(goal.target_value)) {
          updates.status = 'achieved';
        }
      }

      updates.updated_at = new Date().toISOString();

      const { data, error: dbErr } = await userClient
        .from('goals')
        .update(updates)
        .eq('id', rowId)
        .eq('user_id', userId) // double-check ownership in WHERE clause
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update goal', { error: dbErr.message, userId, rowId });
        return error(res, 'Failed to update goal', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Goal updated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
