import { Router, Request, Response, NextFunction } from 'express';
import { stripe } from '@/config/stripe';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/billing/checkout/success:
 *   get:
 *     summary: Get invoice details for a completed Stripe checkout session
 *     description: >
 *       Called by the frontend after Stripe redirects to /billing/success?session_id=xxx.
 *       Returns the invoice record stored in our DB (with hosted_invoice_url, pdf_url, etc.).
 *       Falls back to fetching directly from Stripe if the webhook hasn't fired yet.
 *     tags:
 *       - Billing
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: session_id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Invoice details.
 *       400:
 *         description: Missing session_id.
 *       404:
 *         description: Session not found.
 */
router.get(
  '/success',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { session_id } = req.query;
      const userId = req.user!.id;

      if (!session_id || typeof session_id !== 'string') {
        return error(res, 'session_id is required', 400, ErrorCodes.VALIDATION_ERROR);
      }

      // 1. Retrieve the Stripe checkout session to get subscription/invoice ID
      const session = await stripe.checkout.sessions.retrieve(session_id, {
        expand: ['subscription', 'invoice'],
      }) as any;

      if (!session) {
        return error(res, 'Checkout session not found', 404, ErrorCodes.NOT_FOUND);
      }

      // Security: verify the session belongs to this user via metadata
      if (session.metadata?.user_id && session.metadata.user_id !== userId) {
        return error(res, 'Access denied', 403, ErrorCodes.FORBIDDEN);
      }

      // 2. Try to get the invoice from our DB first (written by webhook)
      const stripeInvoiceId = typeof session.invoice === 'string'
        ? session.invoice
        : session.invoice?.id;

      let dbInvoice = null;
      if (stripeInvoiceId) {
        const { data } = await supabaseAdmin
          .from('invoices')
          .select('*')
          .eq('stripe_invoice_id', stripeInvoiceId)
          .eq('user_id', userId)
          .single();
        dbInvoice = data;
      }

      // 3. Get plan details from our DB
      const { data: sub } = await supabaseAdmin
        .from('subscriptions')
        .select(`
          id, status, gateway, stripe_sub_id,
          current_period_start, current_period_end, trial_end,
          subscription_plans ( id, name, slug, price_cents, interval )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // 4. Build the response — use DB invoice if available, fallback to Stripe session data
      const stripeInvoiceObj = typeof session.invoice === 'object' ? session.invoice : null;

      const invoiceData = {
        // Identity
        invoice_number:      dbInvoice?.number ?? stripeInvoiceObj?.number ?? null,
        stripe_invoice_id:   stripeInvoiceId ?? null,
        stripe_session_id:   session_id,

        // URLs
        hosted_invoice_url:  dbInvoice?.hosted_invoice_url ?? stripeInvoiceObj?.hosted_invoice_url ?? null,
        invoice_pdf_url:     dbInvoice?.invoice_pdf_url ?? stripeInvoiceObj?.invoice_pdf ?? null,

        // Amounts
        amount_paid_cents:   dbInvoice?.amount_paid_cents ?? stripeInvoiceObj?.amount_paid ?? 0,
        total_cents:         dbInvoice?.total_cents ?? stripeInvoiceObj?.total ?? 0,
        subtotal_cents:      dbInvoice?.subtotal_cents ?? stripeInvoiceObj?.subtotal ?? 0,
        discount_cents:      dbInvoice?.discount_cents ?? 0,
        tax_cents:           dbInvoice?.tax_cents ?? stripeInvoiceObj?.tax ?? 0,
        currency:            dbInvoice?.currency ?? (stripeInvoiceObj?.currency ?? 'usd').toUpperCase(),

        // Dates
        paid_at:             dbInvoice?.paid_at ?? stripeInvoiceObj?.status_transitions?.paid_at
                               ? new Date((stripeInvoiceObj.status_transitions.paid_at) * 1000).toISOString()
                               : new Date().toISOString(),
        period_start:        dbInvoice?.period_start ?? null,
        period_end:          dbInvoice?.period_end ?? null,

        // Status
        status:              dbInvoice?.status ?? 'paid',

        // Plan info
        plan: sub?.subscription_plans ? {
          name:       (sub.subscription_plans as any).name,
          slug:       (sub.subscription_plans as any).slug,
          price_cents:(sub.subscription_plans as any).price_cents,
          interval:   (sub.subscription_plans as any).interval,
        } : null,

        // Subscription
        subscription: sub ? {
          id:                   sub.id,
          status:               sub.status,
          gateway:              sub.gateway,
          current_period_end:   sub.current_period_end,
          trial_end:            sub.trial_end,
        } : null,

        // Customer
        customer_email: session.customer_details?.email ?? req.user!.email ?? null,
        customer_name:  session.customer_details?.name ?? null,
      };

      logger.info('Checkout success data served', { session_id, user_id: userId });
      return success(res, invoiceData, 'Checkout details retrieved');
    } catch (err) {
      logger.error('Failed to retrieve checkout success data', { error: err });
      return next(err);
    }
  }
);

export default router;
