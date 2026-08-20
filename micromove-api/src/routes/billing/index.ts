import { Router } from 'express';
import plansRouter from './plans';
import validateCouponRouter from './validateCoupon';
import checkoutRouter from './checkout';
import checkoutSuccessRouter from './checkoutSuccess';
import razorpayCheckoutRouter from './razorpayCheckout';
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
 *   POST   /checkout                -> checkout.ts  (Stripe — international)
 *   GET    /checkout/success        -> checkoutSuccess.ts  (invoice after payment)
 *   POST   /razorpay/checkout       -> razorpayCheckout.ts  (Razorpay — India)
 *   GET    /subscription            -> getSubscription.ts
 *   POST   /subscription/cancel     -> cancelSubscription.ts (gateway-aware)
 *   GET    /invoices                -> invoices.ts
 *   GET    /payment-methods         -> paymentMethods.ts
 */
const billingRouter = Router();

billingRouter.use('/plans',               plansRouter);
billingRouter.use('/validate-coupon',     validateCouponRouter);
billingRouter.use('/checkout',            checkoutRouter);
billingRouter.use('/checkout',            checkoutSuccessRouter);
billingRouter.use('/razorpay/checkout',   razorpayCheckoutRouter);
billingRouter.use('/subscription/cancel', cancelSubscriptionRouter);
billingRouter.use('/subscription',        getSubscriptionRouter);
billingRouter.use('/invoices',            invoicesRouter);
billingRouter.use('/payment-methods',     paymentMethodsRouter);

export default billingRouter;
