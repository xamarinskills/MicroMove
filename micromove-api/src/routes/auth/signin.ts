import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { authLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { supabaseAnon, supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { logger } from '@/utils/logger';

const router = Router();

// ─── Validation Chain ─────────────────────────────────────────────────────────

/**
 * express-validator chain for POST /api/auth/signin.
 *
 * Password intentionally has NO complexity rules here — we are verifying a
 * credential, not setting one. Complexity requirements only make sense on
 * signup/reset. Adding them to signin would lock users out if the rules
 * ever change after their password was created.
 */
const signinValidators = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('password')
    .notEmpty().withMessage('Password is required.'),

  body('remember')
    .optional()
    .isBoolean().withMessage('remember must be a boolean.')
    .toBoolean(),
];

// ─── Internal Types ────────────────────────────────────────────────────────────

/** Columns fetched from public.profiles on signin. */
interface SigninProfile {
  id:           string;
  display_name: string | null;
  avatar_url:   string | null;
  role:         'user' | 'coach' | 'admin';
  plan:         'free' | 'basic' | 'basic_plus' | 'pro' | 'pro_plus' | 'team';
  is_active:    boolean;
}

// ─── Route Handler ────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/signin:
 *   post:
 *     summary: Sign in to MicroMove
 *     description: |
 *       Authenticates a user with email and password via Supabase Auth.
 *       Returns a JWT access token and refresh token on success.
 *
 *       **Email verification required.** If the user's email is not confirmed,
 *       the endpoint returns `403 EMAIL_NOT_VERIFIED`. The response body
 *       includes the `email` field so the frontend can offer a resend
 *       verification button without requiring the user to re-enter it.
 *
 *       **Rate limit:** 5 requests per 15 minutes per IP.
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
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "alex@company.com"
 *               password:
 *                 type: string
 *                 example: "Secure123"
 *               remember:
 *                 type: boolean
 *                 description: "Session duration hint for the client. Does not affect token TTL."
 *                 example: true
 *     responses:
 *       200:
 *         description: Signed in successfully.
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
 *                       description: "Unix timestamp (seconds) when the access token expires."
 *                       example: 1234567890
 *                     token_type:
 *                       type: string
 *                       example: "bearer"
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                           example: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
 *                         email:
 *                           type: string
 *                           example: "alex@company.com"
 *                         display_name:
 *                           type: string
 *                           example: "Alex Kim"
 *                         avatar_url:
 *                           type: string
 *                           nullable: true
 *                           example: null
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
 *                 message:
 *                   type: string
 *                   example: "Signed in successfully."
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: Invalid email or password.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "Invalid email or password."
 *               error:
 *                 code: "INVALID_CREDENTIALS"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 *       403:
 *         description: |
 *           Either the email address has not been verified yet, or the account
 *           has been suspended. Distinguish the two cases using `error.code`:
 *           - `EMAIL_NOT_VERIFIED` — response includes `data.email` for resend flow
 *           - `ACCOUNT_SUSPENDED` — contact support
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               email_not_verified:
 *                 summary: Email not confirmed yet
 *                 value:
 *                   success: false
 *                   data:
 *                     email: "alex@company.com"
 *                   message: "Please verify your email before signing in."
 *                   error:
 *                     code: "EMAIL_NOT_VERIFIED"
 *                   timestamp: "2025-01-01T00:00:00.000Z"
 *               account_suspended:
 *                 summary: Account deactivated
 *                 value:
 *                   success: false
 *                   data: null
 *                   message: "Your account has been suspended. Please contact support."
 *                   error:
 *                     code: "ACCOUNT_SUSPENDED"
 *                   timestamp: "2025-01-01T00:00:00.000Z"
 *       422:
 *         description: Validation failed.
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
 *               message: "Unable to sign in. Please try again later."
 *               error:
 *                 code: "INTERNAL_ERROR"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 */
async function signinHandler(req: Request, res: Response): Promise<void> {
  const { email, password }: { email: string; password: string } = req.body;

  // ── Step 1: Authenticate with Supabase ─────────────────────────────────────
  const { data: authData, error: authError } = await supabaseAnon.auth.signInWithPassword({
    email,
    password,
  });

  // ── Step 2: Handle auth failure — ALWAYS generic (OWASP A07) ───────────────
  // We never distinguish "email not found" from "wrong password" in the response.
  // Both map to the exact same message and code to prevent user enumeration.
  if (authError || !authData.session || !authData.user) {
    logger.warn('Failed signin attempt', {
      // Log only a hash-able indicator — never log the attempted password
      email,
      reason: authError?.message ?? 'no session returned',
    });
    error(
      res,
      'Invalid email or password.',
      401,
      ErrorCodes.INVALID_CREDENTIALS,
    );
    return;
  }

  const { user, session } = authData;

  // ── Step 3: Email verification gate ────────────────────────────────────────
  // Supabase GoTrue allows signInWithPassword to succeed even when email is
  // unconfirmed (behaviour depends on project settings). We enforce the check
  // here unconditionally so the API always requires verified email, regardless
  // of the Supabase dashboard configuration.
  if (!user.email_confirmed_at) {
    logger.info('Signin blocked — email not verified', { userId: user.id });
    // Intentionally include email so the frontend can pre-fill the resend form
    // without asking the user to type it again.
    res.status(403).json({
      success: false,
      data:    { email: user.email },
      message: 'Please verify your email before signing in.',
      error:   { code: ErrorCodes.EMAIL_NOT_VERIFIED },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // ── Step 4a & 4b: Update last_seen_at + fetch profile (parallel) ───────────
  // Both operations target the same row but touch different columns.
  // Firing them in parallel halves the latency vs. sequential awaits.
  const [updateResult, profileResult] = await Promise.all([
    supabaseAdmin
      .from('profiles')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', user.id),

    supabaseAdmin
      .from('profiles')
      .select('id, display_name, avatar_url, role, plan, is_active')
      .eq('id', user.id)
      .single<SigninProfile>(),
  ]);

  // Log update failures but don't block signin — last_seen_at is non-critical
  if (updateResult.error) {
    logger.warn('Failed to update last_seen_at', {
      userId: user.id,
      reason: updateResult.error.message,
    });
  }

  // Profile fetch failure IS blocking — we cannot build the response without it
  if (profileResult.error || !profileResult.data) {
    logger.error('Profile fetch failed after successful Supabase auth', {
      userId: user.id,
      reason: profileResult.error?.message ?? 'no profile row',
    });
    error(
      res,
      'Unable to sign in. Please try again later.',
      500,
      ErrorCodes.INTERNAL_ERROR,
    );
    return;
  }

  const profile = profileResult.data;

  // ── Step 4c: Active account gate ────────────────────────────────────────────
  // Check AFTER fetching the profile — avoids a separate pre-fetch query.
  if (!profile.is_active) {
    logger.warn('Signin blocked — account suspended', { userId: user.id });
    error(
      res,
      'Your account has been suspended. Please contact support.',
      403,
      ErrorCodes.ACCOUNT_SUSPENDED,
    );
    return;
  }

  // ── Step 5: Return session + enriched user object ───────────────────────────
  logger.info('User signed in', {
    userId: user.id,
    role:   profile.role,
    plan:   profile.plan,
  });

  success(
    res,
    {
      access_token:  session.access_token,
      refresh_token: session.refresh_token,
      expires_at:    session.expires_at ?? 0,
      token_type:    'bearer' as const,
      user: {
        id:             user.id,
        email:          user.email ?? email,
        display_name:   profile.display_name ?? '',
        avatar_url:     profile.avatar_url,
        role:           profile.role,
        plan:           profile.plan,
        email_verified: true,
      },
    },
    'Signed in successfully.',
    200,
  );
}

// ─── Route Definition ─────────────────────────────────────────────────────────

/**
 * POST /api/auth/signin
 *
 * Middleware execution order:
 *   1. authLimiter            — 5 req/15min/IP, blocks before any processing
 *   2. signinValidators       — sanitise + validate fields
 *   3. handleValidationErrors — short-circuits with 422 if any field fails
 *   4. signinHandler          — Supabase auth + profile fetch + response
 */
router.post(
  '/',
  authLimiter,
  signinValidators,
  handleValidationErrors,
  signinHandler,
);

export default router;
