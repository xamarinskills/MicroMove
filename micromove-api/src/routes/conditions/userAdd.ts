import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/conditions/user:
 *   post:
 *     summary: Track a new medical condition
 *     description: Adds a medical condition to the authenticated user's tracked history profile. If it already exists, merges the state and ensures it is active.
 *     tags:
 *       - Conditions
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - condition_id
 *             properties:
 *               condition_id:
 *                 type: string
 *                 format: uuid
 *               severity:
 *                 type: string
 *                 enum: [mild, moderate, severe]
 *               onset_date:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       201:
 *         description: Tracked successfully.
 *       400:
 *         description: Validation schema errors.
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
    body('condition_id')
      .trim()
      .isUUID('4')
      .withMessage('Valid Condition ID UUID required'),
    body('severity')
      .optional()
      .isIn(['mild', 'moderate', 'severe'])
      .withMessage('Severity must be one of: mild, moderate, severe'),
    body('onset_date')
      .optional({ checkFalsy: true })
      .isISO8601()
      .withMessage('Invalid onset date format (expected YYYY-MM-DD)'),
    body('notes')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { condition_id, severity, onset_date, notes } = req.body;
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const payload = {
        user_id: userId,
        condition_id,
        severity: severity || null,
        onset_date: onset_date || null,
        notes: notes || null,
        is_active: true,
      };

      const { data, error: dbError } = await userClient
        .from('user_conditions')
        .upsert(payload, {
          onConflict: 'user_id,condition_id',
          ignoreDuplicates: false 
        })
        .select()
        .single();

      if (dbError) {
        logger.error('Failed to track condition into user_conditions', { error: dbError, userId, payload });
        return error(
          res,
          'Failed to track condition',
          500,
          ErrorCodes.INTERNAL_ERROR
        );
      }

      res.status(201).json({
        success: true,
        data: data,
        message: 'Condition tracked successfully',
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
