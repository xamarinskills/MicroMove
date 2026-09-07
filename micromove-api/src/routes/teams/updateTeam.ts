import { Router, Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * PATCH /api/teams/:teamId
 * Update team name, description, avatar_url.
 * Requires 'owner' role.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('owner'),
  [
    param('teamId').isUUID().withMessage('teamId must be a valid UUID'),
    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Team name cannot be empty')
      .isLength({ max: 80 })
      .withMessage('Team name cannot exceed 80 characters'),
    body('description')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 })
      .withMessage('Description cannot exceed 500 characters'),
    body('avatar_url')
      .optional({ nullable: true })
      .trim()
      .isURL()
      .withMessage('avatar_url must be a valid URL'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId } = req.params;
      const { name, description, avatar_url } = req.body;

      const patch: Record<string, unknown> = {};
      if (name        !== undefined) patch.name        = name;
      if (description !== undefined) patch.description = description;
      if (avatar_url  !== undefined) patch.avatar_url  = avatar_url;

      if (Object.keys(patch).length === 0) {
        return error(res, 'No fields provided to update', 400, ErrorCodes.BAD_REQUEST);
      }

      const { data, error: dbErr } = await supabaseAdmin
        .from('teams')
        .update(patch)
        .eq('id', teamId)
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update team', { error: dbErr.message, teamId });
        return error(res, 'Failed to update team', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Team updated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
