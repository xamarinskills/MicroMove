import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/teams/{teamId}/members:
 *   get:
 *     summary: List all members of a team
 *     description: Returns members joined with their profile data. Requires at least 'member' role.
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
 *     responses:
 *       200:
 *         description: Members retrieved successfully.
 *       403:
 *         description: Not a member of this team.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  requireTeamRole('member'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const teamId = req.params.teamId;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbError } = await userClient
        .from('team_members')
        .select(`
          user_id,
          role,
          status,
          source,
          joined_at,
          invited_by,
          profiles!team_members_user_id_fkey (
            display_name,
            avatar_url,
            last_seen_at,
            department,
            job_title
          )
        `)
        .eq('team_id', teamId)
        .order('joined_at', { ascending: true });

      if (dbError) {
        logger.error('Failed to fetch team members', { error: dbError, teamId });
        return error(res, 'Failed to load team members', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const members = (data || []).map((row: any) => {
        const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return {
          user_id:      row.user_id,
          role:         row.role,
          status:       row.status ?? 'active',
          source:       row.source ?? 'manual',
          joined_at:    row.joined_at,
          invited_by:   row.invited_by,
          display_name: profile?.display_name ?? null,
          avatar_url:   profile?.avatar_url ?? null,
          last_seen_at: profile?.last_seen_at ?? null,
          department:   profile?.department ?? null,
          job_title:    profile?.job_title ?? null,
        };
      });

      return success(res, { members }, 'Team members retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
