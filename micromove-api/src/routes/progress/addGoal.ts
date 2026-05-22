import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/progress/goals:
 *   post:
 *     summary: Store explicitly mapped tracking goal boundaries safely globally.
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
 *             required:
 *               - title
 *               - metric
 *               - target_value
 *             properties:
 *               title:
 *                 type: string
 *               metric:
 *                 type: string
 *               target_value:
 *                 type: number
 *               unit:
 *                 type: string
 *               target_date:
 *                 type: string
 *                 format: date
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Successfully recorded globally.
 *       400:
 *         description: Validation schema errors.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal Error.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('title').trim().notEmpty().withMessage('Goal title bounds required natively'),
    body('metric').trim().notEmpty().withMessage('Goal tracking matrix boundary mapping constraint required explicitly'),
    body('target_value').isNumeric().withMessage('Measurement explicitly requiring numerical values'),
    body('unit').optional().trim(),
    body('target_date').optional({ nullable: true }).isISO8601(),
    body('description').optional().trim().isLength({ max: 500 })
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { title, metric, target_value, unit, target_date, description } = req.body;
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const timestamp = new Date().toISOString();

      const { data, error: dbErr } = await userClient
        .from('goals')
        .insert({
           user_id: userId,
           title,
           metric,
           target_value,
           unit: unit || null,
           target_date: target_date || null,
           description: description || null,
           status: 'active',
           created_at: timestamp,
           updated_at: timestamp
        })
        .select()
        .single();

      if (dbErr) {
         logger.error('Failed mapping explicitly requested constraints storing native user targets correctly internally', { error: dbErr, userId });
         return error(res, 'Internal mapping exception binding data configurations globally securely', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Tracking definitions aggregated seamlessly safely correctly matched metrics constraints explicitly mapping', 201);
    } catch (err) {
       return next(err);
    }
  }
);

export default router;
