import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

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
          start_date,
          end_date,
          is_active,
          template_id,
          program_templates (
            id, name, description, duration_weeks, difficulty, tags, is_public,
            scope, emoji, metric, target_label, reward_xp, featured
          )
        `)
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('start_date', { ascending: false });

      if (dbError) {
        logger.error('Failed to fetch user assignments', { error: dbError, userId });
        return error(res, 'Failed to fetch assignments', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const assignments = (data || []).map((assignment: any) => {
        const template = Array.isArray(assignment.program_templates)
          ? assignment.program_templates[0]
          : assignment.program_templates;

        // Calculate days left based on end_date
        const daysLeft = assignment.end_date
          ? Math.max(0, Math.ceil((new Date(assignment.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
          : null;

        return {
          id: assignment.id,
          template_id: assignment.template_id,
          progress_pct: assignment.progress_pct,
          start_date: assignment.start_date,
          end_date: assignment.end_date,
          days_left: daysLeft,
          is_active: assignment.is_active,
          template,
        };
      });

      return success(res, { assignments }, 'Assignments retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
