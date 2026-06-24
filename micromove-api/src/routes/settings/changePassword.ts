import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { createClient } from '@supabase/supabase-js';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { env } from '@/config/env';

const router = Router();

const PASSWORD_RULES = {
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  number:    /[0-9]/,
} as const;

function hasRequiredComplexity(password: string): boolean {
  return (
    PASSWORD_RULES.uppercase.test(password) &&
    PASSWORD_RULES.lowercase.test(password) &&
    PASSWORD_RULES.number.test(password)
  );
}

/**
 * @swagger
 * /api/settings/security/password:
 *   patch:
 *     summary: Change user password while logged in
 *     description: Verifies current password and updates to a new password, revoking other sessions.
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - current_password
 *               - new_password
 *               - confirm_password
 *             properties:
 *               current_password:
 *                 type: string
 *               new_password:
 *                 type: string
 *                 minLength: 8
 *               confirm_password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Password updated successfully.
 *       400:
 *         description: Validation error or incorrect password.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('current_password')
      .notEmpty().withMessage('Current password is required.'),
    body('new_password')
      .notEmpty().withMessage('New password is required.')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
      .custom((value: string) => {
        if (!hasRequiredComplexity(value)) {
          throw new Error('Password must contain at least one uppercase letter, one lowercase letter, and one number.');
        }
        return true;
      }),
    body('confirm_password')
      .notEmpty().withMessage('Password confirmation is required.')
      .custom((value: string, { req }) => {
        if (value !== (req.body as any).new_password) {
          throw new Error('Passwords do not match.');
        }
        return true;
      }),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = req.user!.email;
      const { current_password, new_password } = req.body;

      // ── Step 1: Re-authenticate user to verify current password ──
      const authClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });

      const { error: signInError } = await authClient.auth.signInWithPassword({
        email,
        password: current_password,
      });

      if (signInError) {
        logger.warn('Change password rejected — incorrect current password', { email });
        return error(res, 'Incorrect current password.', 400, ErrorCodes.BAD_REQUEST);
      }

      if (current_password === new_password) {
        return error(res, 'New password cannot be the same as your current password.', 400, ErrorCodes.SAME_PASSWORD);
      }

      // ── Step 2: Update the password using user token context ──
      const userClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        global: {
          headers: {
            Authorization: `Bearer ${req.token}`,
          },
        },
      });

      const { error: updateError } = await userClient.auth.updateUser({
        password: new_password,
      });

      if (updateError) {
        logger.error('Failed to change password via GoTrue', { email, error: updateError.message });
        return error(res, 'Unable to change password. Please try again later.', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // ── Step 3: Evict all other active sessions (sign out elsewhere) ──
      let otherSessionsInvalidated = true;
      const { error: signOutError } = await userClient.auth.signOut({ scope: 'others' });
      if (signOutError) {
        otherSessionsInvalidated = false;
        logger.warn('Failed to invalidate other sessions after password update', { email, error: signOutError.message });
      }

      return success(
        res,
        { other_sessions_invalidated: otherSessionsInvalidated },
        'Password updated successfully. All other sessions have been signed out.'
      );
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
