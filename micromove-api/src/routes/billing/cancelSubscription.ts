import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { stripe } from '@/config/stripe';
import { supabaseAnon, supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { strictLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/billing/subscription/cancel:
 *   post:
 *     summary: Cancel current subscription
 *     description: Cancels the active Stripe subscription.
 *     tags:
 *       - Billing
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               cancel_reason:
 *                 type: string
 *               cancel_immediately:
 *                 type: boolean
 *                 default: false
 *     responses:
 *       200:
 *         description: Subscription cancelled.
 *       404:
 *         description: No active subscription found.
 *       500:
 *         description: Internal server error.
 */
router.post(
  '/',
  strictLimiter,
  requireAuth,
  [
    body('cancel_reason').optional().isString(),
    body('cancel_immediately').optional().isBoolean()
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { cancel_reason: _cancel_reason, cancel_immediately = false } = req.body;
      const userId = req.user!.id;

      // Ensure joining with custom Supabase syntax
      const { data: sub, error: dbErr } = await supabaseAnon
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .in('status', ['active', 'trialing'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (dbErr || !sub || !sub.stripe_sub_id) {
        return error(res, 'No active subscription found to cancel', 404, ErrorCodes.NOT_FOUND);
      }

      if (cancel_immediately) {
         await stripe.subscriptions.cancel(sub.stripe_sub_id);
      } else {
         await stripe.subscriptions.update(sub.stripe_sub_id, {
           cancel_at_period_end: true
         });
      }

      // Update local db
      await supabaseAdmin
        .from('subscriptions')
        .update({
          cancel_at_period_end: !cancel_immediately,
          status: cancel_immediately ? 'cancelled' : sub.status,
          ...(cancel_immediately ? { cancelled_at: new Date().toISOString() } : {})
        })
        .eq('id', sub.id);

      return success(res, { cancelled: true, immediately: cancel_immediately }, 'Subscription cancelled successfully');
    } catch (err) {
      logger.error('Failed to cancel subscription', { error: err });
      return next(err);
    }
  }
);

export default router;
