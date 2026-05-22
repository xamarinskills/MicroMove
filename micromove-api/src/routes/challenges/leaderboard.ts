import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { optionalAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/challenges/leaderboard/{template_id}:
 *   get:
 *     summary: Get leaderboard for a challenge
 *     description: Returns top participants for a program template ordered by progress percentage.
 *     tags:
 *       - Challenges
 *     parameters:
 *       - in: path
 *         name: template_id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Leaderboard retrieved.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const templateId = req.params.template_id;
      const limitRaw = parseInt(req.query.limit as string || '20', 10);
      const limit = Math.min(Math.max(limitRaw, 10), 50);

      const { data, error: dbError } = await supabaseAnon
        .from('program_assignments')
        .select(`
          user_id,
          progress_pct,
          start_date,
          profiles!program_assignments_user_id_fkey (
            display_name,
            avatar_url,
            profile_public
          )
        `)
        .eq('template_id', templateId)
        .order('progress_pct', { ascending: false })
        .order('start_date', { ascending: true }) // Earliest start Date wins tie-breaks
        .limit(limit);

      if (dbError) {
        logger.error('Failed to fetch challenge leaderboard', { error: dbError, templateId });
        return error(res, 'Failed to fetch leaderboard', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Format output, respecting privacy
      const leaderboard = (data || []).map((assignment: any, index: number) => {
        const profile = Array.isArray(assignment.profiles) ? assignment.profiles[0] : assignment.profiles;
        
        let user = {
          display_name: 'Anonymous',
          avatar_url: null as string | null
        };

        if (profile?.profile_public) {
          user = {
            display_name: profile.display_name || 'Anonymous',
            avatar_url: profile.avatar_url
          };
        }

        return {
          rank: index + 1,
          user,
          progress_pct: assignment.progress_pct,
          start_date: assignment.start_date
        };
      });

      return success(res, { leaderboard }, 'Leaderboard retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
