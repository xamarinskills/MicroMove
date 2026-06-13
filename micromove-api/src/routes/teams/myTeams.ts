import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/teams/my:
 *   get:
 *     summary: Get all teams the authenticated user belongs to
 *     description: Returns teams the user is a member of along with their role in each.
 *     tags:
 *       - Teams
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Teams retrieved successfully.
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
        .from('team_members')
        .select(`
          role,
          joined_at,
          teams (
            id,
            name,
            slug,
            description,
            owner_id,
            created_at
          )
        `)
        .eq('user_id', userId)
        .order('joined_at', { ascending: false });

      if (dbError) {
        logger.error('Failed to fetch user teams', { error: dbError, userId });
        return error(res, 'Failed to load your teams', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const teams = (data || []).map((row: any) => {
        const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
        return {
          ...team,
          my_role: row.role,
          joined_at: row.joined_at
        };
      });

      return success(res, { teams }, 'Your teams retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
