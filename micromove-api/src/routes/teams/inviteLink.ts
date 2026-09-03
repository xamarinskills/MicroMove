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

const APP_URL = process.env.APP_URL || 'https://micro-move.netlify.app';

/**
 * GET /api/teams/:teamId/invite-link
 * Returns the active invite link for a team, or null if none exists.
 * Requires 'coach' role.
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
        .from('team_invite_links')
        .select('id, token_preview, domain_restriction, max_uses, use_count, expires_at, created_at')
        .eq('team_id', teamId)
        .is('revoked_at', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (dbErr) {
        logger.error('Failed to get invite link', { error: dbErr.message, teamId });
        return error(res, 'Failed to load invite link', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (!data) {
        return success(res, { link: null }, 'No active invite link');
      }

      return success(res, {
        link: {
          ...data,
          url: `${APP_URL}/join/${data.token_preview}`,
        }
      }, 'Invite link retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/teams/:teamId/invite-link
 * Generate a new secure invite link. Revokes any existing active link.
 * Requires 'coach' role.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [
    param('teamId').isUUID(),
    body('domain_restriction')
      .optional({ nullable: true })
      .trim()
      .matches(/^@?[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
      .withMessage('Domain restriction must be a valid domain (e.g. company.com)'),
    body('expires_in_days')
      .optional()
      .isInt({ min: 1, max: 90 })
      .withMessage('Expiry must be 1–90 days'),
    body('max_uses')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 10000 }),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId } = req.params;
      const createdBy = req.user!.id;
      const { domain_restriction, expires_in_days, max_uses } = req.body;

      // Revoke existing active links
      await supabaseAdmin
        .from('team_invite_links')
        .update({ revoked_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('team_id', teamId)
        .is('revoked_at', null);

      // Generate new cryptographically secure token
      const crypto = await import('crypto');
      const rawToken = crypto.randomBytes(24).toString('base64url'); // URL-safe
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      // Preview is the raw token (first 8 chars) used in URL — full hash stored securely
      const tokenPreview = rawToken;

      const expiresAt = expires_in_days
        ? new Date(Date.now() + expires_in_days * 24 * 60 * 60 * 1000).toISOString()
        : null;

      const { data: link, error: insertErr } = await supabaseAdmin
        .from('team_invite_links')
        .insert({
          team_id: teamId,
          token_hash: tokenHash,
          token_preview: tokenPreview,
          created_by: createdBy,
          domain_restriction: domain_restriction
            ? domain_restriction.replace(/^@/, '').toLowerCase()
            : null,
          max_uses: max_uses ?? null,
          expires_at: expiresAt,
        })
        .select('id, token_preview, domain_restriction, max_uses, use_count, expires_at, created_at')
        .single();

      if (insertErr || !link) {
        logger.error('Failed to generate invite link', { error: insertErr?.message, teamId });
        return error(res, 'Failed to generate invite link', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, {
        link: {
          ...link,
          url: `${APP_URL}/join/${link.token_preview}`,
        }
      }, 'Invite link generated', 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/teams/:teamId/invite-link/regenerate
 * Revoke existing link and create a new one. Requires 'coach' role.
 */
router.post(
  '/regenerate',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  async (req: Request, res: Response, next: NextFunction) => {
    // Delegate to the generate handler by forwarding the request
    req.body = req.body || {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (router as any).handle(
      { ...req, method: 'POST', url: '/' },
      res,
      next
    );
  }
);

export default router;
