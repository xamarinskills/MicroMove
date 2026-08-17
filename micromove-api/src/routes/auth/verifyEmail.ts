import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { verifyEmailLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { supabaseAnon, supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { logger } from '@/utils/logger';

const router = Router();

// ─── Validation Chain ─────────────────────────────────────────────────────────

/**
 * express-validator chain for POST /api/auth/verify-email.
 *
 * OTP format: exactly 6 decimal digits.
 * - isNumeric() rejects non-digit characters (letters, symbols, whitespace)
 * - isLength({ min: 6, max: 6 }) ensures exactly 6 digits — not 5, not 7
 * - We trim() the OTP in case the user copies a code with a trailing space
 */
const verifyEmailValidators = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('otp')
    .trim()
    .notEmpty().withMessage('Verification code is required.')
    .isNumeric().withMessage('Verification code must contain digits only.')
    .isLength({ min: 6, max: 6 }).withMessage('Verification code must be exactly 6 digits.'),
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Determines if this verification represents a new user's first login
 * by comparing how closely the email was confirmed to when the account
 * was created.
 *
 * Heuristic: if `email_confirmed_at` falls within 30 minutes of `created_at`,
 * the user signed up and verified in the same session → treat as new user.
 * This drives the frontend's redirect to onboarding vs. the main dashboard.
 *
 * 30-minute window is intentionally generous — some users open emails slowly.
 */
function detectIsNewUser(createdAt: string, confirmedAt: string): boolean {
  const ONBOARDING_WINDOW_MS = 30 * 60 * 1000; // 30 minutes
  const created   = new Date(createdAt).getTime();
  const confirmed = new Date(confirmedAt).getTime();
  return (confirmed - created) < ONBOARDING_WINDOW_MS;
}

/**
 * Normalises Supabase OTP error messages into machine-readable categories.
 *
 * Supabase doesn't use stable numeric error codes for OTP failures — it
 * surfaces them as human-readable strings that can change between SDK versions.
 * We match a set of known substrings defensively rather than exact equality
 * to guard against minor phrasing changes.
 */
function classifyOtpError(message: string): 'expired' | 'invalid' | 'unknown' {
  const msg = message.toLowerCase();
  if (msg.includes('expired') || msg.includes('token has expired')) {
    return 'expired';
  }
  if (
    msg.includes('invalid') ||
    msg.includes('incorrect') ||
    msg.includes('otp') ||
    msg.includes('not found')
  ) {
    return 'invalid';
  }
  return 'unknown';
}

// ─── Route Handler ────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/verify-email:
 *   post:
 *     summary: Verify email address with a 6-digit OTP
 *     description: |
 *       Confirms ownership of the email address using the 6-digit OTP sent by
 *       Supabase when the user signed up.
 *
 *       On success, the endpoint returns a complete Supabase session (access
 *       token + refresh token) so the user is automatically signed in without
 *       a separate login step. The `is_new_user` flag hints to the frontend
 *       whether to redirect to onboarding (true) or the main dashboard (false).
 *
 *       **OTP TTL:** Supabase OTPs expire after 10 minutes by default.
 *       Use `POST /api/auth/resend-verification` to request a new code.
 *
 *       **Rate limit:** 10 attempts per 15 minutes per IP to prevent
 *       brute-forcing the 6-digit code space (1,000,000 combinations).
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
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "alex@company.com"
 *               otp:
 *                 type: string
 *                 pattern: '^\d{6}$'
 *                 description: "6-digit numeric code from the Supabase verification email."
 *                 example: "483921"
 *     responses:
 *       200:
 *         description: Email verified — session issued, user is now signed in.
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
 *                     access_token:
 *                       type: string
 *                       example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                     refresh_token:
 *                       type: string
 *                       example: "v1.MZx..."
 *                     expires_at:
 *                       type: integer
 *                       example: 1234567890
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         email:
 *                           type: string
 *                           example: "alex@company.com"
 *                         display_name:
 *                           type: string
 *                           example: "Alex Kim"
 *                         role:
 *                           type: string
 *                           enum: [user, coach, admin]
 *                           example: "user"
 *                         plan:
 *                           type: string
 *                           enum: [free, basic, pro, team]
 *                           example: "free"
 *                         email_verified:
 *                           type: boolean
 *                           example: true
 *                     is_new_user:
 *                       type: boolean
 *                       description: >
 *                         true if the user verified within 30 minutes of signup.
 *                         Frontend should redirect to onboarding when true.
 *                       example: true
 *                 message:
 *                   type: string
 *                   example: "Email verified successfully! Welcome to MicroMove."
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Invalid OTP or expired code.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               token_expired:
 *                 summary: OTP has expired (10-min TTL)
 *                 value:
 *                   success: false
 *                   data: null
 *                   message: "Your verification code has expired. Please request a new one."
 *                   error:
 *                     code: "TOKEN_EXPIRED"
 *                   timestamp: "2025-01-01T00:00:00.000Z"
 *               invalid_otp:
 *                 summary: Wrong code entered
 *                 value:
 *                   success: false
 *                   data: null
 *                   message: "Incorrect code. Please check and try again."
 *                   error:
 *                     code: "INVALID_OTP"
 *                   timestamp: "2025-01-01T00:00:00.000Z"
 *               validation_error:
 *                 summary: OTP not 6 digits
 *                 value:
 *                   success: false
 *                   data: null
 *                   message: "Validation failed. Please check the highlighted fields."
 *                   error:
 *                     code: "VALIDATION_ERROR"
 *                     details:
 *                       - field: "otp"
 *                         message: "Verification code must be exactly 6 digits."
 *                   timestamp: "2025-01-01T00:00:00.000Z"
 *       429:
 *         description: Rate limit exceeded.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "Too many verification attempts. Please wait 15 minutes and try again."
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
 *               message: "Unable to verify email. Please try again later."
 *               error:
 *                 code: "INTERNAL_ERROR"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 */
async function verifyEmailHandler(req: Request, res: Response): Promise<void> {
  const { email, otp }: { email: string; otp: string } = req.body;

  // ── Step 1: Exchange OTP for a verified session via Supabase ─────────────────
  const { data, error: otpError } = await supabaseAnon.auth.verifyOtp({
    email,
    token: otp,
    type:  'email',
  });

  // ── Step 2: Classify and surface OTP errors ───────────────────────────────────
  if (otpError) {
    const category = classifyOtpError(otpError.message);

    if (category === 'expired') {
      logger.info('Email verification failed — OTP expired', { email });
      error(
        res,
        'Your verification code has expired. Please request a new one.',
        400,
        ErrorCodes.TOKEN_EXPIRED,
      );
      return;
    }

    if (category === 'invalid') {
      // Log at info, not warn — failed OTP attempts are routine user errors.
      // Elevate to warn only after a pattern of rapid failures (handled by rate limiter).
      logger.info('Email verification failed — invalid OTP', { email });
      error(
        res,
        'Incorrect code. Please check and try again.',
        400,
        ErrorCodes.INVALID_OTP,
      );
      return;
    }

    // 'unknown' — unexpected Supabase error
    logger.error('Unexpected Supabase verifyOtp error', {
      email,
      reason: otpError.message,
      status: otpError.status,
    });
    error(
      res,
      'Unable to verify email. Please try again later.',
      500,
      ErrorCodes.INTERNAL_ERROR,
    );
    return;
  }

  // ── Step 3: Sanity-check the returned session and user ────────────────────────
  //
  // verifyOtp should always return both user and session on success, but we
  // guard defensively. A null session here would be a Supabase internal error.
  if (!data.session || !data.user) {
    logger.error('verifyOtp succeeded but returned no session or user', { email });
    error(
      res,
      'Unable to verify email. Please try again later.',
      500,
      ErrorCodes.INTERNAL_ERROR,
    );
    return;
  }

  const { session, user } = data;

  // ── Step 4a: Confirm email is now marked as verified ──────────────────────────
  // This should always be true after a successful verifyOtp, but we check
  // defensively to catch edge cases in Supabase configuration.
  if (!user.email_confirmed_at) {
    logger.error('verifyOtp succeeded but email_confirmed_at is still null', {
      userId: user.id,
    });
    error(
      res,
      'Unable to verify email. Please try again later.',
      500,
      ErrorCodes.INTERNAL_ERROR,
    );
    return;
  }

  // ── Step 4b: Fetch profile for role, plan, display_name ──────────────────────
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('display_name, role, plan')
    .eq('id', user.id)
    .single<{ display_name: string | null; role: string; plan: string }>();

  if (profileError || !profile) {
    logger.error('Profile fetch failed after OTP verification', {
      userId: user.id,
      reason: profileError?.message ?? 'no profile row',
    });
    error(
      res,
      'Unable to verify email. Please try again later.',
      500,
      ErrorCodes.INTERNAL_ERROR,
    );
    return;
  }

  // ── Step 5: Determine new-user status ────────────────────────────────────────
  const isNewUser = detectIsNewUser(user.created_at, user.email_confirmed_at);

  logger.info('Email verified successfully', {
    userId:    user.id,
    email:     user.email,
    isNewUser,
  });

  // ── Step 6: Return session — user is now signed in ───────────────────────────
  success(
    res,
    {
      access_token:  session.access_token,
      refresh_token: session.refresh_token,
      expires_at:    session.expires_at ?? 0,
      user: {
        id:             user.id,
        email:          user.email ?? email,
        display_name:   profile.display_name ?? '',
        role:           profile.role as 'user' | 'coach' | 'admin',
        plan:           profile.plan as 'free' | 'basic' | 'basic_plus' | 'pro' | 'pro_plus' | 'team',
        email_verified: true,
      },
      is_new_user: isNewUser,
    },
    'Email verified successfully! Welcome to MicroMove.',
    200,
  );
}

// ─── Route Definition ─────────────────────────────────────────────────────────

/**
 * POST /api/auth/verify-email
 *
 * Middleware execution order:
 *   1. verifyEmailLimiter     — 10 req/15min/IP, prevents OTP brute-force
 *   2. verifyEmailValidators  — email format + 6-digit OTP format
 *   3. handleValidationErrors — 422 short-circuit on bad format
 *   4. verifyEmailHandler     — verifyOtp + profile fetch + session response
 *
 * Rate limiter note: 10 attempts / 15 min is the practical maximum for a
 * legitimate user mistyping a code. With 10^6 possible OTPs and a 10-minute
 * TTL, an attacker gets at most ~10 guesses before lockout — essentially zero
 * probability of success (0.001%).
 */
router.post(
  '/',
  verifyEmailLimiter,
  verifyEmailValidators,
  handleValidationErrors,
  verifyEmailHandler,
);

export default router;
