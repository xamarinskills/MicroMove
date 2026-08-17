import rateLimit, { RateLimitRequestHandler, Options } from 'express-rate-limit';
import { error, ErrorCodes } from '@/utils/response';

// ─── Factory ──────────────────────────────────────────────────────────────────

/**
 * Creates a configured rate limiter with consistent defaults and a
 * standardised JSON error envelope on 429.
 *
 * All limiters:
 *   - Use standardHeaders (RFC 6585 RateLimit-* headers) — legacyHeaders off
 *   - Return our response.error() envelope (not Express's default plaintext)
 *   - Are disabled entirely in the test environment (skip callback)
 *   - Key on IP address; falls back to 'unknown' for proxied requests
 *
 * IMPORTANT: If Express is behind a proxy (nginx, Railway, Fly.io), set
 * `app.set('trust proxy', 1)` in app.ts so req.ip resolves to the real IP
 * and not the proxy's address — otherwise all clients share one bucket.
 */
function createLimiter(
  opts: Pick<Options, 'windowMs' | 'max' | 'skipSuccessfulRequests'> & {
    message: string;
  },
): RateLimitRequestHandler {
  return rateLimit({
    windowMs:               opts.windowMs,
    max:                    opts.max,
    standardHeaders:        true,
    legacyHeaders:          false,
    skipSuccessfulRequests: opts.skipSuccessfulRequests ?? false,
    message:                undefined,
    handler: (_req, res) => {
      error(res, opts.message, 429, ErrorCodes.RATE_LIMITED);
    },
    keyGenerator: (req) => req.ip ?? 'unknown',
    // Skip rate-limiting in test environment (checked per-request so tests
    // can toggle NODE_ENV at runtime to test the limiter itself).
    skip: () => ['development', 'test'].includes(process.env.NODE_ENV ?? ''),
  });
}

// ─── Auth Limiter ─────────────────────────────────────────────────────────────

/**
 * Login & signup limiter — 5 requests / 15 min / IP.
 *
 * Threat: brute-force and credential stuffing attacks.
 * skipSuccessfulRequests: false — every attempt counts, including valid ones,
 * because an attacker cycles through credentials and some will succeed.
 *
 * Apply to: POST /api/auth/signin, POST /api/auth/signup
 */
export const authLimiter: RateLimitRequestHandler = createLimiter({
  windowMs:               15 * 60 * 1000,
  max:                    10, // 10 attempts / 15 min — prevents password spraying
  skipSuccessfulRequests: false,
  message:
    'Too many login attempts from this IP. Please wait 15 minutes and try again.',
});

// ─── Forgot Password Limiter ──────────────────────────────────────────────────

/**
 * Password reset request limiter — 3 requests / 60 min / IP.
 *
 * Threat: reset-email flooding / email bombing a victim's address.
 * skipSuccessfulRequests: false — even "successful" (email-not-found) responses
 * should count against the limit to prevent enumeration via timing.
 *
 * Apply to: POST /api/auth/forgot-password
 */
export const forgotPasswordLimiter: RateLimitRequestHandler = createLimiter({
  windowMs:               60 * 60 * 1000,
  max:                    3,
  skipSuccessfulRequests: false,
  message:
    'Too many password reset requests. Please wait 1 hour before requesting again.',
});

// ─── Verify Email (OTP) Limiter ───────────────────────────────────────────────

/**
 * OTP / email verification limiter — 10 requests / 15 min / IP.
 *
 * Threat: OTP brute-force. 10 attempts is generous for legitimate users
 * who copy the link, but effectively stops automated guessing of 6-digit codes.
 * skipSuccessfulRequests: false — count successful verifications to prevent
 * one IP from verifying many accounts in a short window.
 *
 * Apply to: GET /api/auth/verify-email, POST /api/auth/verify-otp
 */
export const verifyEmailLimiter: RateLimitRequestHandler = createLimiter({
  windowMs:               15 * 60 * 1000,
  max:                    10,
  skipSuccessfulRequests: false,
  message:
    'Too many verification attempts. Please wait 15 minutes and try again.',
});

// ─── Resend Verification Limiter ──────────────────────────────────────────────

/**
 * Resend confirmation email limiter — 3 requests / 60 min / IP.
 *
 * Threat: email bombing — an attacker triggers repeated Supabase emails to
 * a victim's inbox. 3/hour is enough for any legitimate resend scenario.
 *
 * Apply to: POST /api/auth/resend-verification
 */
export const resendLimiter: RateLimitRequestHandler = createLimiter({
  windowMs:               60 * 60 * 1000,
  max:                    3,
  skipSuccessfulRequests: false,
  message:
    'Too many resend requests. Please wait 1 hour before requesting another verification email.',
});

// ─── General Limiter ──────────────────────────────────────────────────────────

/**
 * Baseline API limiter — 100 requests / 15 min / IP.
 *
 * Applied globally in app.ts as a backstop before route-specific limiters.
 * Prevents resource exhaustion from high-volume scrapers or misconfigured clients.
 * skipSuccessfulRequests: true — only counts failed/error responses against the
 * general quota so legitimate active users aren't penalised.
 *
 * Apply to: all routes (via app.ts middleware chain)
 */
export const generalLimiter: RateLimitRequestHandler = createLimiter({
  windowMs:               15 * 60 * 1000,
  max:                    100,
  skipSuccessfulRequests: true,
  message:
    'Too many requests from this IP. Please slow down and try again shortly.',
});

// ─── Write Limiter ────────────────────────────────────────────────────────────

/**
 * Moderate limiter for standard write actions (favouriting, modifying settings).
 * 30 requests / 15 min / IP.
 * Prevents database spam or looping write scripts.
 */
export const writeLimiter: RateLimitRequestHandler = createLimiter({
  windowMs:               15 * 60 * 1000,
  max:                    30,
  skipSuccessfulRequests: false,
  message: 'Too many write actions. Please slow down and try again shortly.',
});

// ─── Strict Limiter ───────────────────────────────────────────────────────────

/**
 * Strict limiter for expensive export / report generation endpoints.
 * 5 requests / 60 min / IP.
 * Prevents abuse of server-side data aggregation pipelines.
 */
export const strictLimiter: RateLimitRequestHandler = createLimiter({
  windowMs:               60 * 60 * 1000, // 60 minutes
  max:                    5,
  skipSuccessfulRequests: false,
  message: 'Export limit reached. You may generate up to 5 reports per hour.',
});

