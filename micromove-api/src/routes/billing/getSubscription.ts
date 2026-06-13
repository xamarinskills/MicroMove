import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';

const router = Router();

/**
 * @swagger
 * /api/billing/subscription:
 *   get:
 *     summary: Get current subscription
 *     description: Returns the user's active subscription joined with plan details.
 *     tags:
 *       - Billing
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current subscription details.
 *       404:
 *         description: No active subscription found.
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

      // Ensure joining with custom Supabase syntax
      const { data, error: dbErr } = await supabaseAnon
        .from('subscriptions')
        .select(`
          *,
          subscription_plans:plan_id (
             name,
             slug,
             price_cents,
             interval,
             features
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (dbErr) {
        return error(res, 'Failed to fetch subscription', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const subscription = data;
      
      if (!subscription) {
         return success(res, { subscription: null }, 'No active subscription');
      }

      if (Array.isArray(subscription.subscription_plans)) {
         subscription.subscription_plans = subscription.subscription_plans[0];
      }

      return success(res, { subscription }, 'Subscription retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
