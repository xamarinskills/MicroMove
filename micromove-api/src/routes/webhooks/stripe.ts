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
      return res.status(400).json({ error: 'Webhook signature verification failed' });
    }

    logger.info('Stripe webhook received', { type: event.type, id: event.id });

    try {
      switch (event.type) {

        // ─────────────────────────────────────────────────────────────────────
        // CHECKOUT COMPLETED — create/upsert subscription record
        // ─────────────────────────────────────────────────────────────────────
        case 'checkout.session.completed': {
          const session = event.data.object as Record<string, any>;
          const { user_id, plan_id } = session.metadata || {};

          if (!user_id || !session.subscription) {
            logger.warn('checkout.session.completed missing user_id or subscription', { session_id: session.id });
            break;
          }

          // Fetch the full subscription from Stripe so we have period dates
          // Cast to any — Stripe SDK wraps in Response<Subscription> but runtime is plain object
          const stripeSub = await stripe.subscriptions.retrieve(session.subscription as string) as any;

          const { data: plan } = plan_id
            ? await supabaseAdmin.from('subscription_plans').select('id, slug, name').eq('id', plan_id).single()
            : { data: null };

          // Upsert subscription — idempotent on duplicate webhook delivery
          await supabaseAdmin.from('subscriptions').upsert({
            user_id,
            plan_id:              plan?.id ?? null,
            stripe_sub_id:        session.subscription,
            stripe_customer_id:   session.customer,
            gateway:              'stripe',
            status:               stripeSub.status === 'trialing' ? 'trialing' : 'active',
            current_period_start: new Date((stripeSub.current_period_start as number) * 1000).toISOString(),
            current_period_end:   new Date((stripeSub.current_period_end as number) * 1000).toISOString(),
            trial_end:            stripeSub.trial_end
              ? new Date((stripeSub.trial_end as number) * 1000).toISOString()
              : null,
            cancel_at_period_end: stripeSub.cancel_at_period_end,
            metadata:             { stripe_checkout_session: session.id },
          }, { onConflict: 'stripe_sub_id' });

          // Update profile plan slug
          if (plan?.slug) {
            await supabaseAdmin.from('profiles').update({ plan: plan.slug }).eq('id', user_id);
          }

          logger.info('Subscription created from checkout', { user_id, stripe_sub_id: session.subscription });
          break;
        }

        // ─────────────────────────────────────────────────────────────────────
        // INVOICE PAID — store full invoice + payment transaction
        // ─────────────────────────────────────────────────────────────────────
        case 'invoice.payment_succeeded': {
          const inv = event.data.object as Record<string, any>;

          const { data: sub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, user_id')
            .eq('stripe_sub_id', inv.subscription)
            .single();

          if (!sub) {
            logger.warn('invoice.payment_succeeded: no matching subscription', { stripe_sub_id: inv.subscription });
            break;
          }

          // Upsert invoice with ALL Stripe invoice fields including hosted URL + PDF
          const { data: localInvoice } = await supabaseAdmin
            .from('invoices')
            .upsert({
              stripe_invoice_id:  inv.id,
              subscription_id:    sub.id,
              user_id:            sub.user_id,
              status:             'paid',
              number:             inv.number ?? null,                   // e.g. "PD8K7XYZ-0001"
              currency:           (inv.currency ?? 'usd').substring(0, 3).toUpperCase(),
              subtotal_cents:     inv.subtotal ?? 0,
              discount_cents:     inv.discount ? (inv.total_discount_amounts?.[0]?.amount ?? 0) : 0,
              tax_cents:          inv.tax ?? 0,
              total_cents:        inv.total ?? 0,
              amount_paid_cents:  inv.amount_paid ?? 0,
              amount_due_cents:   inv.amount_due ?? 0,
              period_start:       inv.period_start
                ? new Date(inv.period_start * 1000).toISOString() : null,
              period_end:         inv.period_end
                ? new Date(inv.period_end * 1000).toISOString() : null,
              due_date:           inv.due_date
                ? new Date(inv.due_date * 1000).toISOString().split('T')[0] : null,
              paid_at:            inv.status_transitions?.paid_at
                ? new Date(inv.status_transitions.paid_at * 1000).toISOString()
                : new Date().toISOString(),
              hosted_invoice_url: inv.hosted_invoice_url ?? null,      // 🔗 Stripe-hosted page
              invoice_pdf_url:    inv.invoice_pdf ?? null,              // 📄 PDF download URL
              metadata: {
                billing_reason:   inv.billing_reason ?? null,           // e.g. "subscription_create"
                stripe_charge_id: inv.charge ?? null,
                stripe_pi_id:     inv.payment_intent ?? null,
                customer_email:   inv.customer_email ?? null,
                customer_name:    inv.customer_name ?? null,
              },
            }, { onConflict: 'stripe_invoice_id' })
            .select('id')
            .single();

          // ── IDEMPOTENT: payment_transactions ledger ──
          // stripe_event_id is a UNIQUE column — replayed events are silently skipped.
          await supabaseAdmin.from('payment_transactions').upsert({
            user_id:          sub.user_id,
            subscription_id:  sub.id,
            invoice_id:       localInvoice?.id ?? null,
            status:           'succeeded',
            amount_cents:     inv.amount_paid ?? 0,
            currency:         (inv.currency ?? 'usd').substring(0, 3),
            stripe_charge_id: inv.charge ?? null,
            stripe_pi_id:     inv.payment_intent ?? null,
            stripe_event_id:  event.id,
            stripe_event_data: {
              event_id:         event.id,
              invoice_id:       inv.id,
              invoice_number:   inv.number,
              hosted_url:       inv.hosted_invoice_url,
              pdf_url:          inv.invoice_pdf,
              billing_reason:   inv.billing_reason,
              customer_email:   inv.customer_email,
            },
          }, { onConflict: 'stripe_event_id', ignoreDuplicates: true });

          // Sync subscription status to active after successful payment
          await supabaseAdmin
            .from('subscriptions')
            .update({
              status: 'active',
              current_period_start: inv.period_start
                ? new Date(inv.period_start * 1000).toISOString() : undefined,
              current_period_end: inv.period_end
                ? new Date(inv.period_end * 1000).toISOString() : undefined,
            })
            .eq('id', sub.id);

          logger.info('Invoice paid & stored', {
            invoice_id: inv.id,
            invoice_number: inv.number,
            amount: inv.amount_paid,
            hosted_url: inv.hosted_invoice_url,
          });
          break;
        }

        // ─────────────────────────────────────────────────────────────────────
        // INVOICE FAILED — mark past_due and store failed transaction
        // ─────────────────────────────────────────────────────────────────────
        case 'invoice.payment_failed': {
          const inv = event.data.object as Record<string, any>;

          const { data: sub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, user_id')
            .eq('stripe_sub_id', inv.subscription)
            .single();

          if (!sub) break;

          await supabaseAdmin
            .from('subscriptions')
            .update({ status: 'past_due' })
            .eq('id', sub.id);

          // Store failed invoice with full data
          const { data: localInvoice } = await supabaseAdmin
            .from('invoices')
            .upsert({
              stripe_invoice_id:  inv.id,
              subscription_id:    sub.id,
              user_id:            sub.user_id,
              status:             'open',
              number:             inv.number ?? null,
              currency:           (inv.currency ?? 'usd').substring(0, 3).toUpperCase(),
              subtotal_cents:     inv.subtotal ?? 0,
              discount_cents:     0,
              tax_cents:          inv.tax ?? 0,
              total_cents:        inv.total ?? 0,
              amount_paid_cents:  0,
              amount_due_cents:   inv.amount_due ?? 0,
              period_start:       inv.period_start
                ? new Date(inv.period_start * 1000).toISOString() : null,
              period_end:         inv.period_end
                ? new Date(inv.period_end * 1000).toISOString() : null,
              hosted_invoice_url: inv.hosted_invoice_url ?? null,
              invoice_pdf_url:    inv.invoice_pdf ?? null,
              metadata: {
                billing_reason:   inv.billing_reason ?? null,
                failure_reason:   inv.last_payment_error?.message ?? null,
                stripe_charge_id: inv.charge ?? null,
                customer_email:   inv.customer_email ?? null,
              },
            }, { onConflict: 'stripe_invoice_id' })
            .select('id')
            .single();

          // ── IDEMPOTENT: Record failed payment ──
          // stripe_event_id is a UNIQUE column — replayed events are silently skipped.
          await supabaseAdmin.from('payment_transactions').upsert({
            user_id:          sub.user_id,
            subscription_id:  sub.id,
            invoice_id:       localInvoice?.id ?? null,
            status:           'failed',
            amount_cents:     inv.amount_due ?? 0,
            currency:         (inv.currency ?? 'usd').substring(0, 3),
            stripe_charge_id: inv.charge ?? null,
            stripe_pi_id:     inv.payment_intent ?? null,
            failure_reason:   inv.last_payment_error?.message ?? null,
            stripe_event_id:  event.id,
            stripe_event_data: {
              event_id:       event.id,
              invoice_id:     inv.id,
              invoice_number: inv.number,
              hosted_url:     inv.hosted_invoice_url,
              failure_code:   inv.last_payment_error?.code ?? null,
            },
          }, { onConflict: 'stripe_event_id', ignoreDuplicates: true });

          logger.info('Invoice payment failed & stored', { invoice_id: inv.id, sub_id: sub.id });
          break;
        }

        // ─────────────────────────────────────────────────────────────────────
        // SUBSCRIPTION UPDATED — sync period dates and status changes
        // ─────────────────────────────────────────────────────────────────────
        case 'customer.subscription.updated': {
          const stripeSub = event.data.object as Record<string, any>;

          await supabaseAdmin
            .from('subscriptions')
            .update({
              status:               stripeSub.status,
              current_period_start: new Date(stripeSub.current_period_start * 1000).toISOString(),
              current_period_end:   new Date(stripeSub.current_period_end * 1000).toISOString(),
              trial_end:            stripeSub.trial_end
                ? new Date(stripeSub.trial_end * 1000).toISOString() : null,
              cancel_at_period_end: stripeSub.cancel_at_period_end,
              cancel_at:            stripeSub.cancel_at
                ? new Date(stripeSub.cancel_at * 1000).toISOString() : null,
            })
            .eq('stripe_sub_id', stripeSub.id);

          logger.info('Subscription updated', { stripe_sub_id: stripeSub.id, status: stripeSub.status });
          break;
        }

        // ─────────────────────────────────────────────────────────────────────
        // SUBSCRIPTION CANCELLED — mark cancelled in DB and reset profile plan
        // ─────────────────────────────────────────────────────────────────────
        case 'customer.subscription.deleted': {
          const deletedSub = event.data.object as Record<string, any>;

          const { data: sub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, user_id')
            .eq('stripe_sub_id', deletedSub.id)
            .single();

          if (sub) {
            await supabaseAdmin.from('subscriptions').update({
              status:       'cancelled',
              cancelled_at: new Date().toISOString(),
            }).eq('id', sub.id);

            await supabaseAdmin.from('profiles').update({ plan: 'free' }).eq('id', sub.user_id);
            logger.info('Subscription cancelled', { stripe_sub_id: deletedSub.id, user_id: sub.user_id });
          }
          break;
        }

        default:
          // Unknown events silently acknowledged — Stripe requires a 200 response
          break;
      }
    } catch (dbErr: unknown) {
      const message = dbErr instanceof Error ? dbErr.message : 'Unknown error';
      // Return 500 so Stripe automatically retries the event
      logger.error('Webhook handler failed', { event: event.type, error: message });
      return res.status(500).json({ error: 'Webhook handler failed — will retry' });
    }

    return res.status(200).json({ received: true });
  }
);

export default router;
