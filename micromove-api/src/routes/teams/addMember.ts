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
 * POST /api/teams/:teamId/members/add
 * Manually add a member to a team by email.
 * - If the email maps to an existing MicroMove user → inserts into team_members
 * - If not found → creates a pending team_invitation record
 * - Enforces seat limits server-side
 * Requires 'coach' role or above.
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
      .isLength({ max: 120 })
      .withMessage('Name too long'),
    body('department')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 80 }),
    body('job_title')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 120 }),
    body('role')
      .optional()
      .isIn(['member', 'coach'])
      .withMessage('Role must be member or coach'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId } = req.params;
      const invitedBy = req.user!.id;
      const { email, display_name, department, job_title, role = 'member' } = req.body;

      // ── 1. Load team to check seat limit ──────────────────────────────────
      const { data: team, error: teamErr } = await supabaseAdmin
        .from('teams')
        .select('id, max_members, name')
        .eq('id', teamId)
        .single();

      if (teamErr || !team) {
        return error(res, 'Team not found', 404, ErrorCodes.NOT_FOUND);
      }

      // ── 2. Count current active members ───────────────────────────────────
      const { count: memberCount, error: countErr } = await supabaseAdmin
        .from('team_members')
        .select('id', { count: 'exact', head: true })
        .eq('team_id', teamId)
        .eq('status', 'active');

      if (countErr) {
        logger.error('Failed to count team members', { error: countErr.message, teamId });
        return error(res, 'Failed to check seat availability', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if ((memberCount ?? 0) >= team.max_members) {
        return error(
          res,
          `Seat limit reached. Your team plan allows up to ${team.max_members} members.`,
          409,
          ErrorCodes.CONFLICT
        );
      }

      // ── 3. Look up existing MicroMove user by email ───────────────────────
      // profiles.email is not guaranteed — use auth.users via admin API
      const { data: authUsers, error: lookupErr } = await supabaseAdmin.auth.admin.listUsers();
      if (lookupErr) {
        logger.error('Auth admin lookup failed', { error: lookupErr.message });
        return error(res, 'Failed to look up user', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const existingAuthUser = authUsers?.users?.find(
        u => u.email?.toLowerCase() === email.toLowerCase()
      );

      // ── 4a. User exists — add directly to team_members ───────────────────
      if (existingAuthUser) {
        // Check not already a member
        const { data: existing } = await supabaseAdmin
          .from('team_members')
          .select('id, status')
          .eq('team_id', teamId)
          .eq('user_id', existingAuthUser.id)
          .maybeSingle();

        if (existing) {
          return error(
            res,
            existing.status === 'active'
              ? 'This user is already an active member of the team.'
              : 'This user already has a membership record.',
            409,
            ErrorCodes.CONFLICT
          );
        }

        const { error: insertErr } = await supabaseAdmin
          .from('team_members')
          .insert({
            team_id: teamId,
            user_id: existingAuthUser.id,
            role,
            invited_by: invitedBy,
            status: 'active',
            source: 'manual',
          });

        if (insertErr) {
          if (insertErr.code === '23505') {
            return error(res, 'This user is already a member of the team.', 409, ErrorCodes.CONFLICT);
          }
          logger.error('Failed to insert team member', { error: insertErr.message, teamId });
          return error(res, 'Failed to add member', 500, ErrorCodes.INTERNAL_ERROR);
        }

        return success(res, {
          type: 'added',
          user_id: existingAuthUser.id,
          email,
          display_name: existingAuthUser.user_metadata?.display_name || display_name || email.split('@')[0],
        }, 'Member added successfully', 201);
      }

      // ── 4b. No account — create a pending invitation ─────────────────────
      // Check for existing pending invitation
      const { data: existingInvite } = await supabaseAdmin
        .from('team_invitations')
        .select('id, status, expires_at')
        .eq('team_id', teamId)
        .eq('status', 'pending')
        .ilike('email', email)
        .maybeSingle();

      if (existingInvite) {
        return error(
          res,
          'A pending invitation already exists for this email address.',
          409,
          ErrorCodes.CONFLICT
        );
      }

      // Generate secure token (stored as hash, token used in URL)
      const crypto = await import('crypto');
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      const { error: inviteErr } = await supabaseAdmin
        .from('team_invitations')
        .insert({
          team_id: teamId,
          email: email.toLowerCase(),
          role,
          token_hash: tokenHash,
          status: 'pending',
          invited_by: invitedBy,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

      if (inviteErr) {
        if (inviteErr.code === '23505') {
          return error(res, 'A pending invitation already exists for this email.', 409, ErrorCodes.CONFLICT);
        }
        logger.error('Failed to create invitation', { error: inviteErr.message, teamId });
        return error(res, 'Failed to create invitation', 500, ErrorCodes.INTERNAL_ERROR);
      }

      logger.info('Team invitation created (no existing account)', { teamId, email, invitedBy });

      return success(res, {
        type: 'invited',
        email,
        // Note: token would normally be sent via email — for now returned for dev/testing
        // In production, this should trigger an email delivery service
      }, 'Invitation created. User will be notified when email delivery is configured.', 201);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
