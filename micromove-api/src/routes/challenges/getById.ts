import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { optionalAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/challenges/{id}:
 *   get:
 *     summary: Get challenge details and sessions
 *     description: >
 *       Fetches the program template and its scheduled sessions (ordered by week and day).
 *       If authenticated, also checks if the user has an active assignment for it.
 *     tags:
 *       - Challenges
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Challenge details retrieved successfully.
 *       404:
 *         description: Challenge not found.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const templateId = req.params.id;

      // 1. Fetch template
      const { data: template, error: tmplErr } = await supabaseAnon
        .from('program_templates')
        .select(`
          id, name, description, duration_weeks, difficulty, tags, is_public,
          created_at, created_by,
          profiles!program_templates_created_by_fkey(display_name, avatar_url)
        `)
        .eq('id', templateId)
        .single();

      if (tmplErr || !template) {
        return error(res, 'Challenge not found', 404, ErrorCodes.NOT_FOUND);
      }

      // 2. Fetch sessions
      const { data: sessions, error: sessErr } = await supabaseAnon
        .from('program_template_sessions')
        .select(`
          id, week_number, day_number, session_type, title, description,
          duration_min, exercise_ids
        `)
        .eq('template_id', templateId)
        .order('week_number', { ascending: true })
        .order('day_number', { ascending: true });

      if (sessErr) {
        logger.error('Failed to fetch challenge sessions', { error: sessErr, templateId });
      }

      // 3. Fetch user assignment if authenticated
      let userAssignment = null;
      if (req.user) {
        const userId = req.user.id;
        // Since we are authenticated, we can use the user-specific client for RLS, 
        // but for a simple read of an assignment, userClient is better if it relies on RLS.
        const { createClient } = await import('@supabase/supabase-js');
        const userClient = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_ANON_KEY!,
          { global: { headers: { Authorization: `Bearer ${req.token}` } } }
        );

        const { data: assignment } = await userClient
          .from('program_assignments')
          .select('*')
          .eq('template_id', templateId)
          .eq('user_id', userId)
          .eq('is_active', true)
          .maybeSingle();

        userAssignment = assignment;
      }

      return success(res, {
        template,
        sessions: sessions || [],
        user_assignment: userAssignment
      }, 'Challenge details retrieved successfully');

    } catch (err) {
      return next(err);
    }
  }
);

export default router;
