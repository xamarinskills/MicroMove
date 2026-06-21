import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { generalLimiter } from '@/middleware/rateLimiter';
import { requireAuth } from '@/middleware/auth';
import { handleValidationErrors } from '@/middleware/validate';
import { supabaseAdmin } from '@/config/supabase';
import { createClient } from '@supabase/supabase-js';
import { env } from '@/config/env';
import { success, error, ErrorCodes } from '@/utils/response';
import { logger } from '@/utils/logger';

const router = Router();

// ─── GET /api/auth/me Handler ───────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user profile and settings
 *     description: |
 *       Retrieves the authenticated user's combined profile and application settings
 *       from `public.profiles` and `public.user_settings`.
 *       
 *       Also implicitly updates the user's `last_seen_at` timestamp.
 *     tags:
 *       - Authentication
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully.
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
 *                     profile:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         username:
 *                           type: string
 *                           nullable: true
 *                         display_name:
 *                           type: string
 *                           nullable: true
 *                         avatar_url:
 *                           type: string
 *                           nullable: true
 *                         bio:
 *                           type: string
 *                           nullable: true
 *                         role:
 *                           type: string
 *                         plan:
 *                           type: string
 *                         email:
 *                           type: string
 *                         email_verified:
 *                           type: boolean
 *                         is_active:
 *                           type: boolean
 *                         last_seen_at:
 *                           type: string
 *                           format: date-time
 *                         created_at:
 *                           type: string
 *                           format: date-time
 *                         updated_at:
 *                           type: string
 *                           format: date-time
 *                     settings:
 *                       type: object
 *                       description: User application settings
 *                 message:
 *                   type: string
 *                   example: "Profile retrieved."
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: Unauthorized.
 *       429:
 *         description: Rate limit exceeded.
 *       500:
 *         description: Internal server error.
 */
async function getMeHandler(req: Request, res: Response): Promise<void> {
  const user = req.user!; // Checked by requireAuth
  const token = req.token!;

  // Create ephemeral user-scoped client so RLS is enforced
  const userClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  // 1. Fetch profile & settings in parallel via user client
  const [profileResult, settingsResult] = await Promise.all([
    userClient
      .from('profiles')
      .select('id, username, display_name, avatar_url, bio, role, plan, is_active, last_seen_at, created_at, updated_at, first_name, last_name, department, phone, job_title')
      .eq('id', user.id)
      .single(),
    userClient
      .from('user_settings')
      .select('notif_breaks, notif_reminders, work_start, work_end, break_interval_min, theme, accent_color, preferences')
      .eq('id', user.id)
      .single(),
  ]);

  if (profileResult.error) {
    logger.error('Failed to fetch profile', { userId: user.id, reason: profileResult.error.message });
    error(res, 'Failed to fetch user profile.', 500, ErrorCodes.INTERNAL_ERROR);
    return;
  }

  // If settings don't exist yet, it's fine
  if (settingsResult.error) {
    logger.warn('Failed to fetch settings, they might not exist yet', { 
      userId: user.id, 
      reason: settingsResult.error.message 
    });
  }

  // Combine results
  const profile = profileResult.data;
  const settings = settingsResult.data || null;

  // 4. Update last_seen_at = now() (fire and forget)
  Promise.resolve(
    userClient
      .from('profiles')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', user.id),
  ).catch((err: unknown) => {
    logger.warn('Failed to update last_seen_at in GET /me', {
      userId: user.id,
      reason: err instanceof Error ? err.message : String(err),
    });
  });

  success(
    res,
    {
      profile: {
        ...profile,
        email: user.email,
        email_verified: true, // If they are authed, their token is confirmed in this route flow
      },
      settings,
    },
    'Profile retrieved.',
    200,
  );
}

// ─── PATCH /api/auth/me Validation ──────────────────────────────────────────

const updateProfileValidators = [
  body('display_name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Display name must be between 2 and 100 characters.'),

  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters.')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores.'),

  body('avatar_url')
    .optional()
    .trim()
    .isURL()
    .withMessage('Avatar URL must be a valid URL.'),

  body('bio')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Bio must be at most 300 characters.'),
];

// ─── PATCH /api/auth/me Handler ─────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/me:
 *   patch:
 *     summary: Update current user profile
 *     description: |
 *       Updates the authenticated user's profile in `public.profiles`.
 *       Accepts one or more of `display_name`, `username`, `avatar_url`, `bio`, and `timezone`.
 *       
 *       If `username` is provided, it must be unique across all users.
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
 *             properties:
 *               display_name:
 *                 type: string
 *                 example: "Alex Kim"
 *               username:
 *                 type: string
 *                 example: "alex_kim99"
 *               avatar_url:
 *                 type: string
 *                 format: uri
 *               bio:
 *                 type: string
 *               timezone:
 *                 type: string
 *                 example: "Europe/London"
 *     responses:
 *       200:
 *         description: Profile updated successfully.
 *       400:
 *         description: Validation error or no updatable fields provided.
 *       401:
 *         description: Unauthorized.
 *       409:
 *         description: Username already taken.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               data: null
 *               message: "This username is already taken. Please choose another."
 *               error:
 *                 code: "USERNAME_TAKEN"
 *               timestamp: "2025-01-01T00:00:00.000Z"
 *       429:
 *         description: Rate limit exceeded.
 *       500:
 *         description: Internal server error.
 */
async function patchMeHandler(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const token = req.token!;
  
  const { display_name, username, avatar_url, bio } = req.body;

  // Create ephemeral user-scoped client
  const userClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  // 1. Build update object from only the provided fields (ignore undefined)
  const updates: Record<string, unknown> = {};
  if (display_name !== undefined) updates.display_name = display_name;
  if (username !== undefined)     updates.username = username;
  if (avatar_url !== undefined)   updates.avatar_url = avatar_url;
  if (bio !== undefined)          updates.bio = bio;

  if (Object.keys(updates).length === 0) {
    error(
      res,
      'No fields provided to update.',
      400,
      ErrorCodes.NO_FIELDS,
    );
    return;
  }

  // 2. Check username uniqueness if provided
  if (username) {
    // Requires supabaseAdmin to bypass RLS since users can't typically view other user rows if strict RLS is applied
    const { data: existingUser, error: checkError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('username', username)
      .neq('id', user.id)
      .single();

    // If an error is returned because the user is not found, that's what we want!
    // But if we actually find a record, it means it's taken.
    if (!checkError && existingUser) {
      error(
        res,
        'This username is already taken. Please choose another.',
        409,
        ErrorCodes.USERNAME_TAKEN,
      );
      return;
    }
  }

  // Add updated_at
  updates.updated_at = new Date().toISOString();

  // 3. Update public.profiles
  const { data: updatedProfile, error: updateError } = await userClient
    .from('profiles')
    .update(updates)
    .eq('id', user.id)
    .select() // Select the updated row to return
    .single();

  if (updateError || !updatedProfile) {
    logger.error('Failed to update user profile', {
      userId: user.id,
      reason: updateError?.message ?? 'No data returned',
    });
    error(res, 'Unable to update profile. Please try again later.', 500, ErrorCodes.INTERNAL_ERROR);
    return;
  }

  logger.info('User profile updated successfully', { userId: user.id, fields: Object.keys(updates) });

  success(res, updatedProfile, 'Profile updated successfully.', 200);
}

// ─── Route Definitions ────────────────────────────────────────────────────────

router.get(
  '/',
  requireAuth,
  generalLimiter,
  getMeHandler,
);

router.patch(
  '/',
  requireAuth,
  generalLimiter,
  updateProfileValidators,
  handleValidationErrors,
  patchMeHandler,
);

export default router;
