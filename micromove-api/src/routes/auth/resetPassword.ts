import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { createClient } from '@supabase/supabase-js';
import { authLimiter } from '@/middleware/rateLimiter';
import { requireAuth } from '@/middleware/auth';
import { handleValidationErrors } from '@/middleware/validate';

import { env } from '@/config/env';
import { success, error, ErrorCodes } from '@/utils/response';
import { logger } from '@/utils/logger';

const router = Router();

// ─── Password Complexity Rules ─────────────────────────────────────────────────

/**
 * Shared password complexity test — used by both the new_password validator
 * and the error message below. Centralised so the rule is defined exactly once.
 */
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

// ─── Validation Chain ─────────────────────────────────────────────────────────

/**
 * express-validator chain for PATCH /api/auth/reset-password.
 *
 * Cross-field validation strategy:
 * confirm_password uses the `{ req }` context from the custom validator callback
 * to read req.body.new_password, giving it access to the sibling field for
 * equality checking without a separate sanitisation step.
 */
const resetPasswordValidators = [
  body('new_password')
    .notEmpty().withMessage('New password is required.')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
    .custom((value: string) => {
      if (!hasRequiredComplexity(value)) {
        throw new Error(
          'Password must contain at least one uppercase letter, one lowercase letter, and one number.',
        );
      }
      return true;
    }),

  body('confirm_password')
    .notEmpty().withMessage('Password confirmation is required.')
    // Cross-field equality check — req.body is available via { req } context
    .custom((value: string, { req }) => {
      if (value !== (req.body as { new_password?: string }).new_password) {
        throw new Error('Passwords do not match.');
      }
      return true;
    }),
];

// ─── Route Handler ────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/reset-password:
 *   patch:
 *     summary: Set a new password using a recovery token
 *     description: |
 *       Completes the password reset flow initiated by POST /api/auth/forgot-password.
 *
 *       **Recovery flow:**
 *       1. User clicks the magic link in the reset email.
 *       2. The React frontend receives the `#access_token=xxx&type=recovery` hash
 *          and exchanges it for a session via `supabase.auth.exchangeCodeForSession()`.
 *       3. The frontend calls this endpoint with the session token in
 *          `Authorization: Bearer <access_token>` and the new password in the body.
 *
 *       **Security on success:**
 *       All other active sessions for this user are invalidated after the password
 *       is changed — this evicts any attacker who may have obtained access.
 *
 *       **Rate limit:** 5 requests per 15 minutes per IP (auth limiter).
 *     tags:
 *       - Authentication
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - new_password
 *               - confirm_password
 *             properties:
 *               new_password:
 *                 type: string
 *                 minLength: 8
 *                 description: "Min 8 chars. Must contain 1 uppercase, 1 lowercase, 1 number."
 *                 example: "NewSecure456"
 *               confirm_password:
 *                 type: string
 *                 description: "Must exactly match new_password."
 *                 example: "NewSecure456"
 *     responses:
 *       200:
 *         description: Password updated — all other sessions invalidated.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     password_updated:
 *                       type: boolean
 *                       example: true
 *                     other_sessions_invalidated:
 *                       type: boolean
 *                       example: true
 *                 message:
 *                   type: string
 *                   example: "Password updated successfully. All other sessions have been signed out."
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Same password submitted, or validation failed.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               same_password:
 *                 summary: New password is identical to current password
 *                 value:
 *                   success: false
 *                   data: null
 *                   message: "Your new password cannot be the same as your current password."
 *                   error:
 *                     code: "SAME_PASSWORD"
 *                   timestamp: "2025-01-01T00:00:00.000Z"
 *               validation_error:
 *                 summary: Password complexity not met
 *                 value:
 *                   success: false
 *                   data: null
 *                   message: "Validation failed. Please check the highlighted fields."
 *                   error:
 *                     code: "VALIDATION_ERROR"
 *                     details:
 *                       - field: "confirm_password"
 *                         message: "Passwords do not match."
 *                   timestamp: "2025-01-01T00:00:00.000Z"
 *       401:
 *         description: Missing, expired, or invalid recovery token.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "Authentication required. Please sign in."
 *               error:
 *                 code: "UNAUTHENTICATED"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 *       422:
 *         description: Validation error on request fields.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Rate limit exceeded.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "Too many login attempts from this IP. Please wait 15 minutes and try again."
 *               error:
 *                 code: "RATE_LIMITED"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 *       500:
 *         description: Unexpected server error.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "Unable to update password. Please try again later."
 *               error:
 *                 code: "INTERNAL_ERROR"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 */
async function resetPasswordHandler(req: Request, res: Response): Promise<void> {
  // requireAuth has verified the recovery token and attached user + token.
  // Non-null assertions are safe — requireAuth would have blocked otherwise.
  const token  = req.token!;
  const userId = req.user!.id;
  const { new_password }: { new_password: string } = req.body;

  // ── Step 1: Create user-scoped client for the password update ───────────────
  //
  // Same reasoning as signout.ts — the singleton supabaseAnon has no stored
  // session (persistSession: false), so updateUser() would fail silently.
  // We must pass the user's recovery token as a Bearer header so GoTrue
  // knows which account to update.
  const userClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken:   false,
      persistSession:     false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });

  // ── Step 2: Update the password via GoTrue ───────────────────────────────────
  const { error: updateError } = await userClient.auth.updateUser({
    password: new_password,
  });

  if (updateError) {
    const msg = updateError.message.toLowerCase();

    // Supabase surfaces "New password should be different from the old password"
    // (or similar) when the submitted password matches the stored hash.
    if (
      msg.includes('same password') ||
      msg.includes('different from') ||
      msg.includes('should be different')
    ) {
      logger.info('Password reset rejected — same as current', { userId });
      error(
        res,
        'Your new password cannot be the same as your current password.',
        400,
        ErrorCodes.SAME_PASSWORD,
      );
      return;
    }

    // Any other update error is unexpected
    logger.error('Failed to update password via Supabase', {
      userId,
      reason: updateError.message,
      status: updateError.status,
    });
    error(
      res,
      'Unable to update password. Please try again later.',
      500,
      ErrorCodes.INTERNAL_ERROR,
    );
    return;
  }

  // ── Step 3: Invalidate all other sessions (security sweep) ──────────────────
  //
  // After a password change, any other active sessions could belong to:
  //   - The attacker who triggered the reset (account takeover scenario)
  //   - Stale sessions on old devices the user no longer uses
  //
  // We use userClient.auth.signOut({ scope: 'others' }) which instructs
  // GoTrue to revoke all refresh tokens for this user EXCEPT the current one.
  //
  // We treat failure as non-fatal but log it as a WARNING — it's more important
  // than last_seen_at (security concern) but shouldn't block the password update
  // response the user is waiting for.
  let otherSessionsInvalidated = true;

  const { error: signOutError } = await userClient.auth.signOut({ scope: 'others' });

  if (signOutError) {
    otherSessionsInvalidated = false;
    logger.warn('Failed to invalidate other sessions after password reset', {
      userId,
      reason: signOutError.message,
    });
  } else {
    logger.info('Password reset complete — other sessions invalidated', { userId });
  }

  // ── Step 4: Return 200 ───────────────────────────────────────────────────────
  success(
    res,
    {
      password_updated:          true,
      other_sessions_invalidated: otherSessionsInvalidated,
    },
    'Password updated successfully. All other sessions have been signed out.',
    200,
  );
}

// ─── Route Definition ─────────────────────────────────────────────────────────

/**
 * PATCH /api/auth/reset-password
 *
 * Middleware execution order:
 *   1. authLimiter             — 5 req/15min/IP, prevents brute-forcing recovery tokens
 *   2. requireAuth             — validates Bearer recovery token, attaches req.user + req.token
 *   3. resetPasswordValidators — complexity + cross-field equality check
 *   4. handleValidationErrors  — 422 short-circuit
 *   5. resetPasswordHandler    — updateUser + session sweep + response
 *
 * Note: authLimiter is placed BEFORE requireAuth intentionally.
 * Rate limiting before auth ensures we don't do expensive token verification
 * work for IPs that have already exceeded the limit.
 */
router.patch(
  '/',
  authLimiter,
  requireAuth,
  resetPasswordValidators,
  handleValidationErrors,
  resetPasswordHandler,
);

export default router;
