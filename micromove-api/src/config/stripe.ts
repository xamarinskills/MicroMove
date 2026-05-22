import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn('STRIPE_SECRET_KEY is not set. Stripe functionality will fail.');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY! || 'dummy_key', {
  apiVersion: '2024-04-10' as any, // using a recent stable API version
});
