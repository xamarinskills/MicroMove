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
 * /api/challenges/assignments/{id}/progress:
 *   patch:
 *     summary: Update progress of a challenge assignment
 *     description: Updates the progress percentage. Autocompletes if reaching 100%.
 *     tags:
 *       - Challenges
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
 *             required:
 *               - progress_pct
 *             properties:
 *               progress_pct:
 *                 type: integer
 *                 minimum: 0
 *                 maximum: 100
 *     responses:
 *       200:
 *         description: Progress updated.
 *       400:
 *         description: Validation error.
 *       401:
 *         description: Unauthenticated.
 *       404:
 *         description: Assignment not found or ownership failed.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('progress_pct').isInt({ min: 0, max: 100 }).withMessage('Progress must be between 0 and 100')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const assignmentId = req.params.id;
      const { progress_pct } = req.body;
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const updates: any = { progress_pct };
      if (progress_pct === 100) {
        updates.end_date = new Date().toISOString();
      }

      const { data, error: dbError } = await userClient
        .from('program_assignments')
        .update(updates)
        .eq('id', assignmentId)
        .eq('user_id', userId)
        .select()
        .single();

      if (dbError) {
        logger.error('Failed to update challenge progress', { error: dbError, userId, assignmentId });
        if (dbError.code === 'PGRST116') {
          return error(res, 'Assignment not found or unauthorized', 404, ErrorCodes.NOT_FOUND);
        }
        return error(res, 'Failed to update progress', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Progress updated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
