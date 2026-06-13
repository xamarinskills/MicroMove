import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/challenges/{id}/join:
 *   post:
 *     summary: Join a challenge
 *     description: Enrolls the authenticated user in a program template.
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
 *       201:
 *         description: Successfully joined challenge.
 *       404:
 *         description: Template not found or not public.
 *       500:
 *         description: Internal server error.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const templateId = req.params.id;
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Verify template exists and is public (or owned by user)
      const { data: template, error: tmplErr } = await supabaseAnon
        .from('program_templates')
        .select('id, is_public, created_by')
        .eq('id', templateId)
        .single();

      if (tmplErr || !template) {
        return error(res, 'Challenge not found', 404, ErrorCodes.NOT_FOUND);
      }

      if (!template.is_public && template.created_by !== userId) {
        return error(res, 'Challenge is not public', 404, ErrorCodes.NOT_FOUND);
      }

      const today = new Date().toISOString();

      const payload = {
        template_id: templateId,
        user_id: userId,
        assigned_by: userId,
        start_date: today,
        is_active: true,
        progress_pct: 0
      };

      const { data, error: dbError } = await userClient
        .from('program_assignments')
        .upsert(payload, { onConflict: 'user_id,template_id' })
        .select()
        .single();

      if (dbError) {
        logger.error('Failed to join challenge', { error: dbError, userId, templateId });
        return error(res, 'Failed to join challenge', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Successfully joined challenge', 201);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
