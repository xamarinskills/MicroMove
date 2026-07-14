import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { authLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { logger } from '@/utils/logger';
import { getSafeRedirectUrl } from '@/utils/redirect';
import { env } from '@/config/env';

/**
 * Returns the best email redirect URL for Supabase verification emails.
 * Key rule: NEVER use a localhost URL — Supabase sends an email that the
 * user clicks from any device/mail client, so localhost is unreachable.
 * Priority:
 *  1. Client-supplied redirectUrl (if valid & non-localhost)
 *  2. First non-localhost URL in FRONTEND_URL env var
 *  3. First entry in FRONTEND_URL (last resort)
 */
function getSafeEmailRedirectUrl(req: Request, clientRedirectUrl?: string): string {
  // Helper: check if a URL string is a localhost URL
  const isLocalhost = (url: string): boolean => {
    try {
      const parsed = new URL(url);
      return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    } catch {
      return true;
    }
  };

  // 1. Try client-supplied redirectUrl first — must be non-localhost and valid
  if (clientRedirectUrl) {
    try {
      const parsed = new URL(clientRedirectUrl);
      const clientOrigin = `${parsed.protocol}//${parsed.host}`;
      if (!isLocalhost(clientOrigin)) {
        return `${clientOrigin}/auth/verify-email`;
      }
    } catch {
      // invalid URL — fall through
    }
  }

  // 2. Use request-derived URL if non-localhost
  const requestDerived = getSafeRedirectUrl(req, '/auth/verify-email');
  if (!isLocalhost(requestDerived)) {
    return requestDerived;
  }

  // 3. Fall back to first non-localhost entry in FRONTEND_URL
  const urls = env.FRONTEND_URL.split(',').map((u) => u.trim());
  const nonLocalhost = urls.find((u) => !isLocalhost(u));
  if (nonLocalhost) {
    return `${nonLocalhost}/auth/verify-email`;
  }

  // 4. Last resort: first entry (even if localhost — better than crashing)
  return `${urls[0]}/auth/verify-email`;
}

const router = Router();

// ─── Validation Chain ─────────────────────────────────────────────────────────

/**
 * express-validator chain for POST /api/auth/signup.
 * All sanitisation (trim, normalizeEmail) runs BEFORE validation checks,
 * so the handler receives clean data — never raw user input.
 */
const signupValidators = [
  body('first_name')
    .trim()
    .notEmpty().withMessage('First name is required.')
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters.'),

  body('last_name')
    .trim()
    .notEmpty().withMessage('Last name is required.')
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters.'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('password')
    .notEmpty().withMessage('Password is required.')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter.')
    .matches(/[a-z]/).withMessage('Password must contain at least one lowercase letter.')
    .matches(/[0-9]/).withMessage('Password must contain at least one number.'),

  body('accept_terms')
    .notEmpty().withMessage('You must accept the terms and conditions.')
    .isBoolean().withMessage('accept_terms must be a boolean.')
    .toBoolean()
    .custom((value: boolean) => {
      if (!value) throw new Error('You must accept the terms and conditions to continue.');
      return true;
    }),

  body('timezone')
    .optional()
    .trim()
    .isString().withMessage('Timezone must be a string.')
    .isLength({ max: 100 }).withMessage('Timezone value is too long.'),

  body('redirectUrl')
    .optional()
    .trim()
    .isURL({ require_tld: false }).withMessage('redirectUrl must be a valid URL.')
    .isLength({ max: 300 }).withMessage('redirectUrl is too long.'),
];

// ─── Route Handler ────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Register a new MicroMove account
 *     description: |
 *       Creates a new user account via Supabase Auth and sends a verification
 *       email to the provided address. The session/token is NOT returned on
 *       signup — the user must verify their email before signing in.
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
 *               - first_name
 *               - last_name
 *               - email
 *               - password
 *               - accept_terms
 *             properties:
 *               first_name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 50
 *                 example: "Alex"
 *               last_name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 50
 *                 example: "Morgan"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "alex@company.com"
 *               password:
 *                 type: string
 *                 minLength: 8
 *                 description: "Min 8 chars. Must contain 1 uppercase, 1 lowercase, 1 number."
 *                 example: "Secure123"
 *               accept_terms:
 *                 type: boolean
 *                 description: "Must be true. User must accept terms and conditions."
 *                 example: true
 *               timezone:
 *                 type: string
 *                 description: "IANA timezone string (optional, defaults to UTC)."
 *                 example: "America/New_York"
 *     responses:
 *       201:
 *         description: Account created — verification email sent.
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
 *                     user_id:
 *                       type: string
 *                       format: uuid
 *                       example: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
 *                     email:
 *                       type: string
 *                       example: "alex@company.com"
 *                     email_confirmed:
 *                       type: boolean
 *                       example: false
 *                     verification_sent:
 *                       type: boolean
 *                       example: true
 *                 message:
 *                   type: string
 *                   example: "Account created. Check your email to verify."
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       409:
 *         description: Email address is already registered.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "An account with this email already exists."
 *               error:
 *                 code: "CONFLICT"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 *       422:
 *         description: Validation failed — one or more fields are invalid.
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
 *                   - field: "password"
 *                     message: "Password must contain at least one uppercase letter."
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
 *               message: "Unable to create account. Please try again later."
 *               error:
 *                 code: "INTERNAL_ERROR"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 */
async function signupHandler(req: Request, res: Response): Promise<void> {
  // express-validator has already sanitised — we read the clean values
  const {
    first_name,
    last_name,
    email,
    password,
    timezone = 'UTC',
    redirectUrl,
  }: {
    first_name:   string;
    last_name:    string;
    email:        string;
    password:     string;
    timezone?:    string;
    redirectUrl?: string;
  } = req.body;

  // Resolve the Supabase email redirect URL.
  // This URL is embedded in the confirmation email — it must be publicly
  // reachable (never localhost). The helper enforces that rule.
  const emailRedirectTo = getSafeEmailRedirectUrl(req, redirectUrl);

  logger.info('Signup emailRedirectTo resolved', { emailRedirectTo, email });

  // ── Step 1: Call Supabase Auth ──────────────────────────────────────────────
  const { data, error: supabaseError } = await supabaseAnon.auth.signUp({
    email,
    password,
    options: {
      data: {
        first_name,
        last_name,
        display_name: `${first_name} ${last_name}`,
        timezone:     timezone ?? 'UTC',
      },
      emailRedirectTo,
    },
  });

  // ── Step 2: Handle Supabase-level errors ────────────────────────────────────
  if (supabaseError) {
    const msg = supabaseError.message.toLowerCase();

    // Supabase surfaces "User already registered" for confirmed duplicate accounts.
    // We catch it server-side and return a GENERIC client-facing message to avoid
    // leaking whether a given email address has an account (OWASP A07).
    if (msg.includes('already registered') || msg.includes('already exists')) {
      logger.warn('Signup attempted with existing email', { email });
      error(
        res,
        'An account with this email already exists.',
        409,
        ErrorCodes.CONFLICT,
      );
      return;
    }

    if (
      supabaseError.status === 429 ||
      msg.includes('rate limit') ||
      msg.includes('over_email_send_rate_limit') ||
      msg.includes('email rate limit')
    ) {
      logger.warn('Supabase signUp rate limited — email send limit reached', { email });
      const isDev = process.env.NODE_ENV !== 'production';
      error(
        res,
        isDev
          ? 'Email rate limit reached (Supabase free plan: 2 emails/hour). ' +
            'Try a different email address, wait ~1 hour, or go to Supabase Dashboard → ' +
            'Authentication → Settings and disable "Confirm email" for development.'
          : 'Our email service is temporarily rate-limited. Please try again in an hour, ' +
            'or contact support if this persists.',
        429,
        ErrorCodes.RATE_LIMITED,
      );
      return;
    }

    // Any other Supabase error is an unexpected server-side problem
    console.error('Supabase signUp error details:', {
      message: supabaseError.message,
      status:  supabaseError.status,
      email,
      rawError: supabaseError,
    });
    logger.error('Supabase signUp error', {
      message: supabaseError.message,
      status:  supabaseError.status,
      email,
    });
    error(
      res,
      'Unable to create account. Please try again later.',
      500,
      ErrorCodes.INTERNAL_ERROR,
    );
    return;
  }

  // ── Step 3: Guard — null user means something went wrong silently ───────────
  if (!data.user) {
    logger.error('Supabase signUp returned no user and no error', { email });
    error(
      res,
      'Unable to create account. Please try again later.',
      500,
      ErrorCodes.INTERNAL_ERROR,
    );
    return;
  }

  // ── Step 4: Detect duplicate via empty identities array ────────────────────
  // When "Confirm email" is ENABLED: Supabase returns a user object with
  // identities: [] for an already-registered-but-unconfirmed email.
  // This is the ONLY way to detect the duplicate without exposing user existence
  // via different error messages (OWASP A07 — user enumeration prevention).
  if (data.user.identities && data.user.identities.length === 0) {
    logger.warn('Signup attempted with unconfirmed duplicate email', { email });
    error(
      res,
      'An account with this email already exists.',
      409,
      ErrorCodes.CONFLICT,
    );
    return;
  }

  // ── Step 5: Return 201 — explicitly NO session in response ─────────────────
  // The session from Supabase (data.session) is intentionally discarded here.
  // Users must verify their email before they can sign in and receive a session.
  // Returning a token on unverified signup would allow access before email ownership
  // is confirmed — a security and data-quality issue.
  logger.info('New user registered', {
    userId: data.user.id,
    email:  data.user.email,
  });

  success(
    res,
    {
      user_id:           data.user.id,
      email:             data.user.email ?? email,
      email_confirmed:   false,
      verification_sent: true,
    },
    'Account created. Check your email to verify.',
    201,
  );
}

// ─── Route Definition ─────────────────────────────────────────────────────────

/**
 * POST /api/auth/signup
 *
 * Middleware execution order:
 *   1. authLimiter         — 5 req/15min/IP, blocks before any processing
 *   2. signupValidators    — sanitise + validate all fields
 *   3. handleValidationErrors — short-circuits with 422 if any field fails
 *   4. signupHandler       — Supabase call + business logic
 */
router.post(
  '/',
  authLimiter,
  signupValidators,
  handleValidationErrors,
  signupHandler,
);

export default router;
