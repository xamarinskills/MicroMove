import { Router, Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * PATCH /api/teams/:teamId/setup-step
 * Persists the current setup step + status into teams.metadata.
 * Owner only. Used to restore setup state on refresh.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('owner'),
  [
    param('teamId').isUUID().withMessage('teamId must be a valid UUID'),
    body('step')
      .isInt({ min: 1, max: 3 })
      .withMessage('step must be 1, 2, or 3'),
    body('status')
      .optional()
      .isIn(['not_started', 'adding_members', 'members_ready', 'configuring_breaks', 'ready_to_launch', 'launched'])
      .withMessage('Invalid status value'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId } = req.params;
      const { step, status } = req.body;

      const { data: existing, error: fetchErr } = await supabaseAdmin
        .from('teams')
        .select('metadata')
        .eq('id', teamId)
        .single();

      if (fetchErr || !existing) {
        return error(res, 'Team not found', 404, ErrorCodes.NOT_FOUND);
      }

      const updatedMeta = {
        ...(existing.metadata || {}),
        setup_step: step,
        ...(status ? { setup_status: status } : {}),
        setup_updated_at: new Date().toISOString(),
      };

      const { error: updateErr } = await supabaseAdmin
        .from('teams')
        .update({ metadata: updatedMeta, updated_at: new Date().toISOString() })
        .eq('id', teamId);

      if (updateErr) {
        logger.error('Failed to update setup step', { error: updateErr.message, teamId });
        return error(res, 'Failed to save setup progress', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { setup_step: step, setup_status: status }, 'Setup progress saved');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
