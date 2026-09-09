import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

const router = Router();

const TEAM_ALLOWED_PLANS = ['free', 'pro', 'pro_monthly', 'pro_yearly', 'team', 'team_monthly', 'enterprise', 'admin'];

/**
 * @swagger
 * /api/teams:
 *   post:
 *     summary: Create a new team
 *     description: >
 *       Creates a team and automatically adds the caller as the owner.
 *     tags:
 *       - Teams
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - slug
 *             properties:
 *               name:
 *                 type: string
 *               slug:
 *                 type: string
 *                 description: URL-safe identifier (lowercase, hyphens, no spaces)
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Team created successfully.
 *       400:
 *         description: Validation errors.
 *       403:
 *         description: Plan does not allow team creation.
 *       409:
 *         description: Slug already taken.
 *       500:
 *         description: Internal server error.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Team name is required')
      .isLength({ max: 80 })
      .withMessage('Team name cannot exceed 80 characters'),
    body('slug')
      .trim()
      .notEmpty()
      .withMessage('Slug is required')
      .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .withMessage('Slug must be lowercase letters, numbers, and hyphens only (e.g. my-team)'),
    body('description')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 })
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, slug, description } = req.body;
      const userId = req.user!.id;
      const userPlan = (req.user!.plan || 'free').toLowerCase();

      // Plan gate — team creation allowed for valid user plans
      if (!TEAM_ALLOWED_PLANS.includes(userPlan) && !userPlan.startsWith('pro') && !userPlan.startsWith('team')) {
        return error(
          res,
          'Team creation requires an active account plan. Please upgrade your subscription.',
          403,
          ErrorCodes.FORBIDDEN
        );
      }

      // INSERT team — auto-retry with suffixed slug if conflict
      let finalSlug = slug;
      let team: any = null;

      for (let attempt = 0; attempt < 5; attempt++) {
        const { data: inserted, error: teamErr } = await supabaseAdmin
          .from('teams')
          .insert({ name, slug: finalSlug, description: description ?? null, owner_id: userId })
          .select()
          .single();

        if (!teamErr) {
          team = inserted;
          break;
        }

        // Postgres unique_violation
        if (teamErr.code === '23505') {
          if (attempt < 4) {
            // Append a short random suffix and retry
            const suffix = Math.random().toString(36).slice(2, 6);
            finalSlug = `${slug}-${suffix}`;
            continue;
          }
          return error(res, `Could not find a unique slug for '${slug}'. Please try a different team name.`, 409, ErrorCodes.CONFLICT);
        }

        logger.error('Failed to create team', { error: teamErr, userId });
        return error(res, 'Failed to create team', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (!team) {
        return error(res, 'Failed to create team after retries', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // INSERT owner membership in team_members
      const { error: memberErr } = await supabaseAdmin
        .from('team_members')
        .insert({
          team_id: team.id,
          user_id: userId,
          role: 'owner',
          invited_by: userId,
          status: 'active',
          source: 'manual',
        });

      if (memberErr) {
        logger.error('Team created but owner membership insert failed', { error: memberErr, teamId: team.id, userId });
      }

      return success(res, team, 'Team created successfully', 201);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
