import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { optionalAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

router.get(
  '/',
  generalLimiter,
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const scope = (req.query.scope as string) || 'public';
      const challengeScope = req.query.challenge_scope as string | undefined;
      const difficulty = req.query.difficulty as string | undefined;
      const duration = req.query.duration as string | undefined;
      const featuredOnly = req.query.featured === 'true';
      const search = req.query.search as string | undefined;
      const page = Math.max(1, parseInt(req.query.page as string || '1', 10));
      const limitRaw = parseInt(req.query.limit as string || '20', 10);
      const limit = Math.min(Math.max(limitRaw, 1), 50);
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      if (scope === 'mine' && !req.user) {
        return error(res, 'Authentication required to view your challenges', 401, ErrorCodes.UNAUTHORIZED);
      }

      let query = supabaseAnon
        .from('program_templates')
        .select(
          `id, name, description, duration_weeks, difficulty, tags, is_public,
           scope, emoji, metric, target_label, reward_xp, featured,
           created_at, created_by,
           profiles!program_templates_created_by_fkey (
             display_name,
             avatar_url
           )`,
          { count: 'exact' }
        )
        .order('featured', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, to);

      if (scope === 'mine') {
        query = query.eq('created_by', req.user!.id);
      } else {
        query = query.eq('is_public', true);
      }

      if (challengeScope) query = query.eq('scope', challengeScope);
      if (difficulty) query = query.eq('difficulty', difficulty);
      if (featuredOnly) query = query.eq('featured', true);
      if (duration === '7d') query = query.eq('duration_weeks', 1);
      if (duration === '30d') query = query.eq('duration_weeks', 4);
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
