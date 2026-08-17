import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { optionalAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

const planWeights: Record<string, number> = {
  free:       0,
  basic:      1,
  basic_plus: 1.5,
  pro:        2,
  pro_plus:   2.5,
  team:       3,
};

/**
 * @swagger
 * /api/exercises:
 *   get:
 *     summary: List exercises
 *     description: Retrieves a paginated list of exercises, optionally filtered by category, search text, or difficulty. Results are restricted by the requester's active plan tier.
 *     tags:
 *       - Exercises
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Category ID to filter by
 *       - in: query
 *         name: difficulty
 *         schema:
 *           type: string
 *           enum: [beginner, intermediate, advanced, all_levels]
 *         description: Difficulty level filter
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Full text search string matching
 *       - in: query
 *         name: is_featured
 *         schema:
 *           type: boolean
 *         description: Filter purely to featured metrics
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
 *         description: Successfully retrieved.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 */
router.get(
  '/',
  generalLimiter,
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // ── Query Parameters Parsing ──
      const { 
        category, 
        difficulty, 
        search, 
        is_featured,
        sortBy,
        sortOrder
      } = req.query;

      const page = Math.max(1, parseInt(req.query.page as string || '1', 10));
      const limitRaw = parseInt(req.query.limit as string || '20', 10);
      const limit = Math.min(Math.max(limitRaw, 10), 50); // clamp 10 - 50
      
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      // ── Base Select & Pagination ──
      let query = supabaseAnon
        .from('exercises')
        .select(`
          *,
          category:exercise_categories(name, icon),
          media:exercise_media(*)
        `, { count: 'exact' });

      // Apply Base Filter
      query = query.eq('is_published', true);

      // Apply Optional Filters
      if (category) {
        query = query.eq('category_id', category);
      }
      if (difficulty) {
        query = query.eq('difficulty', difficulty);
      }
      if (is_featured !== undefined) {
        query = query.eq('is_featured', is_featured === 'true');
      }
      if (search && typeof search === 'string' && search.trim() !== '') {
        const cleanSearch = search.trim();
        // Uses GIN trigram indexes on name and description for indexed OR searches
        query = query.or(`name.ilike.%${cleanSearch}%,description.ilike.%${cleanSearch}%`);
      }

      // ── Plan Requirement Enforcement ──
      const userPlan = req.user?.plan || 'free';
      const maxWeight = planWeights[userPlan] || 0;

      // Restrict results by calculating allowable plans dynamically
      const allowedPlans = Object.keys(planWeights).filter(p => planWeights[p] <= maxWeight);
      query = query.in('min_plan_required', allowedPlans);

      // Apply Sorting & Range
      const orderAsc = (sortOrder as string) === 'desc' ? false : true;
      if (sortBy === 'duration_sec') {
        query = query.order('duration_sec', { ascending: orderAsc });
      } else if (sortBy === 'difficulty') {
        query = query.order('difficulty', { ascending: orderAsc });
      } else if (sortBy === 'name') {
        query = query.order('name', { ascending: orderAsc });
      } else {
        query = query
          .order('is_featured', { ascending: false })
          .order('display_order', { ascending: true })
          .order('name', { ascending: true });
      }
      query = query.range(from, to);

      // ── Execution ──
      const { data, count, error: dbError } = await query;

      if (dbError) {
        logger.error('Failed to list exercises', { error: dbError, query: req.query });
        return error(
          res,
          'Failed to load exercises list',
          500,
          ErrorCodes.INTERNAL_ERROR
        );
      }

      // Prune down media arrays to strictly primary items to keep HTTP payload light
      const transformed = (data || []).map((ex: any) => {
         const primaryMedia = (ex.media || []).find((m: any) => m.is_primary) || (ex.media || [])[0] || null;
         return {
           ...ex,
           media: primaryMedia ? [primaryMedia] : []
         };
      });

      const totalItems = count || 0;
      const totalPages = Math.ceil(totalItems / limit);

      return success(res, {
        exercises: transformed,
        total: totalItems,
        page,
        limit,
        total_pages: totalPages
      }, 'Exercises retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
