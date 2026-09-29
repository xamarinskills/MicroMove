import { Router, Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter, writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * GET /api/challenges/invites
 * Returns pending challenge invites for the authenticated user.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const { data, error: dbError } = await supabaseAdmin
        .from('challenge_invites')
        .select(`
          id,
          status,
          created_at,
          template_id,
          program_templates (
            id, name, description, scope, emoji, metric, target_label, reward_xp,
            duration_weeks, difficulty, is_public
          ),
          inviter:inviter_id (
            id, display_name, avatar_url
          )
        `)
        .eq('invitee_id', userId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (dbError) {
        logger.error('Failed to fetch challenge invites', { error: dbError, userId });
        return error(res, 'Failed to fetch invites', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const invites = (data || []).map((inv: any) => {
        const template = Array.isArray(inv.program_templates) ? inv.program_templates[0] : inv.program_templates;
        const inviter = Array.isArray(inv.inviter) ? inv.inviter[0] : inv.inviter;
        const initials = (inviter?.display_name || 'U')
          .split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
        return {
          id: inv.id,
          template_id: inv.template_id,
          template,
          inviter: { ...inviter, initials },
          created_at: inv.created_at,
        };
      });

      return success(res, { invites }, 'Invites retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PATCH /api/challenges/invites/:id
 * Accept or decline a challenge invite.
 */
router.patch(
  '/:id',
  writeLimiter,
  requireAuth,
  [
    param('id').isUUID().withMessage('Invalid invite ID'),
    body('status').isIn(['accepted', 'declined']).withMessage('status must be accepted or declined'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const inviteId = req.params.id;
      const { status } = req.body;

      const { data: invite, error: fetchErr } = await supabaseAdmin
        .from('challenge_invites')
        .select('id, template_id, invitee_id, status')
        .eq('id', inviteId)
        .eq('invitee_id', userId)
        .single();

      if (fetchErr || !invite) {
        return error(res, 'Invite not found', 404, ErrorCodes.NOT_FOUND);
      }

      if (invite.status !== 'pending') {
        return error(res, 'Invite already responded to', 409, ErrorCodes.VALIDATION_ERROR);
      }

      const { error: updateErr } = await supabaseAdmin
        .from('challenge_invites')
        .update({ status })
        .eq('id', inviteId);

      if (updateErr) {
        logger.error('Failed to update invite status', { error: updateErr, inviteId });
        return error(res, 'Failed to update invite', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (status === 'accepted') {
        const today = new Date().toISOString().split('T')[0];
        const { data: template } = await supabaseAdmin
          .from('program_templates')
          .select('duration_weeks')
          .eq('id', invite.template_id)
          .single();

        const durationWeeks = template?.duration_weeks ?? 1;
        const endDate = new Date(Date.now() + durationWeeks * 7 * 24 * 60 * 60 * 1000)
          .toISOString().split('T')[0];

        await supabaseAdmin
          .from('program_assignments')
          .upsert(
            { user_id: userId, template_id: invite.template_id, start_date: today, end_date: endDate, is_active: true, progress_pct: 0 },
            { onConflict: 'user_id,template_id', ignoreDuplicates: true }
          );
      }

      return success(res, { id: inviteId, status }, `Invite ${status} successfully`);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
