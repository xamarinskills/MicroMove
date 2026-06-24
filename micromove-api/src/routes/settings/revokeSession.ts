import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '@/config/supabase';
import { requireAuth } from '@/middleware/auth';
import { success, error, ErrorCodes } from '@/utils/response';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/settings/security/sessions/{id}:
 *   delete:
 *     summary: Revoke an active session
 *     description: Terminates a specific active session. Validates that the session belongs to the user.
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The session ID to revoke
 *     responses:
 *       200:
 *         description: Session revoked successfully.
 *       401:
 *         description: Unauthenticated.
 *       403:
 *         description: Forbidden (session belongs to another user).
 *       404:
 *         description: Session not found.
 *       500:
 *         description: Internal server error.
 */
router.delete(
  '/:id',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const sessionId = req.params.id;

      if (!sessionId) {
        return error(res, 'Session ID is required.', 400, ErrorCodes.BAD_REQUEST);
      }

      // ── Step 1: Query sessions for user and check ownership ──
      const { data: sessions, error: queryErr } = await supabaseAdmin.rpc('get_user_sessions', {
        user_uuid: userId
      });

      if (queryErr || !sessions) {
        logger.error('Failed to list sessions for verification', { userId, error: queryErr?.message });
        return error(res, 'Unable to verify session ownership.', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const userSessionIds = sessions.map((s: any) => s.id);
      if (!userSessionIds.includes(sessionId)) {
        logger.warn('Revoke session rejected — session does not belong to user', { userId, sessionId });
        return error(res, 'Session not found or access denied.', 403, ErrorCodes.FORBIDDEN);
      }

      // ── Step 2: Destroy targeted session via RPC function ──
      const { data: isRevoked, error: revokeErr } = await supabaseAdmin.rpc('revoke_user_session', {
        session_uuid: sessionId
      });

      if (revokeErr || !isRevoked) {
        logger.error('Failed to revoke session via RPC revoke_user_session', { userId, sessionId, error: revokeErr?.message });
        return error(res, 'Unable to revoke session. Please try again later.', 500, ErrorCodes.INTERNAL_ERROR);
      }

      logger.info('User session revoked', { userId, sessionId });
      return success(res, null, 'Session revoked successfully.');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
