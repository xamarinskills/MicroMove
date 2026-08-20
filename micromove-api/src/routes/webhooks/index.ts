import { Router } from 'express';
import stripeWebhookRouter from './stripe';
import razorpayWebhookRouter from './razorpay';

/**
 * Webhooks router barrel
 *
 * Route table (relative to /webhooks):
 *   POST   /stripe    -> stripe.ts    (Stripe — international, raw body)
 *   POST   /razorpay  -> razorpay.ts  (Razorpay — India, raw body + HMAC SHA256)
 */
const webhooksRouter = Router();

webhooksRouter.use('/stripe',   stripeWebhookRouter);
webhooksRouter.use('/razorpay', razorpayWebhookRouter);

export default webhooksRouter;
