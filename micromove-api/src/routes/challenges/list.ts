import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { optionalAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/challenges:
 *   get:
 *     summary: List program templates (challenges)
 *     description: >
 *       Returns a paginated list of program templates. Use scope=public for
 *       browsing the public library. Use scope=mine (requires auth) to list
 *       templates created by the caller.
 *     tags:
 *       - Challenges
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: scope
 *         schema:
 *           type: string
 *           enum: [public, mine]
 *           default: public
 *       - in: query
 *         name: difficulty
 *         schema:
 *           type: string
 *           enum: [beginner, intermediate, advanced, all_levels]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Challenges retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       401:
 *         description: scope=mine requires authentication.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const scope = (req.query.scope as string) || 'public';
      const difficulty = req.query.difficulty as string | undefined;
      const search = req.query.search as string | undefined;
      const page = Math.max(1, parseInt(req.query.page as string || '1', 10));
      const limitRaw = parseInt(req.query.limit as string || '20', 10);
      const limit = Math.min(Math.max(limitRaw, 1), 50);
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      // scope=mine requires auth
      if (scope === 'mine' && !req.user) {
        return error(res, 'Authentication required to view your challenges', 401, ErrorCodes.UNAUTHORIZED);
      }

      let query = supabaseAnon
        .from('program_templates')
        .select(
          `id, name, description, duration_weeks, difficulty, tags, is_public,
           created_at, created_by,
           profiles!program_templates_created_by_fkey (
             display_name,
             avatar_url
           )`,
          { count: 'exact' }
        )
        .order('created_at', { ascending: false })
        .range(from, to);

      if (scope === 'mine') {
        query = query.eq('created_by', req.user!.id);
      } else {
        query = query.eq('is_public', true);
      }

      if (difficulty) query = query.eq('difficulty', difficulty);
      if (search?.trim()) query = query.ilike('name', `%${search.trim()}%`);

      const { data, count, error: dbError } = await query;

      if (dbError) {
        logger.error('Failed to fetch challenges list', { error: dbError });
        return error(res, 'Failed to load challenges', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, {
        challenges: data || [],
        total: count ?? 0,
        page,
        limit,
        total_pages: Math.ceil((count ?? 0) / limit)
      }, 'Challenges retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
