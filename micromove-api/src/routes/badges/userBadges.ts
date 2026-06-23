import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/badges/user:
 *   get:
 *     summary: Get current user's earned badges and points total
 *     description: Returns all badges earned by the authenticated user, joined with badge details, plus streaks total_points and an unnotified count.
 *     tags:
 *       - Badges
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User badge data retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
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

      const [badgesResult, streakResult, allBadgesResult, profileResult] = await Promise.all([
        userClient
          .from('user_badges')
          .select(`
            earned_at,
            notified,
            badges (
              id,
              name,
              slug,
              description,
              icon_url,
              category,
              condition_type,
              condition_value,
              points,
              emoji,
              difficulty,
              tooltip,
              visual_theme,
              accent_color,
              progress_color,
              card_border_color,
              status_type,
              display_order,
              is_featured,
              gradient_start,
              gradient_end,
              category_label
            )
          `)
          .eq('user_id', userId)
          .order('earned_at', { ascending: false }),

        userClient
          .from('user_streaks')
          .select('total_points, total_sessions, longest_streak, current_streak')
          .eq('user_id', userId)
          .maybeSingle(),

        userClient
          .from('badges')
          .select(`
            id, name, slug, description, icon_url, category, condition_type, condition_value, points,
            emoji, difficulty, tooltip, visual_theme, accent_color, progress_color, card_border_color,
            status_type, display_order, is_featured, gradient_start, gradient_end, category_label
          `)
          .eq('is_secret', false)
          .order('display_order', { ascending: true }),

        userClient
          .from('user_settings')
          .select('preferences')
          .eq('id', userId)
          .maybeSingle()
      ]);

      if (badgesResult.error) {
        logger.error('Failed to fetch user badges', { error: badgesResult.error, userId });
        return error(res, 'Failed to load user badges', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (allBadgesResult.error) {
        logger.error('Failed to fetch public badges catalog', { error: allBadgesResult.error, userId });
        return error(res, 'Failed to load badges catalog', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const earned = (badgesResult.data || []).map((ub: any) => ({
        ...(Array.isArray(ub.badges) ? ub.badges[0] : ub.badges),
        earned_at: ub.earned_at,
        notified: ub.notified
      }));

      const unnotified_count = earned.filter((b: any) => !b.notified).length;

      const total_sessions = streakResult.data?.total_sessions ?? 0;
      const longest_streak = streakResult.data?.longest_streak ?? 0;
      const earnedIds = new Set(earned.map((b: any) => b.id));
      const in_progress: any[] = [];

      const preferences = profileResult.data?.preferences || {};
      const rawTimezone = preferences.timezone || 'America/New_York';
      // Map non-standard dropdown names to standard IANA timezone identifiers
      let tz = 'UTC';
      if (rawTimezone.includes('Eastern Time') || rawTimezone === 'America/New_York') tz = 'America/New_York';
      else if (rawTimezone.includes('Central Time') || rawTimezone === 'America/Chicago') tz = 'America/Chicago';
      else if (rawTimezone.includes('Mountain Time') || rawTimezone === 'America/Denver') tz = 'America/Denver';
      else if (rawTimezone.includes('Pacific Time') || rawTimezone === 'America/Los_Angeles') tz = 'America/Los_Angeles';
      else if (rawTimezone.includes('GMT') || rawTimezone === 'Europe/London') tz = 'Europe/London';
      else if (rawTimezone.includes('Central European') || rawTimezone === 'Europe/Paris') tz = 'Europe/Paris';
      else if (rawTimezone.includes('India') || rawTimezone === 'Asia/Kolkata') tz = 'Asia/Kolkata';
      else if (rawTimezone.includes('China') || rawTimezone === 'Asia/Shanghai') tz = 'Asia/Shanghai';
      else if (rawTimezone.includes('Japan') || rawTimezone === 'Asia/Tokyo') tz = 'Asia/Tokyo';
      else tz = rawTimezone;

      // Query completed sessions to evaluate Early Bird and Lunchtime Lifter counts
      const completedSessionsResult = await userClient
        .from('scheduled_sessions')
        .select('completed_at')
        .eq('user_id', userId)
        .eq('status', 'completed');

      let earlyBirdDaysCount = 0;
      let lunchtimeLifterDaysCount = 0;

      if (completedSessionsResult.data) {
        const earlyBirdDays = new Set<string>();
        const lunchtimeLifterDays = new Set<string>();

        for (const session of completedSessionsResult.data) {
          if (!session.completed_at) continue;

          const utcDate = new Date(session.completed_at);
          
          try {
            // Get date string (YYYY-MM-DD) in user's timezone
            const dateStr = new Intl.DateTimeFormat('en-US', {
              timeZone: tz,
              year: 'numeric',
              month: '2-digit',
              day: '2-digit'
            }).format(utcDate);
            
            // Get hour and minute in user's timezone
            const formatter = new Intl.DateTimeFormat('en-US', {
              timeZone: tz,
              hour: 'numeric',
              minute: 'numeric',
              hour12: false
            });
            const parts = formatter.formatToParts(utcDate);
            const hourPart = parts.find(p => p.type === 'hour')?.value;
            const minutePart = parts.find(p => p.type === 'minute')?.value;
            
            if (hourPart && minutePart) {
              const hour = parseInt(hourPart, 10);
              const minute = parseInt(minutePart, 10);
              const totalMinutes = hour * 60 + minute;

              // Early Bird: before 9:00 AM (540 minutes)
              if (totalMinutes < 540) {
                earlyBirdDays.add(dateStr);
              }

              // Lunchtime Lifter: between 11:30 AM (690 minutes) and 1:30 PM (810 minutes)
              if (totalMinutes >= 690 && totalMinutes <= 810) {
                lunchtimeLifterDays.add(dateStr);
              }
            }
          } catch (e) {
            logger.error('Failed to parse completed_at timezone in API', { error: e, completed_at: session.completed_at, tz });
          }
        }

        earlyBirdDaysCount = earlyBirdDays.size;
        lunchtimeLifterDaysCount = lunchtimeLifterDays.size;
      }

      // ── Phase 2: Category-based exercise counts ──────────────────────────────
      // Uses session_exercises joined with exercise_categories (same join used in
      // progress/sessions.ts). Only runs if the user has completed sessions.

      // Collect all completed session IDs (already have completed_at data above,
      // but we need IDs for the session_exercises join).
      const categoryExerciseCounts: Record<string, number> = {};
      const uniqueExerciseCategories = new Set<string>();
      let totalExercisesCompleted = 0;

      if ((completedSessionsResult.data?.length ?? 0) > 0) {
        // Step 1: Get completed session IDs
        const { data: completedSessionIds } = await userClient
          .from('scheduled_sessions')
          .select('id')
          .eq('user_id', userId)
          .eq('status', 'completed');

        const sessionIdList = (completedSessionIds || []).map((s: any) => s.id);

        // Step 2: Join session_exercises → exercises → exercise_categories
        if (sessionIdList.length > 0) {
          const { data: seData } = await userClient
            .from('session_exercises')
            .select(`
              exercise_id,
              exercises (
                exercise_categories ( name, slug )
              )
            `)
            .in('session_id', sessionIdList);

          (seData || []).forEach((se: any) => {
            const ex = Array.isArray(se.exercises) ? se.exercises[0] : se.exercises;
            const cat = ex
              ? (Array.isArray(ex.exercise_categories) ? ex.exercise_categories[0] : ex.exercise_categories)
              : null;

            totalExercisesCompleted++;
            if (cat?.slug) {
              categoryExerciseCounts[cat.slug] = (categoryExerciseCounts[cat.slug] || 0) + 1;
              uniqueExerciseCategories.add(cat.slug);
            }
          });
        }
      }

      // Slug → exercise_category slugs mapping for category_count badges
      const SLUG_TO_CATEGORIES: Record<string, string[]> = {
        'neck-ninja':      ['neck-shoulders', 'neck_shoulders', 'neck'],
        'wrist-whisperer': ['wrist-hand', 'wrist_hand', 'wrist'],
        'core-crusher':    ['lower-back-core', 'lower_back_core', 'core'],
        'shoulder-opener': ['shoulders', 'shoulder'],
        'hip-liberator':   ['hips', 'hip'],
        'back-defender':   ['lower-back-core', 'lower_back_core', 'back', 'core'],
        'neck-relief':     ['neck-shoulders', 'neck_shoulders', 'neck'],
        'back-to-life':    ['lower-back-core', 'lower_back_core', 'back'],
        'wrist-relief':    ['wrist-hand', 'wrist_hand', 'wrist'],
      };

      if (allBadgesResult.data) {
        for (const badge of allBadgesResult.data) {
          if (earnedIds.has(badge.id)) {
            continue;
          }

          let progress_pct = 0;

          if (badge.condition_type === 'session_count' && badge.condition_value) {
            // Total completed sessions from user_streaks
            progress_pct = Math.min(100, Math.round((total_sessions / badge.condition_value) * 100));

          } else if (badge.condition_type === 'streak_days' && badge.condition_value) {
            // Uses longest_streak (intentional: badge text says "achieve X day streak")
            progress_pct = Math.min(100, Math.round((longest_streak / badge.condition_value) * 100));

          } else if (badge.condition_type === 'category_count' && badge.condition_value) {
            // Per-category exercise count (e.g. Neck Ninja, Core Crusher)
            const categorySlugs = SLUG_TO_CATEGORIES[badge.slug] || [];
            const catCount = categorySlugs.reduce(
              (sum, slug) => sum + (categoryExerciseCounts[slug] || 0), 0
            );
            progress_pct = Math.min(100, Math.round((catCount / badge.condition_value) * 100));

          } else if (badge.condition_type === 'all_categories' && badge.condition_value) {
            // Full Body Fanatic: must exercise in all N categories
            progress_pct = Math.min(100, Math.round(
              (uniqueExerciseCategories.size / badge.condition_value) * 100
            ));

          } else if (badge.condition_type === 'custom' && badge.condition_value) {
            if (badge.slug === 'early-bird') {
              progress_pct = Math.min(100, Math.round((earlyBirdDaysCount / badge.condition_value) * 100));
            } else if (badge.slug === 'lunchtime-lifter') {
              progress_pct = Math.min(100, Math.round((lunchtimeLifterDaysCount / badge.condition_value) * 100));
            } else if (badge.slug === 'stretch-master') {
              // Any exercise counts toward stretch-master
              progress_pct = Math.min(100, Math.round((totalExercisesCompleted / badge.condition_value) * 100));
            } else if (badge.slug === 'centurion') {
              // 100 total exercises completed (same metric, different slug than session_count)
              progress_pct = Math.min(100, Math.round((totalExercisesCompleted / badge.condition_value) * 100));
            } else if (SLUG_TO_CATEGORIES[badge.slug]) {
              // Custom-typed but category-addressable (back-defender, neck-relief, etc.)
              const categorySlugs = SLUG_TO_CATEGORIES[badge.slug];
              const catCount = categorySlugs.reduce(
                (sum, slug) => sum + (categoryExerciseCounts[slug] || 0), 0
              );
              progress_pct = Math.min(100, Math.round((catCount / badge.condition_value) * 100));
            }
            // All other custom badges (team, pain-score, health-score, profile-complete, etc.)
            // remain at progress_pct = 0 — they require event-based logic not computable from sessions.
          }

          if (progress_pct > 0) {
            in_progress.push({
              id: badge.id,
              badge_id: badge.id,
              progress_pct
            });
          }
        }
      }


      return success(res, {
        earned,
        in_progress,
        total_earned: earned.length,
        total_points: streakResult.data?.total_points ?? 0,
        unnotified_count
      }, 'User badges retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
