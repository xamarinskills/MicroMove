import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { stripe } from '@/config/stripe';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { strictLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/billing/checkout:
 *   post:
 *     summary: Create a Stripe checkout session
 *     description: Initializes a subscription checkout session and returns the Stripe checkout URL.
 *     tags:
 *       - Billing
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - plan_id
 *             properties:
 *               plan_id:
 *                 type: string
 *                 format: uuid
 *               billing_cycle:
 *                 type: string
 *                 enum: [month, year]
 *               coupon_code:
 *                 type: string
 *     responses:
 *       200:
 *         description: Checkout URL generated.
 *       400:
 *         description: Validation error.
 *       404:
 *         description: Plan not found.
 *       500:
 *         description: Internal server error.
 */
router.post(
  '/',
  strictLimiter,
  requireAuth,
  [
    body('plan_id').optional().isUUID().withMessage('plan_id must be a UUID'),
    body('plan_slug').optional().isString().withMessage('plan_slug must be a string'),
    body('billing_cycle').optional().isIn(['month', 'year']),
    body('coupon_code').optional().isString()
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { plan_id, plan_slug, billing_cycle: _billing_cycle = 'month', coupon_code: _coupon_code } = req.body;
      const userId = req.user!.id;
      const email = req.user!.email;

      if (!plan_id && !plan_slug) {
        return error(res, 'Either plan_id or plan_slug is required', 400, ErrorCodes.VALIDATION_ERROR);
      }

      // 1. Fetch subscription_plan by UUID or slug
      let planQuery = supabaseAdmin
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true);

      if (plan_id) {
        planQuery = planQuery.eq('id', plan_id);
      } else {
        planQuery = planQuery.eq('slug', plan_slug);
      }

      const { data: plan, error: planErr } = await planQuery.single();

      if (planErr || !plan) {
        return error(res, 'Plan not found or inactive', 404, ErrorCodes.NOT_FOUND);
      }

      // Normally, you'd extract stripe_price_id. In a multi-currency/interval setup, 
      // there might be JSON mapping intervals to price IDs. We assume plan.stripe_price_id exists.
      const stripePriceId = plan.stripe_price_id;
      if (!stripePriceId) {
         return error(res, 'Plan is missing Stripe Price configuration', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // 2. Retrieve or create Stripe customer for user
      // First, check if profiles has a stripe_customer_id
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('stripe_customer_id')
        .eq('id', userId)
        .single();

      let stripeCustomerId = profile?.stripe_customer_id;

      if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
          email: email,
          metadata: { user_id: userId }
        });
        stripeCustomerId = customer.id;

        // Save back to DB
        await supabaseAdmin
          .from('profiles')
          .update({ stripe_customer_id: stripeCustomerId })
          .eq('id', userId);
      }

      // let stripeCouponId: string | undefined = undefined;
      // You might map `coupon_code` to a Stripe coupon ID here if strictly using Stripe coupons.
      // Often, developers let Stripe handle the code at checkout.

      const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

      // 3. Create Stripe Checkout Session
      const sessionParams: any = {
        customer: stripeCustomerId,
        mode: 'subscription',
        line_items: [
          {
            price: stripePriceId,
            quantity: 1
          }
        ],
        success_url: `${FRONTEND_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${FRONTEND_URL}/pricing`,
        metadata: {
          user_id: userId,
          plan_id: plan.id,
          plan_slug: plan.slug
        }
      };

      if (plan.trial_days) {
         sessionParams.subscription_data = {
            trial_period_days: plan.trial_days
         };
      }

      const session = await stripe.checkout.sessions.create(sessionParams);

      return success(res, { checkout_url: session.url }, 'Checkout session created');
    } catch (err) {
      logger.error('Stripe checkout error', { error: err });
      return next(err);
    }
  }
);

export default router;
