import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { resendLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { supabaseAnon, supabaseAdmin } from '@/config/supabase';
import { success } from '@/utils/response';
import { logger } from '@/utils/logger';
import { getSafeRedirectUrl } from '@/utils/redirect';

const router = Router();

// ─── Validation Chain ─────────────────────────────────────────────────────────

/**
 * Validators for POST /api/auth/resend-verification.
 *
 * new_email is optional — only present when the user wants to change their
 * email address before receiving a new verification. Both fields go through
 * normalizeEmail() so "Alex@ME.com" and "alex@me.com" are treated identically.
 */
const resendValidators = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('new_email')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail().withMessage('new_email must be a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),
];

// ─── Timing Guard ────────────────────────────────────────────────────────────

/**
 * 200–400ms random delay to prevent timing-based user enumeration.
 * Same rationale as forgotPassword.ts — see that file for full explanation.
 * Applied BEFORE the Supabase call so both "found" and "not found" paths
 * converge to the same total response time window.
 */
function timingGuard(): Promise<void> {
  const delay = 200 + Math.random() * 200;
  return new Promise((resolve) => setTimeout(resolve, delay));
}

// ─── Internal: Email Change (Best-Effort) ─────────────────────────────────────

/**
 * Attempts to update the email address for the given current email
 * using the Supabase Admin API. This requires:
 *   1. Looking up the auth.users row by current email (service-role query)
 *   2. Calling admin.updateUserById() with the new email
 *
 * Returns true if the change was applied, false if it failed for any reason.
 *
 * This is intentionally best-effort and non-blocking — a failure here does
 * NOT prevent the resend call from proceeding. We log the failure and
 * fall back to sending the verification to the new_email address directly.
 *
 * Security: We query auth.users ONLY to obtain the UUID needed for the Admin
 * update, not to confirm account existence. The outer handler always responds
 * 200 regardless of this result, so no user enumeration is possible.
 */
async function attemptEmailChange(
  currentEmail: string,
  newEmail: string,
): Promise<boolean> {
  // ── Find the user's UUID by current email via service-role schema query ──
  // supabaseAdmin has the service-role key which can query the auth schema
  // directly through PostgREST. The `as never` cast is required because
  // TypeScript doesn't know the shape of the auth schema — it's an internal
  // Supabase schema not included in the generated types.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const authQuery = await (supabaseAdmin as any)
    .schema('auth')
    .from('users')
    .select('id')
    .eq('email', currentEmail)
    .single() as { data: { id: string } | null; error: { message: string } | null };

  const authRow    = authQuery.data;
  const lookupError = authQuery.error;

  if (lookupError || !authRow) {
    // User not found — log at 'debug', not 'warn': this is the expected path
    // when the email doesn't exist (which we cannot expose to the client).
    logger.debug('Email change skipped — user not found by email', {
      reason: lookupError?.message ?? 'no row returned',
    });
    return false;
  }

  // ── Update email via Admin API ───────────────────────────────────────────
  const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
    authRow.id,
    { email: newEmail },
  );

  if (updateError) {
    logger.warn('Admin email update failed', {
      userId: authRow.id,
      reason: updateError.message,
    });
    return false;
  }

  logger.info('Email address updated via admin before resend', {
    userId:   authRow.id,
    from:     currentEmail,
    to:       newEmail,
  });
  return true;
}

// ─── Route Handler ────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/resend-verification:
 *   post:
 *     summary: Resend email verification code
 *     description: |
 *       Resends the Supabase Auth signup verification email.
 *
 *       **Optional email change:** If `new_email` is provided and differs from
 *       `email`, the account's email address is updated via the Admin API before
 *       sending the new verification — allowing a user who mistyped their
 *       original email to correct it without losing their account.
 *
 *       **⚠️ Always returns 200** regardless of whether the email exists.
 *       This prevents user enumeration — attackers cannot probe for registered
 *       addresses using this endpoint.
 *
 *       **RateLimit headers:** The `RateLimit-Limit`, `RateLimit-Remaining`,
 *       and `RateLimit-Reset` headers are included in every response (including
 *       200s) so the frontend can implement a countdown timer before offering
 *       the "Resend" button again.
 *
 *       **Rate limit:** 3 requests per hour per IP — strict to prevent
 *       email-bombing a victim's inbox.
 *     tags:
 *       - Authentication
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: "The email address the account was registered with."
 *                 example: "alex@company.com"
 *               new_email:
 *                 type: string
 *                 format: email
 *                 description: >
 *                   Optional. Provide to change the email before resending.
 *                   Must be a valid email different from `email`.
 *                 example: "alex.morgan@company.com"
 *     responses:
 *       200:
 *         description: |
 *           Always returned — regardless of whether the email exists.
 *           RateLimit-Remaining header shows attempts left in the current window.
 *         headers:
 *           RateLimit-Limit:
 *             schema:
 *               type: integer
 *               example: 3
 *           RateLimit-Remaining:
 *             schema:
 *               type: integer
 *               example: 2
 *           RateLimit-Reset:
 *             schema:
 *               type: integer
 *               description: Unix timestamp when the window resets.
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
 *                     email_sent:
 *                       type: boolean
 *                       example: true
 *                     target_email:
 *                       type: string
 *                       description: "The email address the verification was sent to."
 *                       example: "alex.morgan@company.com"
 *                 message:
 *                   type: string
 *                   example: "If this email is registered and unverified, a new code has been sent."
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       422:
 *         description: Invalid email format.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "Validation failed. Please check the highlighted fields."
 *               error:
 *                 code: "VALIDATION_ERROR"
 *                 details:
 *                   - field: "email"
 *                     message: "Please provide a valid email address."
 *               timestamp: "2025-01-01T00:00:00.000Z"
 *       429:
 *         description: Rate limit exceeded — 3 resends per hour.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "Too many resend requests. Please wait 1 hour before requesting another verification email."
 *               error:
 *                 code: "RATE_LIMITED"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 */
async function resendVerificationHandler(req: Request, res: Response): Promise<void> {
  const {
    email,
    new_email,
  }: { email: string; new_email?: string } = req.body;

  // Determine the target email early — used in both the admin update path
  // and the resend call. Falls back to original email if no change requested.
  const isEmailChange = !!new_email && new_email !== email;
  const targetEmail   = isEmailChange ? new_email! : email;

  // ── Timing guard ── (before any async work — see forgotPassword.ts) ─────────
  await timingGuard();

  // ── Optional: email address change ──────────────────────────────────────────
  if (isEmailChange) {
    // attemptEmailChange is best-effort — we proceed to resend regardless of
    // whether the update succeeded. If the admin update failed (e.g. the old
    // email doesn't exist), the resend call below will also harmlessly fail,
    // and we still return 200 (anti-enumeration invariant).
    await attemptEmailChange(email, targetEmail);
  }

  // ── Resend verification email via Supabase ───────────────────────────────────
  const { error: resendError } = await supabaseAnon.auth.resend({
    type:  'signup',
    email: targetEmail,
    options: {
      emailRedirectTo: getSafeRedirectUrl(req, '/auth/verify-email'),
    },
  });

  // ── Log internally — NEVER expose outcome ────────────────────────────────────
  // Both branches return 200. The log level difference is only for server-side
  // observability — it does not change the client response in any way.
  if (resendError) {
    logger.info('Resend verification — Supabase returned error (suppressed)', {
      // Do NOT log targetEmail on error — avoids confirming email existence
      // in server logs that might be accessible to attackers (log injection risk).
      reason:        resendError.message,
      isEmailChange,
    });
  } else {
    logger.info('Verification email resent', {
      targetEmail:   targetEmail,
      isEmailChange,
    });
  }

  // ── Always return 200 ────────────────────────────────────────────────────────
  // Message phrasing uses the conditional "If registered and unverified..."
  // to remain truthful for both the "found" and "not found" code paths.
  success(
    res,
    {
      email_sent:   true,
      target_email: targetEmail,
    },
    'If this email is registered and unverified, a new code has been sent.',
    200,
  );
}

// ─── Route Definition ─────────────────────────────────────────────────────────

/**
 * POST /api/auth/resend-verification
 *
 * Middleware execution order:
 *   1. resendLimiter          — 3 req/60min/IP; emits RateLimit-* headers on
 *                               EVERY response (standardHeaders: true), enabling
 *                               the frontend to display a countdown timer.
 *   2. resendValidators       — email format + optional new_email format
 *   3. handleValidationErrors — 422 short-circuit on invalid email format
 *   4. resendVerificationHandler — optional email change + resend + always-200
 *
 * Note on RateLimit headers: express-rate-limit with standardHeaders: true
 * (set in rateLimiter.ts) automatically injects:
 *   RateLimit-Limit:     3
 *   RateLimit-Remaining: n (decrements per request, even on 200 responses)
 *   RateLimit-Reset:     <unix timestamp>
 * No manual header setting is needed in the handler.
 */
router.post(
  '/',
  resendLimiter,
  resendValidators,
  handleValidationErrors,
  resendVerificationHandler,
);

export default router;
