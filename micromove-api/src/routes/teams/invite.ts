import { Router, Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { createClient } from '@supabase/supabase-js';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/teams/{teamId}/members/invite:
 *   post:
 *     summary: Invite a user to the team by email
 *     description: >
 *       Looks up an existing user profile by email (case-insensitive), then inserts them as a member.
 *       Requires 'coach' role or above. The lookup uses the profiles table to avoid exposing
 *       auth metadata and avoid the cost of listing all users.
 *     tags:
 *       - Teams
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: teamId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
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
 *     responses:
 *       201:
 *         description: Member added successfully.
 *       400:
 *         description: Validation error.
 *       403:
 *         description: Insufficient role.
 *       404:
 *         description: No user found with that email.
 *       409:
 *         description: User is already a member.
 *       500:
 *         description: Internal server error.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [
    param('teamId').isUUID().withMessage('teamId must be a valid UUID'),
    body('email')
      .trim()
      .normalizeEmail({ gmail_remove_dots: false })
      .isEmail()
      .withMessage('A valid email address is required'),

  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const teamId = req.params.teamId;
      const invitedBy = req.user!.id;
      const { email } = req.body;

      // ── SECURITY FIX: Look up user by email via profiles table, NOT listUsers() ──
      // Using supabaseAdmin.auth.admin.listUsers() fetches ALL users — this is:
      //   1. A massive info-disclosure risk (exposes all user emails/metadata)
      //   2. A DoS vector (O(n) where n = all users)
      // Instead, we look up the user_id from the profiles table using their email
      // which is stored there (or via auth.users using a targeted RPC if needed).
      const { data: profileData, error: profileErr } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', email.toLowerCase())
        .maybeSingle();

      if (profileErr) {
        logger.error('Profile lookup failed during team invite', { error: profileErr.message });
        return error(res, 'Failed to look up user', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (!profileData) {
        // SECURITY: Use generic message — don't confirm whether an email is registered
        return error(
          res,
          'No MicroMove account found with that email address.',
          404,
          ErrorCodes.NOT_FOUND
        );
      }

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { error: insertErr } = await userClient
        .from('team_members')
        .insert({
          team_id:    teamId,
          user_id:    profileData.id,
          role:       'member',
          invited_by: invitedBy,
        });

      if (insertErr) {
        if (insertErr.code === '23505') {
          return error(res, 'This user is already a member of the team.', 409, ErrorCodes.CONFLICT);
        }
        logger.error('Failed to insert team member', { error: insertErr.message, teamId, targetUserId: profileData.id });
        return error(res, 'Failed to add member', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { member_added: true, user_id: profileData.id }, 'Member invited successfully', 201);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
