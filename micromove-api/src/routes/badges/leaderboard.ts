import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { optionalAuth, requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/badges/leaderboard/me:
 *   get:
 *     summary: Get the current user's leaderboard rank and stats
 *     tags:
 *       - Badges
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: My leaderboard info retrieved successfully.
 */
router.get(
  '/me',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // 1. Fetch all user streaks to calculate rank
      const { data: streaks, error: streakErr } = await supabaseAdmin
        .from('user_streaks')
        .select('user_id, total_points')
        .order('total_points', { ascending: false });

      if (streakErr) {
        logger.error('Failed to fetch streaks for rank calculation', { error: streakErr });
        return error(res, 'Failed to load user rank', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const idx = (streaks || []).findIndex((s: any) => s.user_id === userId);
      const rank = idx !== -1 ? idx + 1 : (streaks || []).length + 1;
      const totalUsers = (streaks || []).length || 1;
      const percentile = Math.max(1, Math.round((rank / totalUsers) * 100));
      const myStreak = idx !== -1 ? streaks![idx] : null;

      // 2. Fetch my badge count
      const { count: badgeCount, error: countErr } = await supabaseAdmin
        .from('user_badges')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (countErr) {
        logger.error('Failed to count user badges', { error: countErr });
      }

      // 3. Fetch latest profile
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('display_name, avatar_url')
        .eq('id', userId)
        .maybeSingle();

      return success(res, {
        rank,
        user: {
          display_name: profile?.display_name ?? req.user!.display_name ?? 'Anonymous',
          avatar_url: profile?.avatar_url ?? null,
        },
        points: myStreak?.total_points ?? 0,
        badge_count: badgeCount ?? 0,
        percentile,
      }, 'My leaderboard rank retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);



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

      // Pass 1: Fetch top users by total_points from user_streaks (over-fetch for public filter)
      let streaksQuery = supabaseAdmin
        .from('user_streaks')
        .select('user_id, total_points, current_streak')
        .order('total_points', { ascending: false })
        .limit(limit * 3);

      // Team scope: filter to team members
      if (scope === 'team' && req.user) {
        const userId = req.user.id;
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
          const { data: members } = await supabaseAdmin
            .from('team_members')
            .select('user_id')
            .eq('team_id', membership.team_id);

          const memberIds = (members || []).map((m: any) => m.user_id);
          if (memberIds.length > 0) {
            streaksQuery = streaksQuery.in('user_id', memberIds);
          }
        }
      }

      const { data: streakRows, error: streakErr } = await streaksQuery;

      if (streakErr) {
        logger.error('Failed to fetch leaderboard streaks', { error: streakErr });
        return error(res, 'Failed to load leaderboard', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (!streakRows || streakRows.length === 0) {
        return success(res, { leaderboard: [], scope }, 'Leaderboard retrieved successfully');
      }

      const allUserIds = streakRows.map((r: any) => r.user_id);

      // Pass 2: Determine which users have public profiles (profile_public lives in user_settings)
      let visibleUserIds: string[];
      if (scope === 'team') {
        // Team scope: show all team members regardless of public flag
        visibleUserIds = allUserIds.slice(0, limit);
      } else {
        const { data: publicSettings } = await supabaseAdmin
          .from('user_settings')
          .select('id, profile_public')
          .in('id', allUserIds);

        const publicIds = new Set(
          (publicSettings || [])
            .filter((s: any) => s.profile_public === true)
            .map((s: any) => s.id)
        );

        visibleUserIds = allUserIds.filter((uid: string) => publicIds.has(uid)).slice(0, limit);
      }

      if (visibleUserIds.length === 0) {
        return success(res, { leaderboard: [], scope }, 'Leaderboard retrieved successfully');
      }

      // Pass 3: Fetch display names from profiles
      const { data: profiles } = await supabaseAdmin
        .from('profiles')
        .select('id, display_name, avatar_url')
        .in('id', visibleUserIds);

      const profileMap: Record<string, { display_name: string; avatar_url: string | null }> = {};
      (profiles || []).forEach((p: any) => {
        profileMap[p.id] = { display_name: p.display_name ?? 'Anonymous', avatar_url: p.avatar_url ?? null };
      });

      // Pass 4: Bulk badge counts
      const { data: badgeCounts } = await supabaseAdmin
        .from('user_badges')
        .select('user_id')
        .in('user_id', visibleUserIds);

      const countMap: Record<string, number> = {};
      (badgeCounts || []).forEach((row: any) => {
        countMap[row.user_id] = (countMap[row.user_id] || 0) + 1;
      });

      const visibleSet = new Set(visibleUserIds);
      const leaderboard = streakRows
        .filter((r: any) => visibleSet.has(r.user_id))
        .slice(0, limit)
        .map((row: any, idx: number) => ({
          rank: idx + 1,
          user_id: row.user_id,
          user: {
            display_name: profileMap[row.user_id]?.display_name ?? 'Anonymous',
            avatar_url: profileMap[row.user_id]?.avatar_url ?? null,
          },
          points: row.total_points ?? 0,
          streak: row.current_streak ?? 0,
          badge_count: countMap[row.user_id] ?? 0,
        }));

      return success(res, { leaderboard, scope }, 'Leaderboard retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
