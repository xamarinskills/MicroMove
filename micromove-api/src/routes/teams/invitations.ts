import { Router, Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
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
 * List pending invitations for a team. Requires 'coach' role.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  requireTeamRole('coach'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId } = req.params;

      const { data, error: dbErr } = await supabaseAdmin
        .from('team_invitations')
        .select('id, email, role, status, invited_by, expires_at, accepted_at, created_at')
        .eq('team_id', teamId)
        .order('created_at', { ascending: false });

      if (dbErr) {
        logger.error('Failed to list invitations', { error: dbErr.message, teamId });
        return error(res, 'Failed to load invitations', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { invitations: data || [] }, 'Invitations retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/teams/:teamId/invitations
 * Create a pending invitation by email (batch supported via emails array).
 * Requires 'coach' role.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [
    param('teamId').isUUID().withMessage('teamId must be a valid UUID'),
    body('emails')
      .isArray({ min: 1, max: 50 })
      .withMessage('Provide 1–50 email addresses'),
    body('emails.*')
      .trim()
      .normalizeEmail({ gmail_remove_dots: false })
      .isEmail()
      .withMessage('Each item must be a valid email'),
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
      const { emails, role = 'member' } = req.body;

      const uniqueEmails: string[] = [...new Set((emails as string[]).map(e => e.toLowerCase()))];

      // ── Seat limit check ────────────────────────────────────────────────
      const { data: team } = await supabaseAdmin
        .from('teams')
        .select('max_members')
        .eq('id', teamId)
        .single();

      const { count: activeCount } = await supabaseAdmin
        .from('team_members')
        .select('id', { count: 'exact', head: true })
        .eq('team_id', teamId)
        .eq('status', 'active');

      const { count: pendingCount } = await supabaseAdmin
        .from('team_invitations')
        .select('id', { count: 'exact', head: true })
        .eq('team_id', teamId)
        .eq('status', 'pending');

      const totalOccupied = (activeCount ?? 0) + (pendingCount ?? 0);
      const available = (team?.max_members ?? 50) - totalOccupied;

      if (uniqueEmails.length > available) {
        return error(
          res,
          `Only ${available} seat(s) available. You tried to invite ${uniqueEmails.length}.`,
          409,
          ErrorCodes.CONFLICT
        );
      }

      // ── Find which emails already have accounts ─────────────────────────
      const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
      const existingAccountEmails = new Set(
        (authUsers?.users || []).map(u => u.email?.toLowerCase()).filter(Boolean)
      );

      // ── Find which are already members ─────────────────────────────────
      const { data: currentMembers } = await supabaseAdmin
        .from('team_members')
        .select('user_id')
        .eq('team_id', teamId)
        .eq('status', 'active');

      const memberUserIds = new Set((currentMembers || []).map(m => m.user_id));

      // ── Find existing pending invitations ───────────────────────────────
      const { data: existingInvites } = await supabaseAdmin
        .from('team_invitations')
        .select('email')
        .eq('team_id', teamId)
        .eq('status', 'pending');

      const pendingEmails = new Set((existingInvites || []).map(i => i.email.toLowerCase()));

      const crypto = await import('crypto');
      const results: { email: string; status: string; reason?: string }[] = [];
      const toInsert: any[] = [];

      for (const email of uniqueEmails) {
        if (pendingEmails.has(email)) {
          results.push({ email, status: 'skipped', reason: 'Invitation already pending' });
          continue;
        }

        // Check if already a member
        if (existingAccountEmails.has(email)) {
          const authUser = (authUsers?.users || []).find(u => u.email?.toLowerCase() === email);
          if (authUser && memberUserIds.has(authUser.id)) {
            results.push({ email, status: 'skipped', reason: 'Already a team member' });
            continue;
          }
        }

        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

        toInsert.push({
          team_id: teamId,
          email,
          role,
          token_hash: tokenHash,
          status: 'pending',
          invited_by: invitedBy,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

        results.push({ email, status: 'invited' });
      }

      if (toInsert.length > 0) {
        const { error: insertErr } = await supabaseAdmin
          .from('team_invitations')
          .insert(toInsert);

        if (insertErr) {
          logger.error('Batch invitation insert failed', { error: insertErr.message, teamId });
          return error(res, 'Failed to create invitations', 500, ErrorCodes.INTERNAL_ERROR);
        }
      }

      const invited = results.filter(r => r.status === 'invited').length;
      const skipped = results.filter(r => r.status === 'skipped').length;

      return success(res, {
        results,
        summary: { invited, skipped, total: uniqueEmails.length },
      }, `${invited} invitation(s) sent${skipped > 0 ? `, ${skipped} skipped` : ''}`, 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * DELETE /api/teams/:teamId/invitations/:invitationId
 * Revoke a pending invitation. Requires 'coach' role.
 */
router.delete(
  '/:invitationId',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [
    param('teamId').isUUID(),
    param('invitationId').isUUID().withMessage('invitationId must be a valid UUID'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId, invitationId } = req.params;

      const { error: updateErr } = await supabaseAdmin
        .from('team_invitations')
        .update({ status: 'revoked', updated_at: new Date().toISOString() })
        .eq('id', invitationId)
        .eq('team_id', teamId)
        .eq('status', 'pending');

      if (updateErr) {
        logger.error('Failed to revoke invitation', { error: updateErr.message, invitationId });
        return error(res, 'Failed to revoke invitation', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { revoked: true }, 'Invitation revoked');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
