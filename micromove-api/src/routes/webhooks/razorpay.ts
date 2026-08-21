import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

const router = Router();
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET;

/**
 * @swagger
 * /webhooks/razorpay:
 *   post:
 *     summary: Razorpay webhook handler
 *     description: >
 *       Receives and processes Razorpay webhook events. Must use raw body middleware
 *       (not JSON) — mounted in app.ts BEFORE express.json(). Signature is verified
 *       via HMAC SHA256 using RAZORPAY_WEBHOOK_SECRET. payment_transactions is APPEND-ONLY.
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
    const rawBody = req.body as Buffer;
    const razorpaySignature = req.headers['x-razorpay-signature'] as string;

    // ── SECURITY: Verify Razorpay HMAC signature FIRST ──────────────────────
    if (!RAZORPAY_WEBHOOK_SECRET) {
      logger.error('RAZORPAY_WEBHOOK_SECRET is not configured — all webhook events rejected');
      return res.status(400).json({ error: 'Webhook not configured' });
    }

    if (!razorpaySignature) {
      logger.warn('Razorpay webhook missing signature header');
      return res.status(400).json({ error: 'Missing signature' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    const signaturesMatch = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'hex'),
      Buffer.from(razorpaySignature, 'hex'),
    );

    if (!signaturesMatch) {
      logger.error('Razorpay webhook signature verification failed');
      return res.status(400).json({ error: 'Webhook signature verification failed' });
    }

    // ── Parse the raw body to JSON ───────────────────────────────────────────
    let event: Record<string, any>;
    try {
      event = JSON.parse(rawBody.toString('utf8'));
    } catch {
      logger.error('Failed to parse Razorpay webhook body');
      return res.status(400).json({ error: 'Invalid JSON body' });
    }

    const eventType: string = event.event || '';
    const payload = event.payload || {};

    logger.info('Razorpay webhook received', { event: eventType });

    try {
      switch (eventType) {
        // ── Subscription activated (user completed checkout + first payment) ──
        case 'subscription.activated': {
          const sub = payload.subscription?.entity as Record<string, any>;
          if (!sub) break;

          const { user_id, plan_id } = sub.notes || {};
          if (!user_id || !plan_id) {
            logger.warn('Razorpay subscription.activated missing notes.user_id or notes.plan_id', {
              subId: sub.id,
            });
            break;
          }

          const { data: plan } = await supabaseAdmin
            .from('subscription_plans')
            .select('slug, name')
            .eq('id', plan_id)
            .single();

          // Upsert subscription — idempotent on duplicate webhook delivery
          await supabaseAdmin.from('subscriptions').upsert({
            user_id,
            plan_id,
            gateway:               'razorpay',
            razorpay_sub_id:       sub.id,
            razorpay_customer_id:  sub.customer_id,
            status:                'active',
            current_period_start:  new Date(sub.current_start * 1000).toISOString(),
            current_period_end:    new Date(sub.current_end * 1000).toISOString(),
          }, { onConflict: 'user_id' });

          if (plan) {
            await supabaseAdmin.from('profiles').update({ plan: plan.slug }).eq('id', user_id);
          }

          logger.info('Razorpay subscription activated', { userId: user_id, subId: sub.id });
          break;
        }

        // ── Subscription charged (recurring payment succeeded) ─────────────
        case 'subscription.charged': {
          const sub = payload.subscription?.entity as Record<string, any>;
          const payment = payload.payment?.entity as Record<string, any>;
          if (!sub || !payment) break;

          const { data: localSub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, user_id')
            .eq('razorpay_sub_id', sub.id)
            .single();

          if (localSub) {
            // Refresh period dates
            await supabaseAdmin.from('subscriptions').update({
              status:               'active',
              current_period_start: new Date(sub.current_start * 1000).toISOString(),
              current_period_end:   new Date(sub.current_end * 1000).toISOString(),
            }).eq('id', localSub.id);

            // ── IDEMPOTENT: payment_transactions ──
            // stripe_event_id stores the Razorpay payment ID here — same dedup column, both gateways.
            await supabaseAdmin.from('payment_transactions').upsert({
              user_id:               localSub.user_id,
              subscription_id:       localSub.id,
              stripe_transaction_id: payment.id,
              amount_cents:          payment.amount,
              currency:              (payment.currency ?? 'inr').substring(0, 3),
              status:                'succeeded',
              stripe_event_id:       `rzp_${payment.id}`,
              stripe_event_data: {
                gateway:       'razorpay',
                payment_id:    payment.id,
                subscription_id: sub.id,
                method:        payment.method ?? null,
              },
            }, { onConflict: 'stripe_event_id', ignoreDuplicates: true });
          }
          break;
        }

        // ── Subscription cancelled ─────────────────────────────────────────
        case 'subscription.cancelled': {
          const sub = payload.subscription?.entity as Record<string, any>;
          if (!sub) break;

          const { data: localSub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, user_id')
            .eq('razorpay_sub_id', sub.id)
            .single();

          if (localSub) {
            await supabaseAdmin.from('subscriptions').update({
              status:       'cancelled',
              cancelled_at: new Date().toISOString(),
            }).eq('id', localSub.id);

            await supabaseAdmin.from('profiles').update({ plan: 'free' }).eq('id', localSub.user_id);
          }
          break;
        }

        // ── Payment failed ─────────────────────────────────────────────────
        case 'payment.failed': {
          const payment = payload.payment?.entity as Record<string, any>;
          if (!payment) break;

          // Look up the subscription linked to this payment
          const razorpaySubId = payment.subscription_id;
          if (!razorpaySubId) break;

          const { data: localSub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, user_id')
            .eq('razorpay_sub_id', razorpaySubId)
            .single();

          if (localSub) {
            await supabaseAdmin.from('subscriptions').update({
              status: 'past_due',
            }).eq('id', localSub.id);

            // ── IDEMPOTENT: record failed attempt in ledger ──
            await supabaseAdmin.from('payment_transactions').upsert({
              user_id:               localSub.user_id,
              subscription_id:       localSub.id,
              stripe_transaction_id: payment.id,
              amount_cents:          payment.amount,
              currency:              (payment.currency ?? 'inr').substring(0, 3),
              status:                'failed',
              failure_reason:        payment.error_reason ?? payment.error_description ?? null,
              stripe_event_id:       `rzp_fail_${payment.id}`,
              stripe_event_data: {
                gateway:        'razorpay',
                payment_id:     payment.id,
                error_code:     payment.error_code ?? null,
                error_reason:   payment.error_reason ?? null,
              },
            }, { onConflict: 'stripe_event_id', ignoreDuplicates: true });
          }
          break;
        }

        default:
          // Unknown events are silently acknowledged
          break;
      }
    } catch (dbErr: unknown) {
      const message = dbErr instanceof Error ? dbErr.message : 'Unknown error';
      logger.error('Failed processing Razorpay webhook event', { event: eventType, error: message });
      // Return 500 so Razorpay retries
      return res.status(500).json({ error: 'Webhook handler failed — will retry' });
    }

    return res.status(200).json({ received: true });
  },
);

export default router;
