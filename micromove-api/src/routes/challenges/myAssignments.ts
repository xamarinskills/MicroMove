import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/challenges/my-assignments:
 *   get:
 *     summary: List active challenges assigned to user
 *     description: Returns the logged-in user's active challenge assignments with template details.
 *     tags:
 *       - Challenges
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Assignments retrieved.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbError } = await userClient
        .from('program_assignments')
        .select(`
          id,
          progress_pct,
          start_date,
          end_date,
          is_active,
          template_id,
          program_templates (
            name,
            description,
            duration_weeks,
            difficulty,
            tags,
            is_public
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
          
        return {
          id: assignment.id,
          template_id: assignment.template_id,
          progress_pct: assignment.progress_pct,
          start_date: assignment.start_date,
          end_date: assignment.end_date,
          is_active: assignment.is_active,
          template
        };
      });

      return success(res, { assignments }, 'Assignments retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
