import { Router, Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { createClient } from '@supabase/supabase-js';

const router = Router({ mergeParams: true });

const VALID_ROLES = ['member', 'coach', 'owner'] as const;

/**
 * PATCH /api/teams/:teamId/members/:userId/role
 * Update a member's role. Only the team owner can promote/demote.
 * Owner cannot change their own role (transfer ownership not supported in MVP).
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('owner'),
  [
    param('teamId').isUUID().withMessage('teamId must be a valid UUID'),
    param('userId').isUUID().withMessage('userId must be a valid UUID'),
    body('role')
      .trim()
      .notEmpty()
      .withMessage('role is required')
      .isIn(VALID_ROLES)
      .withMessage(`role must be one of: ${VALID_ROLES.join(', ')}`),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId, userId: targetUserId } = req.params;
      const { role } = req.body;
      const callerId = req.user!.id;

      // Prevent owner demoting themselves via this endpoint
      if (callerId === targetUserId) {
        return error(
          res,
          'You cannot change your own role. To transfer ownership, contact support.',
          400,
          ErrorCodes.BAD_REQUEST
        );
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbErr, count } = await userClient
        .from('team_members')
        .update({ role })
        .eq('team_id', teamId)
        .eq('user_id', targetUserId)
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update member role', { error: dbErr.message, teamId, targetUserId });
        return error(res, 'Failed to update member role', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (!data) {
        return error(res, 'Member not found in this team', 404, ErrorCodes.NOT_FOUND);
      }

      return success(res, { user_id: targetUserId, role }, 'Member role updated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
