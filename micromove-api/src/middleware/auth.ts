import { Request, Response, NextFunction } from 'express';
import { supabaseAnon, supabaseAdmin } from '@/config/supabase';
import { error, ErrorCodes } from '@/utils/response';
import { logger } from '@/utils/logger';

// ─── Internal Helpers ─────────────────────────────────────────────────────────

/**
 * Extract the raw Bearer token string from the Authorization header.
 * Returns null if the header is absent, malformed, or empty.
 */
function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

/**
 * Verify the token with Supabase GoTrue, then fetch the public.profiles row
 * to obtain role, plan, and display_name (not present in the JWT payload).
 *
 * Returns a fully-typed AuthUser on success, or null on ANY failure.
 * All errors are logged server-side — never propagated to the caller.
 *
 * Security: uses supabaseAnon.auth.getUser() for token verification
 * (respects RLS, validates signature + expiry via GoTrue).
 * Profile fetch uses supabaseAdmin because the profiles table may have RLS
 * that restricts reads to the authenticated user — but here we are server-side
 * and have already verified the token, so admin access is acceptable.
 */
async function verifyAndLoadUser(token: string): Promise<Express.AuthUser | null> {
  // ── Step 1: Validate JWT with Supabase (signature + expiry) ─────────────
  const { data: authData, error: authError } = await supabaseAnon.auth.getUser(token);

  if (authError || !authData.user) {
    logger.warn('JWT verification failed', {
      reason: authError?.message ?? 'no user returned',
    });
    return null;
  }

  const { id, email } = authData.user;

  // ── Step 2: Fetch role, plan, display_name from public.profiles ──────────
  // These fields are NOT in the JWT — they live in public.profiles.
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('role, plan, display_name')
    .eq('id', id)
    .single();

  if (profileError || !profile) {
    logger.warn('Profile fetch failed after JWT verification', {
      userId: id,
      reason: profileError?.message ?? 'no profile row',
    });
    // Fail secure: if profile row is missing, treat as unauthenticated
    return null;
  }

  return {
    id,
    email: email ?? '',
    role: (profile.role as Express.AuthUser['role']) ?? 'user',
    plan: (profile.plan as Express.AuthUser['plan']) ?? 'free',
    display_name: profile.display_name ?? '',
  };
}

// ─── requireAuth ──────────────────────────────────────────────────────────────

/**
 * Protects a route — blocks the request with 401 if the caller cannot be
 * verified as an authenticated MicroMove user.
 *
 * On success:
 *   - `req.user`  → { id, email, role, plan, display_name }
 *   - `req.token` → raw Bearer token (needed for user-context Supabase calls)
 *   - calls next()
 *
 * On failure:
 *   - responds 401 UNAUTHENTICATED with a GENERIC message
 *   - NEVER reveals WHY (timing, token invalidity, profile gap) — OWASP A07
 *
 * Security invariants:
 *   ✅ Token validated by GoTrue (signature + expiry)
 *   ✅ Profile loaded server-side — role/plan cannot be spoofed by client
 *   ✅ Error message is identical regardless of failure reason (anti-enumeration)
 *   ✅ JWT never decoded manually — we trust GoTrue's verification only
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractBearerToken(req);

  if (!token) {
    error(res, 'Authentication required. Please sign in.', 401, ErrorCodes.UNAUTHENTICATED);
    return;
  }

  const user = await verifyAndLoadUser(token);

  if (!user) {
    error(res, 'Authentication required. Please sign in.', 401, ErrorCodes.UNAUTHENTICATED);
    return;
  }

  req.user  = user;
  req.token = token;
  next();
}

// ─── optionalAuth ─────────────────────────────────────────────────────────────

/**
 * Soft authentication — enriches the request with user context when a valid
 * token is present, but NEVER blocks the request if the token is absent or invalid.
 *
 * Use for routes that behave differently for authenticated vs. anonymous users
 * (e.g. public content that shows personalised recommendations when logged in).
 *
 * On success:  req.user and req.token are populated, next() called.
 * On failure:  req.user and req.token remain undefined, next() still called.
 */
export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractBearerToken(req);

  if (token) {
    const user = await verifyAndLoadUser(token);
    if (user) {
      req.user  = user;
      req.token = token;
    }
    // Silently swallow verification failures — we never block here
  }

  next();
}
