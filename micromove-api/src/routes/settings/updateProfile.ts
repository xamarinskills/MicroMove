import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { createClient } from '@supabase/supabase-js';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/settings/profile:
 *   patch:
 *     summary: Update user profile
 *     description: Updates the main profile attributes. Checks username uniqueness.
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               display_name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 60
 *               username:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 30
 *               avatar_url:
 *                 type: string
 *                 format: uri
 *               bio:
 *                 type: string
 *                 maxLength: 300
 *               timezone:
 *                 type: string
 *               locale:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated.
 *       400:
 *         description: Validation error or no fields.
 *       401:
 *         description: Unauthenticated.
 *       409:
 *         description: Username already taken.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('display_name').optional().trim().isLength({ min: 2, max: 60 }),
    body('username').optional().trim().isLength({ min: 3, max: 30 }).matches(/^[a-zA-Z0-9_]+$/).withMessage('Username must be alphanumeric with underscores only'),
    body('avatar_url').optional({ nullable: true }).isURL().withMessage('avatar_url must be a valid URL'),
    body('bio').optional({ nullable: true }).trim().isLength({ max: 300 }),
    body('timezone').optional().isString(),
    body('locale').optional().isString(),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── SECURITY: Explicitly whitelist allowed profile fields (no mass-assignment) ──
      // This prevents a user from injecting fields like role, plan, is_active, stripe_customer_id
      const { display_name, username, avatar_url, bio, timezone, locale } = req.body;

      const updates: Record<string, unknown> = {};
      if (display_name !== undefined) updates.display_name = display_name;
      if (username !== undefined)     updates.username = username;
      if (avatar_url !== undefined)   updates.avatar_url = avatar_url;
      if (bio !== undefined)          updates.bio = bio;
      if (timezone !== undefined)     updates.timezone = timezone;
      if (locale !== undefined)       updates.locale = locale;

      if (Object.keys(updates).length === 0) {
        return error(res, 'No fields provided', 400, ErrorCodes.NO_FIELDS);
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbErr } = await userClient
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select('id, display_name, username, avatar_url, bio, timezone, locale, updated_at')
        .single();

      if (dbErr) {
        // Postgres unique violation code
        if (dbErr.code === '23505' && dbErr.message.includes('username')) {
          return error(res, 'This username is already taken.', 409, ErrorCodes.USERNAME_TAKEN);
        }
        logger.error('Failed to update profile', { error: dbErr.message, userId });
        return error(res, 'Failed to update profile', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Profile updated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
