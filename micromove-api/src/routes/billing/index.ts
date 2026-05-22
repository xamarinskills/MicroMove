import { Router } from 'express';
import plansRouter from './plans';
import validateCouponRouter from './validateCoupon';
import checkoutRouter from './checkout';
import getSubscriptionRouter from './getSubscription';
import cancelSubscriptionRouter from './cancelSubscription';
import invoicesRouter from './invoices';
import paymentMethodsRouter from './paymentMethods';

/**
 * Billing router barrel
 *
 * Route table (relative to /api/billing):
 *   GET    /plans                   -> plans.ts
 *   GET    /validate-coupon         -> validateCoupon.ts
 *   POST   /checkout                -> checkout.ts
 *   GET    /subscription            -> getSubscription.ts
 *   POST   /subscription/cancel     -> cancelSubscription.ts
 *   GET    /invoices                -> invoices.ts
 *   GET    /payment-methods         -> paymentMethods.ts
 */
const billingRouter = Router();

billingRouter.use('/plans',               plansRouter);
billingRouter.use('/validate-coupon',     validateCouponRouter);
billingRouter.use('/checkout',            checkoutRouter);
billingRouter.use('/subscription/cancel', cancelSubscriptionRouter);
billingRouter.use('/subscription',        getSubscriptionRouter);
billingRouter.use('/invoices',            invoicesRouter);
billingRouter.use('/payment-methods',     paymentMethodsRouter);

export default billingRouter;
