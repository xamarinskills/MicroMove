import { Request, Response, NextFunction } from 'express';
import { error, ErrorCodes } from '@/utils/response';

/**
 * Role hierarchy for team membership.
 * Higher weight = more authority.
 */
const ROLE_WEIGHTS: Record<string, number> = {
  member: 1,
  coach:  2,
  owner:  3
};

/**
 * Middleware factory that enforces a minimum team role.
 *
 * Expects:
 *   - `req.user` to be set by `requireAuth` upstream
 *   - `req.params.teamId` to be available (use `mergeParams: true` on child routers)
 *
 * On success it also sets `req.teamMember` so downstream handlers can
 * read `role` without a second DB round-trip.
 *
 * Usage:
 *   router.get('/:teamId/stats', requireAuth, requireTeamRole('coach'), handler)
 */
export function requireTeamRole(minRole: 'member' | 'coach' | 'owner') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const userId = req.user?.id;
    const teamId = req.params.teamId;

    if (!userId) {
      error(res, 'Authentication required', 401, ErrorCodes.UNAUTHENTICATED);
      return;
    }

    if (!teamId) {
      error(res, 'teamId is required in route params', 400, ErrorCodes.BAD_REQUEST);
      return;
    }

    try {
      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data: member, error: dbErr } = await userClient
        .from('team_members')
        .select('role, team_id, user_id, joined_at')
        .eq('team_id', teamId)
        .eq('user_id', userId)
        .maybeSingle();

      if (dbErr || !member) {
        error(res, 'You are not a member of this team', 403, ErrorCodes.FORBIDDEN);
        return;
      }

      const memberWeight = ROLE_WEIGHTS[member.role] ?? 0;
      const requiredWeight = ROLE_WEIGHTS[minRole] ?? 0;

      if (memberWeight < requiredWeight) {
        error(
          res,
          `This action requires the '${minRole}' role or above. Your current role is '${member.role}'.`,
          403,
          ErrorCodes.FORBIDDEN
        );
        return;
      }

      // Attach to request for downstream access without re-fetching
      (req as any).teamMember = member;
      next();
    } catch (err) {
      next(err);
    }
  };
}
