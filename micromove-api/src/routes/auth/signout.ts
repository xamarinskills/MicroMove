import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { createClient } from '@supabase/supabase-js';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';

import { env } from '@/config/env';
import { success } from '@/utils/response';
import { logger } from '@/utils/logger';

const router = Router();

// ─── Validation Chain ─────────────────────────────────────────────────────────

/**
 * Validates the optional `scope` field.
 * Supabase signOut scope meanings:
 *   'local'  — invalidate only this session/token  (default, safest)
 *   'global' — invalidate ALL sessions for this user across all devices
 *   'others' — invalidate all sessions EXCEPT the current one
 */
const signoutValidators = [
  body('scope')
    .optional()
    .isIn(['local', 'global', 'others'])
    .withMessage("scope must be one of: 'local', 'global', or 'others'."),
];

// ─── Route Handler ────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/signout:
 *   post:
 *     summary: Sign out of MicroMove
 *     description: |
 *       Invalidates the user's current session by calling Supabase Auth signOut.
 *
 *       **Idempotent by design.** If the token is already expired or has been
 *       revoked, the endpoint still returns `200`. This prevents the client
 *       from getting stuck on sign-out if the session has already lapsed.
 *
 *       **Scope parameter:**
 *       - `local` *(default)* — revoke only the current token
 *       - `global` — revoke all sessions for this user across all devices
 *       - `others` — revoke all other sessions, keep the current one active
 *
 *       **Rate limit:** 100 requests per 15 minutes per IP (general limiter).
 *     tags:
 *       - Authentication
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               scope:
 *                 type: string
 *                 enum: [local, global, others]
 *                 default: local
 *                 description: |
 *                   Controls which sessions are invalidated.
 *                   Defaults to `local` (current session only).
 *                 example: "local"
 *     responses:
 *       200:
 *         description: Signed out successfully (or session was already invalid).
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: "null"
 *                   example: null
 *                 message:
 *                   type: string
 *                   example: "Signed out successfully."
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: No valid Bearer token provided.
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
 *         description: Invalid scope value.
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
 *                   - field: "scope"
 *                     message: "scope must be one of: 'local', 'global', or 'others'."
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
 *               message: "Unable to sign out. Please try again later."
 *               error:
 *                 code: "INTERNAL_ERROR"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 */
async function signoutHandler(req: Request, res: Response): Promise<void> {
  // requireAuth has already verified the token and attached these fields.
  // Non-null assertion is safe — requireAuth would have blocked the request otherwise.
  const token  = req.token!;
  const userId = req.user!.id;
  const scope  = (req.body?.scope as 'local' | 'global' | 'others' | undefined) ?? 'local';

  // ── Step 1: Create a scoped Supabase client bound to this user's token ──────
  //
  // Why not use the shared supabaseAnon singleton?
  // supabaseAuth.signOut() uses the internally-stored session. Because our
  // singleton has persistSession: false, it has no stored session to sign out.
  // We must create a per-request client that carries the user's Bearer token
  // in the Authorization header so GoTrue revokes the correct session.
  //
  // This client is intentionally ephemeral — created per request, not cached.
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

  // ── Step 1b: Populate GoTrue client state so signOut triggers correctly ──────
  // Since persistSession is false, we must explicitly load the token into the 
  // client context. Otherwise, GoTrue-js signOut may skip or fail silently.
  await userClient.auth.setSession({
    access_token: token,
    refresh_token: 'dummy_non_empty_refresh_token_for_backend_signout'
  }).catch((err) => {
    logger.warn('Failed to setSession on ephemeral client (ignoring)', {
      userId,
      reason: err instanceof Error ? err.message : String(err)
    });
  });

  // ── Step 2: Revoke the session via GoTrue ────────────────────────────────────
  //
  // We do NOT early-return on signOut error. Signout is idempotent by contract:
  // if the token is already expired, revoked, or invalid, the correct UX is
  // still to tell the client "you're signed out" and let it clear local state.
  // Returning an error here would leave the frontend in a broken loop.
  const { error: signOutError } = await userClient.auth.signOut({ scope });

  if (signOutError) {
    // Token already expired / revoked — treat as successful signout.
    // This is the expected path when the client is slow to call signout.
    logger.info('signOut returned an error (treating as success)', {
      userId,
      scope,
      reason: signOutError.message,
    });
  } else {
    logger.info('User signed out', { userId, scope });
  }

  // ── Step 3: Update last_seen_at (best-effort, non-blocking) ─────────────────
  //
  // Fire-and-forget pattern: we do not await this in the critical path.
  // A failure here is a minor analytics gap, not a functional problem.
  Promise.resolve(
    userClient
      .from('profiles')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', userId),
  )
    .then(({ error: updateError }) => {
      if (updateError) {
        logger.warn('Failed to update last_seen_at on signout', {
          userId,
          reason: updateError.message,
        });
      }
    })
    .catch((err: unknown) => {
      logger.warn('Unexpected error updating last_seen_at on signout', {
        userId,
        reason: err instanceof Error ? err.message : String(err),
      });
    });

  // ── Step 4: Always return 200 ────────────────────────────────────────────────
  success(res, null, 'Signed out successfully.', 200);
}

// ─── Route Definition ─────────────────────────────────────────────────────────

/**
 * POST /api/auth/signout
 *
 * Middleware execution order:
 *   1. requireAuth            — validates Bearer token, attaches req.user + req.token
 *   2. generalLimiter         — baseline 100 req/15min/IP protection
 *   3. signoutValidators      — validates optional scope field
 *   4. handleValidationErrors — 422 short-circuit on invalid scope
 *   5. signoutHandler         — session revocation + last_seen_at update
 */
router.post(
  '/',
  requireAuth,
  generalLimiter,
  signoutValidators,
  handleValidationErrors,
  signoutHandler,
);

export default router;
