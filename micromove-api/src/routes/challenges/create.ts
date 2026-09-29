import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

// XP thresholds for level-gating
const LEVEL_XP: Record<string, number> = {
  solo: 1500,   // Level 3 — Grinder
  duel: 500,    // Level 2 — Mover
  team: 0,      // Owner/coach role only (checked separately)
  community: Infinity, // System-published only
};

router.post(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('description').optional().trim(),
    body('duration_weeks').optional().isInt({ min: 1 }).withMessage('Duration must be at least 1 week'),
    body('difficulty').optional().isIn(['beginner', 'intermediate', 'advanced', 'all_levels']),
    body('scope').optional().isIn(['solo', 'duel', 'team']).withMessage('scope must be solo, duel, or team'),
    body('emoji').optional().isString(),
    body('metric').optional().isString(),
    body('target_label').optional().isString(),
    body('reward_xp').optional().isInt({ min: 0 }),
    body('tags').optional().isArray(),
    body('is_public').optional().isBoolean(),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { name, description, duration_weeks, difficulty, tags, is_public,
              scope = 'solo', emoji = '🎯', metric = 'Breaks', target_label, reward_xp } = req.body;

      // Level-gate check
      if (scope === 'community') {
        return error(res, 'Community challenges are system-published only', 403, ErrorCodes.UNAUTHORIZED);
      }

      if (LEVEL_XP[scope] > 0) {
        const { data: streak } = await supabaseAdmin
          .from('user_streaks')
          .select('xp')
          .eq('user_id', userId)
          .single();

        const userXP = streak?.xp ?? 0;

        if (userXP < LEVEL_XP[scope]) {
          const required = scope === 'solo' ? 'Level 3 (1500 XP)' : 'Level 2 (500 XP)';
          return error(res, `${required} required to create ${scope} challenges`, 403, ErrorCodes.UNAUTHORIZED);
        }
      }

      // Team challenges require owner/coach role
      if (scope === 'team') {
        const { data: membership } = await supabaseAdmin
          .from('team_members')
          .select('role')
          .eq('user_id', userId)
          .in('role', ['owner', 'coach'])
          .limit(1)
          .maybeSingle();

        if (!membership) {
          return error(res, 'Team owner or coach role required to create team challenges', 403, ErrorCodes.UNAUTHORIZED);
        }
      }

      const payload = {
        name,
        description: description || null,
        duration_weeks: duration_weeks || 1,
        difficulty: difficulty || 'beginner',
        tags: tags || [],
        is_public: is_public ?? false,
        scope,
        emoji,
        metric,
        target_label: target_label || null,
        reward_xp: reward_xp ?? 200,
        created_by: userId,
      };

      const { data, error: dbError } = await supabaseAdmin
        .from('program_templates')
        .insert(payload)
        .select()
        .single();

      if (dbError) {
        logger.error('Failed to create challenge template', { error: dbError, userId });
        return error(res, 'Failed to create challenge', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Auto-join creator
      const today = new Date().toISOString().split('T')[0];
      const endDate = new Date(Date.now() + (duration_weeks || 1) * 7 * 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0];

      await supabaseAdmin
        .from('program_assignments')
        .insert({ user_id: userId, template_id: data.id, start_date: today, end_date: endDate, is_active: true, progress_pct: 0 });

      return success(res, data, 'Challenge created successfully', 201);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
