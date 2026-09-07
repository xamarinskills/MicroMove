import { Router, Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';


const router = Router({ mergeParams: true });

const VALID_ROLES = ['member', 'coach'];

/**
 * POST /api/teams/:teamId/members/invite
 *
 * Adds an existing MicroMove user to the team by email.
 * Also accepts optional display_name, department, job_title, role.
 * Requires 'coach' role or above.
 *
 * If the user does not have a MicroMove account, stores a pending team_invitation
 * so they can be auto-added when they sign up.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [
    param('teamId').isUUID().withMessage('teamId must be a valid UUID'),
    body('email')
      .trim()
      .normalizeEmail({ gmail_remove_dots: false })
      .isEmail()
      .withMessage('A valid email address is required'),
    body('display_name')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 100 }),
    body('department')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 100 }),
    body('job_title')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 100 }),
    body('role')
      .optional()
      .isIn(VALID_ROLES)
      .withMessage(`role must be one of: ${VALID_ROLES.join(', ')}`),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const teamId    = req.params.teamId;
      const invitedBy = req.user!.id;
      const {
        email,
        display_name = null,
        department   = null,
        job_title    = null,
        role         = 'member',
      } = req.body;

      // Look up existing MicroMove account by email via auth.users
      const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.listUsers();

      // Targeted lookup — find user matching email
      let targetUserId: string | null = null;
      if (!authErr && authData?.users) {
        const match = authData.users.find(
          u => u.email?.toLowerCase() === email.toLowerCase()
        );
        targetUserId = match?.id ?? null;
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      if (targetUserId) {
        // User exists — add directly as team member
        const { error: insertErr } = await userClient
          .from('team_members')
          .insert({
            team_id:    teamId,
            user_id:    targetUserId,
            role,
            invited_by: invitedBy,
            department,
            job_title,
            source:     'manual',
          });

        if (insertErr) {
          if (insertErr.code === '23505') {
            return error(res, 'This user is already a member of the team.', 409, ErrorCodes.CONFLICT);
          }
          logger.error('Failed to insert team member', { error: insertErr.message, teamId, targetUserId });
          return error(res, 'Failed to add member', 500, ErrorCodes.INTERNAL_ERROR);
        }

        return success(res, {
          member_added: true,
          user_id: targetUserId,
          email,
        }, 'Member added successfully', 201);
      }

      // User doesn't exist — create a pending team_invitation
      const rawToken   = crypto.randomBytes(32).toString('hex');
      const token_hash = crypto.createHash('sha256').update(rawToken).digest('hex');

      const { error: invErr } = await supabaseAdmin
        .from('team_invitations')
        .insert({
          team_id:      teamId,
          email:        email.toLowerCase(),
          display_name,
          role,
          token_hash,
          status:       'pending',
          invited_by:   invitedBy,
        });

      if (invErr) {
        if (invErr.code === '23505') {
          return error(res, 'An invitation has already been sent to this email.', 409, ErrorCodes.CONFLICT);
        }
        logger.error('Failed to create team invitation', { error: invErr.message, teamId, email });
        return error(res, 'Failed to send invitation', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, {
        invited: true,
        email,
        note: 'No MicroMove account found. An invitation is pending — they will auto-join when they sign up.',
      }, 'Invitation created', 201);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
