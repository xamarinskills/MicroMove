import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { optionalAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/badges/leaderboard:
 *   get:
 *     summary: Get the global or team badge leaderboard
 *     description: >
 *       Returns the top users ranked by total_points. Global scope shows users with
 *       public profiles. Team scope (requires auth) filters to the caller's team
 *       members. Results include badge count, streak, and display identity.
 *     tags:
 *       - Badges
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: scope
 *         schema:
 *           type: string
 *           enum: [global, team]
 *           default: global
 *         description: Leaderboard scope — global (public profiles) or team (authenticated)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 10
 *           maximum: 50
 *           default: 25
 *         description: Number of leaderboard entries to return (10–50)
 *     responses:
 *       200:
 *         description: Leaderboard retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const scope = (req.query.scope as string) || 'global';
      const limitRaw = parseInt(req.query.limit as string || '25', 10);
      const limit = Math.min(Math.max(limitRaw, 10), 50);

      // We need badge_count per user — aggregate via a subquery approach.
      // Supabase doesn't support GROUP BY directly in .from(), so we use
      // a database view or an RPC. Here we Do it in two passes:
      // Pass 1: Fetch top N users by points from user_streaks + profiles join
      // Pass 2: Enrich with badge counts
      let profilesQuery = supabaseAnon
        .from('user_streaks')
        .select(`
          user_id,
          total_points,
          current_streak,
          profiles!inner (
            display_name,
            avatar_url,
            avatar_initials,
            profile_public
          )
        `)
        .eq('profiles.profile_public', true)
        .order('total_points', { ascending: false })
        .limit(limit);

      // Team scope: requires auth, filter to team members
      if (scope === 'team' && req.user) {
        const userId = req.user.id;

        // Fetch team_id the user belongs to
        const { createClient } = await import('@supabase/supabase-js');
        const userClient = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_ANON_KEY!,
          { global: { headers: { Authorization: `Bearer ${req.token}` } } }
        );

        const { data: membership } = await userClient
          .from('team_members')
          .select('team_id')
          .eq('user_id', userId)
          .maybeSingle();

        if (membership?.team_id) {
          // Get all member user_ids in the same team
          const { data: members } = await supabaseAnon
            .from('team_members')
            .select('user_id')
            .eq('team_id', membership.team_id);

          const memberIds = (members || []).map((m: any) => m.user_id);
          if (memberIds.length > 0) {
            profilesQuery = profilesQuery.in('user_id', memberIds);
          }
        }
        // If no team found, fall back to global behaviour silently
      }

      const { data: streakRows, error: streakErr } = await profilesQuery;

      if (streakErr) {
        logger.error('Failed to fetch leaderboard streaks', { error: streakErr });
        return error(res, 'Failed to load leaderboard', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (!streakRows || streakRows.length === 0) {
        return success(res, { leaderboard: [] }, 'Leaderboard retrieved successfully');
      }

      // Pass 2: bulk-fetch badge counts for all returned user_ids
      const userIds = streakRows.map((r: any) => r.user_id);

      const { data: badgeCounts, error: badgeErr } = await supabaseAnon
        .from('user_badges')
        .select('user_id')
        .in('user_id', userIds);

      if (badgeErr) {
        logger.warn('Failed to fetch badge counts for leaderboard — counts will be 0', { error: badgeErr });
      }

      // Build a count map
      const countMap: Record<string, number> = {};
      (badgeCounts || []).forEach((row: any) => {
        countMap[row.user_id] = (countMap[row.user_id] || 0) + 1;
      });

      // Assemble final ranked leaderboard
      const leaderboard = streakRows.map((row: any, idx: number) => {
        const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return {
          rank: idx + 1,
          user: {
            display_name: profile?.display_name ?? 'Anonymous',
            avatar_url: profile?.avatar_url ?? null,
            avatar_initials: profile?.avatar_initials ?? null
          },
          points: row.total_points ?? 0,
          streak: row.current_streak ?? 0,
          badge_count: countMap[row.user_id] ?? 0
        };
      });

      return success(res, { leaderboard, scope }, 'Leaderboard retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
