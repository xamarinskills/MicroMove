import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter, generalLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';
import { supabaseAdmin } from '@/config/supabase';

const router = Router();

// Helper to get local date from timezone
function getLocalDate(timezone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * GET /api/missions/today
 * Retrieve list of missions and completion status for today
 */
router.get(
  '/today',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // 1. Fetch timezone
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('timezone')
        .eq('id', userId)
        .single();
      const tz = profile?.timezone || 'America/New_York';
      const localDate = getLocalDate(tz);



      // 3. Fetch completed sessions today
      const startOfDay = new Date(`${localDate}T00:00:00Z`).toISOString();
      const { data: todaySessions } = await supabaseAdmin
        .from('scheduled_sessions')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .gte('completed_at', startOfDay);

      // 4. Fetch daily hydration summary
      const { data: hydrationSummary } = await supabaseAdmin
        .from('hydration_daily_summary')
        .select('*')
        .eq('user_id', userId)
        .eq('date', localDate)
        .maybeSingle();

      const { data: hydrationGoal } = await supabaseAdmin
        .from('hydration_goals')
        .select('daily_goal_ml, glass_size_ml')
        .eq('user_id', userId)
        .maybeSingle();

      const goal_ml = hydrationGoal?.daily_goal_ml || 2000;
      const g_size = hydrationGoal?.glass_size_ml || 250;
      const target_glasses = Math.ceil(goal_ml / g_size);

      // 5. Fetch manually completed missions for today
      const { data: manualCompletions } = await supabaseAdmin
        .from('mission_completions')
        .select('mission_type')
        .eq('user_id', userId)
        .eq('date', localDate);

      const completedTypes = new Set((manualCompletions || []).map(c => c.mission_type));

      const breaksCompleted = todaySessions?.length || 0;
      const breaksTarget = 5; // default target

      const glassesCompleted = hydrationSummary?.glasses_count || 0;

      // Check if user completed a 20-20-20 Rule session today
      const completed202020Session = todaySessions?.some(s => 
        s.title === '20-20-20 Rule' || 
        s.title === '20-20-20' || 
        s.metadata?.exercise_id === '1299a9d0-85a0-4ef1-a2a7-d2cc0d013d40'
      );

      // Build daily missions array
      const missions = [
        {
          id: 'breaks',
          type: 'breaks',
          name: `Complete ${breaksTarget} Breaks`,
          description: 'Take short active movement breaks throughout the day.',
          current: breaksCompleted,
          target: breaksTarget,
          completed: breaksCompleted >= breaksTarget || completedTypes.has('breaks'),
          xp_value: 200
        },
        {
          id: '20-20-20',
          type: '20-20-20',
          name: '20-20-20 Rule',
          description: 'Every 20 minutes, look at something 20 feet away for 20 seconds.',
          current: (completed202020Session || completedTypes.has('20-20-20')) ? 1 : 0,
          target: 1,
          completed: !!(completed202020Session || completedTypes.has('20-20-20')),
          xp_value: 50
        },
        {
          id: 'hydration',
          type: 'hydration',
          name: `Drink ${target_glasses} Glasses of Water`,
          description: 'Keep your body hydrated to maintain optimal energy levels.',
          current: glassesCompleted,
          target: target_glasses,
          completed: glassesCompleted >= target_glasses || completedTypes.has('hydration'),
          xp_value: 100
        }
      ];

      return success(res, missions, 'Missions retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/missions/complete
 * Mark a mission as completed
 */
router.post(
  '/complete',
  writeLimiter,
  requireAuth,
  [
    body('mission_type')
      .isString()
      .trim()
      .notEmpty()
      .withMessage('mission_type is required')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { mission_type } = req.body;

      // 1. Fetch timezone
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('timezone')
        .eq('id', userId)
        .single();
      const tz = profile?.timezone || 'America/New_York';
      const localDate = getLocalDate(tz);

      // Determine XP value
      let xp_awarded = 50;
      if (mission_type === 'breaks') xp_awarded = 200;
      if (mission_type === 'hydration') xp_awarded = 100;
      if (mission_type === '20-20-20') xp_awarded = 50;

      // 2. Insert into mission_completions
      const { data: completion, error: compErr } = await supabaseAdmin
        .from('mission_completions')
        .insert({
          user_id: userId,
          mission_type,
          xp_awarded,
          date: localDate
        })
        .select()
        .single();

      if (compErr) {
        // Handle duplicate completion gracefully
        if (compErr.code === '23505') {
          return error(res, 'Mission already completed today', 409, ErrorCodes.CONFLICT);
        }
        logger.error('Failed to save mission completion', { error: compErr, userId });
        return error(res, 'Failed to complete mission', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // 3. Award XP
      await supabaseAdmin
        .from('xp_transactions')
        .insert({
          user_id: userId,
          amount: xp_awarded,
          reason: `mission_${mission_type}`,
          source_id: completion.id
        });

      return success(res, completion, 'Mission completed successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
