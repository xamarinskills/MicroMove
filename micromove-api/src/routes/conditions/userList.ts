import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/conditions/user:
 *   get:
 *     summary: List user's active tracked conditions
 *     description: Retrieves all active medical conditions that the authenticated caller has marked into their profile tracking.
 *     tags:
 *       - Conditions
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved.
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

      const { data, error: dbError } = await userClient
        .from('user_conditions')
        .select(`
          id,
          severity,
          notes,
          onset_date,
          created_at,
          conditions (
            id,
            name,
            icon,
            body_region
          )
        `)
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (dbError) {
        logger.error('Failed to load user conditions', { error: dbError, userId });
        return error(
          res,
          'Failed to load tracked conditions',
          500,
          ErrorCodes.INTERNAL_ERROR
        );
      }

      // Flatten structure slightly
      const transformed = (data || []).map((uc: any) => ({
        id: uc.id,
        severity: uc.severity,
        notes: uc.notes,
        onset_date: uc.onset_date,
        tracked_at: uc.created_at,
        condition: Array.isArray(uc.conditions) ? uc.conditions[0] : uc.conditions
      }));

      return success(res, { tracked_conditions: transformed }, 'User conditions loaded successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
