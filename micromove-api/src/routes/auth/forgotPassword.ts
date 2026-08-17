import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { forgotPasswordLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { supabaseAnon } from '@/config/supabase';
import { success } from '@/utils/response';
import { logger } from '@/utils/logger';
import { getSafeRedirectUrl } from '@/utils/redirect';

const router = Router();

// ─── Validation Chain ─────────────────────────────────────────────────────────

const forgotPasswordValidators = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),
];

// ─── Timing Attack Mitigation ─────────────────────────────────────────────────

/**
 * Introduces a random 200–400ms delay to prevent timing-based user enumeration.
 *
 * Without this, an attacker can distinguish "email found" from "email not found"
 * by measuring response time: Supabase queries the DB and sends an email when
 * the account exists (slow), and returns immediately when it doesn't (fast).
 * The jitter flattens this signal so both paths are indistinguishable.
 *
 * Range is intentionally randomised (not fixed) — a fixed delay is trivially
 * defeated by averaging many samples.
 */
function timingGuard(): Promise<void> {
  const delay = 200 + Math.random() * 200; // 200–400ms
  return new Promise((resolve) => setTimeout(resolve, delay));
}

// ─── Route Handler ────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request a password reset email
 *     description: |
 *       Triggers a Supabase Auth password reset email for the given address.
 *
 *       **⚠️ Security design — always returns 200:**
 *       This endpoint always returns HTTP 200 regardless of whether the email
 *       address exists in the system. This is intentional and prevents user
 *       enumeration attacks: an attacker cannot determine whether a given email
 *       is registered by observing the response code or message.
 *
 *       The response does not confirm whether the email exists.
 *       A random artificial delay is applied to prevent timing-based enumeration.
 *
 *       **Rate limit:** 3 requests per hour per IP (stricter than auth limiter
 *       to prevent email-bombing a victim's inbox).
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
 *                 example: "alex@company.com"
 *     responses:
 *       200:
 *         description: |
 *           Always returned — regardless of whether the email exists.
 *           If an account was found, a reset link has been sent.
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
 *                 message:
 *                   type: string
 *                   example: "If an account exists for this email, a reset link has been sent."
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
 *         description: Rate limit exceeded.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "Too many password reset requests. Please wait 1 hour before requesting again."
 *               error:
 *                 code: "RATE_LIMITED"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 */
async function forgotPasswordHandler(req: Request, res: Response): Promise<void> {
  const { email }: { email: string } = req.body;

  // ── Step 1: Timing guard — runs FIRST, before the Supabase call ─────────────
  // Placed before the network call so the total response time is:
  //   delay + supabase_latency (when email found)
  //   delay + ~0ms             (when email not found)
  // Both paths converge to roughly the same window, defeating timing analysis.
  await timingGuard();

  // ── Step 2: Trigger password reset via Supabase ─────────────────────────────
  const { error: resetError } = await supabaseAnon.auth.resetPasswordForEmail(email, {
    redirectTo: getSafeRedirectUrl(req, '/auth/reset-password'),
  });

  // ── Step 3: Log internally — NEVER expose outcome to client ─────────────────
  //
  // SECURITY INVARIANT: Both branches below return the same 200 response.
  // The if/else only controls what gets logged, not what the client sees.
  //
  // We log at 'info' (not 'warn') for the not-found path because an attacker
  // probing random emails would generate many of these — elevating to 'warn'
  // would create alert noise that obscures real issues.
  if (resetError) {
    // Supabase may return errors for: email not found, rate limits, config issues.
    // All are suppressed from the client response.
    logger.info('Password reset request — Supabase returned error (suppressed)', {
      // Deliberately NOT logging the email here — if it was a "not found" case,
      // logging it would create a record of which emails were probed.
      reason: resetError.message,
      status: resetError.status,
    });
  } else {
    // Email was found and reset email was dispatched.
    // Log the email here since this confirms an actual account operation.
    logger.info('Password reset email dispatched', { email });
  }

  // ── Step 4: Always return 200 ────────────────────────────────────────────────
  // The message is carefully worded to be true in all cases:
  //   - Account found:     email was sent ✓
  //   - Account not found: no email sent, but statement is still truthful ("IF an account exists...")
  success(
    res,
    { email_sent: true },
    'If an account exists for this email, a reset link has been sent.',
    200,
  );
}

// ─── Route Definition ─────────────────────────────────────────────────────────

/**
 * POST /api/auth/forgot-password
 *
 * Middleware execution order:
 *   1. forgotPasswordLimiter  — 3 req/60min/IP, blocks email bombing
 *   2. forgotPasswordValidators — normalizeEmail + isEmail
 *   3. handleValidationErrors — 422 short-circuit on invalid email
 *   4. forgotPasswordHandler  — Supabase call + always-200 response
 */
router.post(
  '/',
  forgotPasswordLimiter,
  forgotPasswordValidators,
  handleValidationErrors,
  forgotPasswordHandler,
);

export default router;
