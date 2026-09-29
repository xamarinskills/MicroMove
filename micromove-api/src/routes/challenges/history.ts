import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * GET /api/challenges/history
 * Returns the user's completed and abandoned challenge history.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const { data, error: dbError } = await supabaseAdmin
        .from('program_assignments')
        .select(`
          id,
          progress_pct,
          result,
          xp_earned,
          start_date,
          end_date,
          is_active,
          program_templates (
            id, name, emoji, scope, metric, difficulty, reward_xp
          )
        `)
        .eq('user_id', userId)
        .eq('is_active', false)
        .order('end_date', { ascending: false })
        .limit(50);

      if (dbError) {
        logger.error('Failed to fetch challenge history', { error: dbError, userId });
        return error(res, 'Failed to fetch history', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const history = (data || []).map((a: any) => {
        const template = Array.isArray(a.program_templates) ? a.program_templates[0] : a.program_templates;
        return {
          id: a.id,
          template,
          result: a.result || (a.progress_pct >= 100 ? 'completed' : 'abandoned'),
          xp_earned: a.xp_earned ?? 0,
          progress_pct: a.progress_pct,
          start_date: a.start_date,
          ended_at: a.end_date,
        };
      });

      return success(res, { history }, 'History retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
