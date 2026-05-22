import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/billing/plans:
 *   get:
 *     summary: List available subscription plans
 *     description: Returns all active public subscription plans ordered by price asc.
 *     tags:
 *       - Billing
 *     responses:
 *       200:
 *         description: List of active subscription plans.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const { data, error: dbErr } = await supabaseAnon
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true)
        .eq('is_public', true)
        .order('price_cents', { ascending: true });

      if (dbErr) {
        logger.error('Failed to fetch subscription plans', { error: dbErr });
        return error(res, 'Failed to fetch subscription plans', 500, ErrorCodes.INTERNAL_ERROR);
      }

      res.setHeader('Cache-Control', 'public, max-age=3600');
      
      const plans = (data || []).map((p: any) => ({
         id: p.id,
         name: p.name,
         slug: p.slug,
         price_cents: p.price_cents,
         interval: p.interval,
         trial_days: p.trial_days,
         features: p.features || []
      }));

      return success(res, { plans }, 'Subscription plans retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
