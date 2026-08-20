import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { razorpay } from '@/config/razorpay';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { strictLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/billing/razorpay/checkout:
 *   post:
 *     summary: Create a Razorpay subscription for Indian users
 *     description: Creates a Razorpay Subscription and returns key_id + subscription_id for the frontend to open the Razorpay checkout modal.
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
 *     responses:
 *       200:
 *         description: Razorpay subscription created.
 *       400:
 *         description: Validation error or plan missing Razorpay config.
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
    body('plan_id').isUUID().withMessage('Valid plan_id is required'),
    body('billing_cycle').optional().isIn(['month', 'year']),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { plan_id, billing_cycle = 'month' } = req.body;
      const userId = req.user!.id;
      const email = req.user!.email;

      // 1. Fetch subscription plan
      const { data: plan, error: planErr } = await supabaseAdmin
        .from('subscription_plans')
        .select('*')
        .eq('id', plan_id)
        .eq('is_active', true)
        .single();

      if (planErr || !plan) {
        return error(res, 'Plan not found or inactive', 404, ErrorCodes.NOT_FOUND);
      }

      // 2. Resolve the correct Razorpay plan ID
      //    razorpay_plan_id is stored in subscription_plans for recurring subscriptions.
      //    If it's not set yet, return a clear error so the admin knows to add it.
      const razorpayPlanId = billing_cycle === 'year'
        ? (plan.metadata?.razorpay_plan_id_annual ?? plan.razorpay_plan_id)
        : plan.razorpay_plan_id;

      if (!razorpayPlanId) {
        return error(
          res,
          'This plan is not yet configured for Razorpay payments. Please contact support.',
          400,
          ErrorCodes.VALIDATION_ERROR,
        );
      }

      // 3. Get or create Razorpay customer
      //    Store razorpay_customer_id on the subscriptions row after first creation.
      //    We use a contacts search to avoid creating duplicate customers.
      const { data: existingSub } = await supabaseAdmin
        .from('subscriptions')
        .select('razorpay_customer_id')
        .eq('user_id', userId)
        .eq('gateway', 'razorpay')
        .not('razorpay_customer_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      let razorpayCustomerId = existingSub?.razorpay_customer_id;

      if (!razorpayCustomerId) {
        const customer = await (razorpay.customers as any).create({
          name: email.split('@')[0],
          email: email,
          fail_existing: '0', // Don't fail if same email exists, just return existing
        });
        razorpayCustomerId = customer.id;
      }

      // 4. Create Razorpay Subscription
      const subscription = await (razorpay.subscriptions as any).create({
        plan_id: razorpayPlanId,
        customer_notify: 1,
        quantity: 1,
        total_count: billing_cycle === 'year' ? 1 : 120, // 120 months = 10 years (effectively unlimited)
        ...(plan.trial_days ? { start_at: Math.floor(Date.now() / 1000) + plan.trial_days * 86400 } : {}),
        notes: {
          user_id: userId,
          plan_id: plan_id,
          plan_name: plan.name,
        },
        customer_id: razorpayCustomerId,
      });

      logger.info('Razorpay subscription created', {
        subscriptionId: subscription.id,
        userId,
        planId: plan_id,
      });

      return success(
        res,
        {
          subscription_id: subscription.id,
          key_id: process.env.RAZORPAY_KEY_ID,
          amount: billing_cycle === 'year' ? plan.price_inr_cents * 12 : plan.price_inr_cents,
          currency: 'INR',
          plan_name: plan.name,
          customer_id: razorpayCustomerId,
        },
        'Razorpay subscription created',
      );
    } catch (err) {
      logger.error('Razorpay checkout error', { error: err });
      return next(err);
    }
  },
);

export default router;
