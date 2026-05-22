import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/dashboard/sessions/{id}/start:
 *   patch:
 *     summary: Start a scheduled session
 *     description: >
 *       Transitions a session from `scheduled` to `in_progress`. Returns
 *       403 if the session belongs to another user, 409 if the current
 *       status is not `scheduled`.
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
 *     responses:
 *       200:
 *         description: Session started successfully.
 *       403:
 *         description: Session belongs to another user.
 *       409:
 *         description: Invalid status transition.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sessionId = req.params.id;
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch first to validate ownership + current status
      const { data: session, error: fetchErr } = await userClient
        .from('scheduled_sessions')
        .select('id, user_id, status')
        .eq('id', sessionId)
        .maybeSingle();

      if (fetchErr || !session) {
        return error(res, 'Session not found', 404, ErrorCodes.NOT_FOUND);
      }

      if (session.user_id !== userId) {
        return error(res, 'You do not have permission to start this session', 403, ErrorCodes.FORBIDDEN);
      }

      if (session.status !== 'scheduled') {
        return error(
          res,
          `Cannot start a session with status '${session.status}'. Expected 'scheduled'.`,
          409,
          ErrorCodes.CONFLICT
        );
      }

      const { data: updated, error: updateErr } = await userClient
        .from('scheduled_sessions')
        .update({ status: 'in_progress', started_at: new Date().toISOString() })
        .eq('id', sessionId)
        .select()
        .single();

      if (updateErr) {
        logger.error('Failed to start session', { error: updateErr, sessionId, userId });
        return error(res, 'Failed to start session', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, updated, 'Session started successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
