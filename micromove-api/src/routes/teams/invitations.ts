import { Router, Request, Response, NextFunction } from 'express';
import { param } from 'express-validator';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { writeLimiter, generalLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * GET /api/teams/:teamId/invitations
 * List pending email invitations. Requires coach or above.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [param('teamId').isUUID()],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId } = req.params;

      const { data, error: dbErr } = await supabaseAdmin
        .from('team_invitations')
        .select('id, email, display_name, role, status, expires_at, created_at')
        .eq('team_id', teamId)
        .eq('status', 'pending')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (dbErr) {
        logger.error('Failed to fetch invitations', { error: dbErr.message, teamId });
        return error(res, 'Failed to fetch invitations', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { invitations: data ?? [] }, 'Pending invitations retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * DELETE /api/teams/:teamId/invitations/:invId
 * Revoke a pending invitation. Requires coach or above.
 */
router.delete(
  '/:invId',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [
    param('teamId').isUUID(),
    param('invId').isUUID().withMessage('invId must be a valid UUID'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId, invId } = req.params;

      const { error: dbErr, count } = await supabaseAdmin
        .from('team_invitations')
        .update({ status: 'expired' })
        .eq('id', invId)
        .eq('team_id', teamId)
        .eq('status', 'pending');

      if (dbErr) {
        logger.error('Failed to revoke invitation', { error: dbErr.message, invId });
        return error(res, 'Failed to revoke invitation', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { revoked: true, invitation_id: invId }, 'Invitation revoked');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
