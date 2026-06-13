import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/teams/{teamId}:
 *   get:
 *     summary: Get team details
 *     description: Returns team info, member count, and owner profile. Requires at least 'member' role.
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
 *         description: Team details retrieved.
 *       403:
 *         description: Not a team member.
 *       404:
 *         description: Team not found.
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

      const [teamResult, countResult] = await Promise.all([
        userClient
          .from('teams')
          .select(`
            *,
            profiles!teams_owner_id_fkey (
              display_name,
              avatar_url
            )
          `)
          .eq('id', teamId)
          .single(),

        userClient
          .from('team_members')
          .select('user_id', { count: 'exact', head: true })
          .eq('team_id', teamId)
      ]);

      if (teamResult.error || !teamResult.data) {
        logger.error('Failed to fetch team details', { error: teamResult.error, teamId });
        return error(res, 'Team not found', 404, ErrorCodes.NOT_FOUND);
      }

      const owner = Array.isArray(teamResult.data.profiles)
        ? teamResult.data.profiles[0]
        : teamResult.data.profiles;

      return success(res, {
        ...teamResult.data,
        owner_profile: owner ?? null,
        member_count: countResult.count ?? 0
      }, 'Team details retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
