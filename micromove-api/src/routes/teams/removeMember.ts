import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { writeLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/teams/{teamId}/members/{userId}:
 *   delete:
 *     summary: Remove a member from the team
 *     description: >
 *       Removes a member. The team owner cannot remove themselves.
 *       Requires 'owner' role.
 *     tags:
 *       - Teams
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: teamId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Member removed successfully.
 *       400:
 *         description: Cannot remove yourself as owner.
 *       403:
 *         description: Insufficient role.
 *       404:
 *         description: Member not found.
 *       500:
 *         description: Internal server error.
 */
router.delete(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('owner'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId, userId: targetUserId } = req.params;
      const callerId = req.user!.id;

      // Cannot remove self if owner
      if (callerId === targetUserId) {
        return error(
          res,
          'Team owners cannot remove themselves. Transfer ownership first.',
          400,
          ErrorCodes.BAD_REQUEST
        );
      }

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { error: deleteErr, count } = await userClient
        .from('team_members')
        .delete({ count: 'exact' })
        .eq('team_id', teamId)
        .eq('user_id', targetUserId);

      if (deleteErr) {
        logger.error('Failed to remove team member', { error: deleteErr, teamId, targetUserId });
        return error(res, 'Failed to remove member', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if ((count ?? 0) === 0) {
        return error(res, 'Member not found in this team', 404, ErrorCodes.NOT_FOUND);
      }

      return success(res, { removed: true, user_id: targetUserId }, 'Member removed successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
