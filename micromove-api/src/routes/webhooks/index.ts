import { Router } from 'express';
import stripeWebhookRouter from './stripe';

/**
 * Webhooks router barrel
 *
 * Route table (relative to /webhooks):
 *   POST   /stripe   -> stripe.ts (Requires Express raw body parser)
 */
const webhooksRouter = Router();

webhooksRouter.use('/stripe', stripeWebhookRouter);

export default webhooksRouter;
