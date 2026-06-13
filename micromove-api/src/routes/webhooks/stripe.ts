import { Router, Request, Response, NextFunction } from 'express';
import { stripe } from '@/config/stripe';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

const router = Router();
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

/**
 * @swagger
 * /webhooks/stripe:
 *   post:
 *     summary: Stripe webhook handler
 *     description: >
 *       Receives and processes Stripe webhook events. Must use raw body middleware
 *       (not JSON) — mounted in app.ts BEFORE express.json(). Signature is verified
 *       via stripe.webhooks.constructEvent(). payment_transactions is APPEND-ONLY.
 *     tags:
 *       - Webhooks
 *     responses:
 *       200:
 *         description: Event received and processed.
 *       400:
 *         description: Invalid signature or malformed event.
 */
router.post(
  '/',
  async (req: Request, res: Response, _next: NextFunction) => {
    const rawBody = req.body;
    const sig = req.headers['stripe-signature'] as string;

    // ── SECURITY: Verify Stripe signature FIRST — reject unsigned events immediately ──
    if (!STRIPE_WEBHOOK_SECRET) {
      logger.error('STRIPE_WEBHOOK_SECRET is not configured — all webhook events rejected');
      return res.status(400).json({ error: 'Webhook not configured' });
    }

    let event;
    try {
      // req.body is a Buffer because express.raw() is mounted in app.ts for /webhooks
      event = stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      logger.error('Stripe webhook signature verification failed', { error: message });
      // Return 400 immediately — do not process unauthenticated events
      return res.status(400).json({ error: 'Webhook signature verification failed' });
    }

    try {
      switch (event.type) {
        case 'checkout.session.completed': {
          const sessionData = event.data.object as Record<string, any>;
          const { user_id, plan_id } = sessionData.metadata || {};

          if (user_id && plan_id && sessionData.subscription) {
            const { data: plan } = await supabaseAdmin
              .from('subscription_plans')
              .select('slug, name')
              .eq('id', plan_id)
              .single();

            // Upsert subscription record — idempotent on duplicate webhook delivery
            await supabaseAdmin.from('subscriptions').upsert({
              user_id,
              plan_id,
              stripe_sub_id:      sessionData.subscription,
              stripe_customer_id: sessionData.customer,
              status:             'active',
            }, { onConflict: 'user_id' });

            if (plan) {
              await supabaseAdmin.from('profiles').update({ plan: plan.slug }).eq('id', user_id);
            }
          }
          break;
        }

        case 'invoice.payment_succeeded': {
          const invoiceData = event.data.object as Record<string, any>;
          const subscriptionId = invoiceData.subscription;

          const { data: sub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, user_id')
            .eq('stripe_sub_id', subscriptionId)
            .single();

          if (sub) {
            // Sync invoice status — invoices table tracks Stripe invoice state
            const { data: localInvoice } = await supabaseAdmin
              .from('invoices')
              .upsert({
                stripe_invoice_id: invoiceData.id,
                subscription_id:   sub.id,
                user_id:           sub.user_id,
                status:            'paid',
                paid_at:           new Date().toISOString(),
                amount_cents:      invoiceData.amount_paid,
              }, { onConflict: 'stripe_invoice_id' })
              .select('id')
              .single();

            // ── APPEND-ONLY: payment_transactions — INSERT ONLY, NEVER UPDATE/DELETE ──
            await supabaseAdmin.from('payment_transactions').insert({
              user_id:               sub.user_id,
              invoice_id:            localInvoice?.id ?? null,
              stripe_transaction_id: invoiceData.payment_intent ?? invoiceData.id,
              amount_cents:          invoiceData.amount_paid,
              status:                'succeeded',
            });
          }
          break;
        }

        case 'invoice.payment_failed': {
          const invoiceFailedData = event.data.object as Record<string, any>;
          const subscriptionId = invoiceFailedData.subscription;

          const { data: sub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, user_id')
            .eq('stripe_sub_id', subscriptionId)
            .single();

          if (sub) {
            await supabaseAdmin
              .from('subscriptions')
              .update({ status: 'past_due' })
              .eq('id', sub.id);

            // Sync invoice as open (not paid)
            const { data: localInvoice } = await supabaseAdmin
              .from('invoices')
              .upsert({
                stripe_invoice_id: invoiceFailedData.id,
                subscription_id:   sub.id,
                user_id:           sub.user_id,
                status:            'open',
                amount_cents:      invoiceFailedData.amount_due,
              }, { onConflict: 'stripe_invoice_id' })
              .select('id')
              .single();

            // ── APPEND-ONLY: Record failed payment attempt in ledger ──
            await supabaseAdmin.from('payment_transactions').insert({
              user_id:               sub.user_id,
              invoice_id:            localInvoice?.id ?? null,
              stripe_transaction_id: invoiceFailedData.payment_intent ?? invoiceFailedData.id,
              amount_cents:          invoiceFailedData.amount_due,
              status:                'failed',
            });
          }
          break;
        }

        case 'customer.subscription.deleted': {
          const deletedSubData = event.data.object as Record<string, any>;
          const { data: sub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, user_id')
            .eq('stripe_sub_id', deletedSubData.id)
            .single();

          if (sub) {
            await supabaseAdmin.from('subscriptions').update({
              status:       'cancelled',
              cancelled_at: new Date().toISOString(),
            }).eq('id', sub.id);

            await supabaseAdmin.from('profiles').update({ plan: 'free' }).eq('id', sub.user_id);
          }
          break;
        }

        default:
          // Unknown events are silently acknowledged — do not log verbosely as this is expected
          break;
      }
    } catch (dbErr: unknown) {
      const message = dbErr instanceof Error ? dbErr.message : 'Unknown error';
      // Log but return 500 so Stripe retries the event
      logger.error('Failed processing webhook event', { event: event.type, error: message });
      return res.status(500).json({ error: 'Webhook handler failed — will retry' });
    }

    return res.status(200).json({ received: true });
  }
);

export default router;
