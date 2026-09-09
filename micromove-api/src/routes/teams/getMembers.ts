import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { generalLimiter } from '@/middleware/rateLimiter';
import { supabaseAdmin } from '@/config/supabase';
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

      const { data, error: dbError } = await supabaseAdmin
        .from('team_members')
        .select(`
          user_id,
          role,
          status,
          joined_at,
          invited_by,
          department,
          job_title,
          profiles!team_members_user_id_fkey (
            display_name,
            avatar_url,
            last_seen_at,
            department,
            job_title
          )
        `)
        .eq('team_id', teamId)
        .neq('status', 'removed')
        .order('joined_at', { ascending: true });

      if (dbError) {
        logger.error('Failed to fetch team members', { error: dbError, teamId });
        return error(res, 'Failed to load team members', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Fetch emails from auth.users for all member user_ids
      const userIds = (data || []).map((row: any) => row.user_id);
      const emailMap: Record<string, string> = {};
      if (userIds.length > 0) {
        const { data: authPage } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
        if (authPage?.users) {
          for (const u of authPage.users) {
            if (userIds.includes(u.id) && u.email) {
              emailMap[u.id] = u.email;
            }
          }
        }
      }

      const members = (data || []).map((row: any) => {
        const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return {
          user_id:      row.user_id,
          role:         row.role,
          status:       row.status,
          joined_at:    row.joined_at,
          invited_by:   row.invited_by,
          department:   row.department ?? profile?.department ?? null,
          job_title:    row.job_title  ?? profile?.job_title  ?? null,
          email:        emailMap[row.user_id] ?? null,
          display_name: profile?.display_name ?? null,
          avatar_url:   profile?.avatar_url   ?? null,
          last_seen_at: profile?.last_seen_at ?? null,
        };
      });

      return success(res, { members }, 'Team members retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
