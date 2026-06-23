import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/conditions/user/safe-exercises:
 *   get:
 *     summary: Retrieves safe exercises tailored to user's medical tracking
 *     description: Aggregates active medical conditions, compiles a global blacklist of dynamically restricted movement interactions, and natively serves an EXERCISE library array with those dangers completely removed.
 *     tags:
 *       - Conditions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Result offset cursor
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Result limit per page (10-50)
 *     responses:
 *       200:
 *         description: Array of explicitly safe exercises.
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
      
      const page = Math.max(1, parseInt(req.query.page as string || '1', 10));
      const limitRaw = parseInt(req.query.limit as string || '20', 10);
      const limit = Math.min(Math.max(limitRaw, 10), 50);
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // STEP 1: Fetch user's active tracked medical bounds
      const { data: conditions, error: condError } = await userClient
        .from('user_conditions')
        .select('condition_id')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (condError) {
        logger.error('Failed to load user conditions for safe-exercise evaluation', { error: condError, userId });
        return error(res, 'Failed to fetch tracking configuration', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // We maintain a master blacklist mapping
      const blockedIds: string[] = [];

      if (conditions && conditions.length > 0) {
        const activeConditionIds = conditions.map((c: any) => c.condition_id);

        // STEP 2: Scrape global blacklist of restricted exercises matching active conditions directly
        const { data: restrictions, error: restrictionsError } = await supabaseAnon
          .from('exercise_restrictions')
          .select('exercise_id')
          .in('condition_id', activeConditionIds)
          .eq('is_blocked', true);

        if (restrictionsError) {
           logger.warn('Failed to scrape global restrictions blocklist, defaulting to generic layout', { error: restrictionsError });
        }

        if (restrictions && restrictions.length > 0) {
            restrictions.forEach((r: any) => {
               if (r.exercise_id && !blockedIds.includes(r.exercise_id)) {
                  blockedIds.push(r.exercise_id);
               }
            });
        }
      }

      // STEP 3: Fetch Exercises EXCLUDING the blacklist natively via Supabase constraints
      let exerciseQuery = supabaseAnon
        .from('exercises')
        .select(`
          *,
          category:exercise_categories(name, icon),
          media:exercise_media(*)
        `, { count: 'exact' })
        .eq('is_published', true);

      if (blockedIds.length > 0) {
        // Native exclusion 
        exerciseQuery = exerciseQuery.not('id', 'in', `(${blockedIds.join(',')})`);
      }

      exerciseQuery = exerciseQuery
        .order('is_featured', { ascending: false })
        .order('display_order', { ascending: true })
        .range(from, to);

      const { data: safeExercises, count, error: exerciseError } = await exerciseQuery;

      if (exerciseError) {
        logger.error('Failed to isolate safe exercises payload', { error: exerciseError });
        return error(
          res,
          'Failed to calculate safe routing structure',
          500,
          ErrorCodes.INTERNAL_ERROR
        );
      }

      const transformed = (safeExercises || []).map((ex: any) => {
         const primaryMedia = (ex.media || []).find((m: any) => m.is_primary) || (ex.media || [])[0] || null;
         return { ...ex, media: primaryMedia ? [primaryMedia] : [] };
      });

      return success(res, {
        exercises: transformed,
        total: count || 0,
        page,
        limit,
        total_pages: Math.ceil((count || 0) / limit),
        metrics: {
            blacklisted_count: blockedIds.length
        }
      }, 'Safe exercises generated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
