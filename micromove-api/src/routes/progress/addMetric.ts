import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

const SNAPSHOT_METRICS = ['pain_score', 'mobility_score', 'health_score'];

/**
 * @swagger
 * /api/progress/metrics:
 *   post:
 *     summary: Log a tracking metric natively into chronologically flat layouts
 *     description: Appends a specific log structure securely tied to user profile. Snapshot constraints like pain_score safely bounce directly mapping to user_metrics maps simultaneously across arrays!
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
 *               - metric
 *               - value
 *             properties:
 *               metric:
 *                 type: string
 *               value:
 *                 type: number
 *               unit:
 *                 type: string
 *               notes:
 *                 type: string
 *                 maxLength: 255
 *               session_id:
 *                 type: string
 *                 format: uuid
 *               recorded_at:
 *                 type: string
 *                 format: date-time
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
    body('metric')
      .trim()
      .notEmpty()
      .withMessage('Metric schema key descriptor is required natively'),
    body('value')
      .isNumeric()
      .withMessage('Measurement value validation parsing requires numerical format'),
    body('unit').optional().trim(),
    body('notes').optional().trim().isLength({ max: 255 }),
    body('session_id').optional({ nullable: true }).isUUID('4'),
    body('recorded_at').optional().isISO8601()
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { metric, value, unit, notes, session_id, recorded_at } = req.body;
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const timestamp = recorded_at || new Date().toISOString();

      // Ensure explicit logical boundaries natively isolating updates internally via strict mapping
      const { data: logEntry, error: logError } = await userClient
        .from('progress_logs')
        .insert({
           user_id: userId,
           metric,
           value,
           unit: unit || null,
           notes: notes || null,
           session_id: session_id || null,
           recorded_at: timestamp
        })
        .select()
        .single();
        
      if (logError) {
         logger.error('Database payload failure appending native log matrices', { error: logError, userId });
         return error(res, 'Failed securely saving tracker constraints natively', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Check overarching snapshot triggers explicitly bouncing mappings inward towards core UI modules globally.
      if (SNAPSHOT_METRICS.includes(metric)) {
         const { error: upsertErr } = await userClient
           .from('user_metrics')
           .upsert({
               user_id: userId,
               metric_name: metric,
               value,
               last_updated: timestamp
           }, {
               onConflict: 'user_id,metric_name'
           });
           
         if (upsertErr) {
             // We do not crash the REST trace output boundary securely logic but track logs purely for metric bugs natively!
             logger.warn('Failed syncing snapshot explicitly isolating core db mapping boundaries natively matching UUID bounds', { upsertErr });
         }
      }

      return success(res, logEntry, 'Metric tracked securely', 201);
    } catch (err) {
       return next(err);
    }
  }
);

export default router;
