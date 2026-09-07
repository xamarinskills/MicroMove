import { Router, Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { writeLimiter, generalLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import crypto from 'crypto';

const router = Router({ mergeParams: true });

/** Hashes the raw token for storage. Returns hex SHA-256. */
function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

/** Returns first 8 chars of token as a safe preview for display. */
function previewToken(raw: string): string {
  return raw.slice(0, 8);
}

/**
 * GET /api/teams/:teamId/invite-links
 * List non-revoked invite links. Requires coach or above.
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
        .from('team_invite_links')
        .select('id, token_preview, domain_restriction, max_uses, use_count, expires_at, created_at')
        .eq('team_id', teamId)
        .is('revoked_at', null)
        .order('created_at', { ascending: false });

      if (dbErr) {
        logger.error('Failed to fetch invite links', { error: dbErr.message, teamId });
        return error(res, 'Failed to fetch invite links', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { links: data ?? [] }, 'Invite links retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/teams/:teamId/invite-links
 * Create a new invite link. Requires coach or above.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [
    param('teamId').isUUID().withMessage('teamId must be a valid UUID'),
    body('domain_restriction')
      .optional({ nullable: true })
      .trim()
      .matches(/^[a-z0-9.-]+\.[a-z]{2,}$/i)
      .withMessage('domain_restriction must be a valid domain (e.g. company.com)'),
    body('max_uses')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 500 })
      .withMessage('max_uses must be between 1 and 500'),
    body('expires_hours')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 720 })
      .withMessage('expires_hours must be between 1 and 720'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId } = req.params;
      const { domain_restriction, max_uses, expires_hours } = req.body;
      const createdBy = req.user!.id;

      const rawToken = crypto.randomBytes(32).toString('hex');
      const token_hash    = hashToken(rawToken);
      const token_preview = previewToken(rawToken);

      const expires_at = expires_hours
        ? new Date(Date.now() + expires_hours * 60 * 60 * 1000).toISOString()
        : null;

      const { data, error: dbErr } = await supabaseAdmin
        .from('team_invite_links')
        .insert({
          team_id: teamId,
          token_hash,
          token_preview,
          created_by:          createdBy,
          domain_restriction:  domain_restriction ?? null,
          max_uses:            max_uses ?? null,
          expires_at,
        })
        .select('id, token_preview, domain_restriction, max_uses, use_count, expires_at, created_at')
        .single();

      if (dbErr) {
        logger.error('Failed to create invite link', { error: dbErr.message, teamId });
        return error(res, 'Failed to create invite link', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Return the full raw token ONCE for the creator to copy.
      // It is never stored; only the hash is persisted.
      const appUrl = process.env.APP_URL || 'https://micro-move.netlify.app';
      return success(res, {
        ...data,
        invite_url: `${appUrl}/join?token=${rawToken}`,
      }, 'Invite link created', 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * DELETE /api/teams/:teamId/invite-links/:linkId
 * Revoke an invite link. Requires coach or above.
 */
router.delete(
  '/:linkId',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [
    param('teamId').isUUID(),
    param('linkId').isUUID().withMessage('linkId must be a valid UUID'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId, linkId } = req.params;

      const { error: dbErr, count } = await supabaseAdmin
        .from('team_invite_links')
        .update({ revoked_at: new Date().toISOString() })
        .eq('id', linkId)
        .eq('team_id', teamId)
        .is('revoked_at', null);

      if (dbErr) {
        logger.error('Failed to revoke invite link', { error: dbErr.message, linkId });
        return error(res, 'Failed to revoke invite link', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { revoked: true, link_id: linkId }, 'Invite link revoked');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
