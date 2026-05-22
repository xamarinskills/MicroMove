import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/conditions/user/{id}:
 *   patch:
 *     summary: Update a tracked condition
 *     description: Updates severity, notes, or active status of a historically tracked condition. Validates caller ownership before mutating.
 *     tags:
 *       - Conditions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The UUID of the user_condition row
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               severity:
 *                 type: string
 *                 enum: [mild, moderate, severe, null]
 *               notes:
 *                 type: string
 *                 maxLength: 500
 *               is_active:
 *                 type: boolean
 *               onset_date:
 *                 type: string
 *                 format: date
 *     responses:
 *       200:
 *         description: Updated successfully.
 *       400:
 *         description: Validation schema errors.
 *       401:
 *         description: Unauthenticated.
 *       404:
 *         description: Ownership check failed or not found.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('severity')
      .optional({ nullable: true })
      .isIn(['mild', 'moderate', 'severe'])
      .withMessage('Severity must be mild, moderate, or severe'),
    body('notes')
      .optional({ nullable: true, checkFalsy: true })
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters'),
    body('is_active')
      .optional()
      .isBoolean()
      .withMessage('is_active must be a boolean toggler'),
    body('onset_date')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601()
      .withMessage('Invalid onset date format')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rowId = req.params.id;
      const userId = req.user!.id;

      // ── SECURITY: Whitelist only allowed fields — prevent mass-assignment ──
      const { severity, notes, is_active, onset_date } = req.body;

      const updates: Record<string, unknown> = {};
      if (severity !== undefined)    updates.severity = severity;
      if (notes !== undefined)       updates.notes = notes;
      if (is_active !== undefined)   updates.is_active = is_active;
      if (onset_date !== undefined)  updates.onset_date = onset_date;

      if (Object.keys(updates).length === 0) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
      }

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Ownership enforced via both RLS (JWT token) and explicit .eq('user_id', userId)
      const { data, error: dbError } = await userClient
        .from('user_conditions')
        .update(updates)
        .eq('id', rowId)
        .eq('user_id', userId)
        .select()
        .single();

      if (dbError) {
        logger.error('Failed to update tracked condition', { error: dbError, userId, rowId });
        return error(
          res,
          'Tracked condition not found or you lack permission',
          404,
          ErrorCodes.NOT_FOUND
        );
      }

      return success(res, data, 'Condition details updated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
