import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/conditions/user/{id}:
 *   delete:
 *     summary: Soft-delete a tracked condition
 *     description: Toggles `is_active` to false for a tracked condition, effectively muting its influence on safe-exercise calculations without dropping clinical histories.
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
 *     responses:
 *       200:
 *         description: Soft deleted successfully.
 *       401:
 *         description: Unauthenticated.
 *       404:
 *         description: Ownership check failed or not found.
 *       500:
 *         description: Internal server error.
 */
router.delete(
  '/',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rowId = req.params.id;
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Perform a soft update to false leveraging RLS JWT controls inherently tying matches to userId.
      const { data, error: dbError } = await userClient
        .from('user_conditions')
        .update({ is_active: false })
        .eq('id', rowId)
        .eq('user_id', userId)
        .select()
        .single();

      if (dbError) {
        logger.error('Failed to soft-delete tracked condition', { error: dbError, userId, rowId });
        return error(
          res,
          'Tracked condition not found or you lack permission',
          404,
          ErrorCodes.NOT_FOUND
        );
      }

      return success(res, data, 'Condition archiving successful');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
