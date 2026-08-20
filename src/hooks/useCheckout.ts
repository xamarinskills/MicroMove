/**
 * useCheckout.ts
 *
 * Abstracts the payment gateway selection:
 *   - Indian users (Asia/Kolkata timezone) → Razorpay modal (UPI / Indian Cards)
 *   - International users → Stripe Checkout redirect
 *
 * The hook sends the plan SLUG to the backend, which looks up the correct
 * stripe_price_id / razorpay_plan_id from the subscription_plans table.
 *
 * Usage:
 *   const { startCheckout, isLoading, checkoutError } = useCheckout();
 *   startCheckout({ planSlug: 'pro_monthly', billingCycle: 'month' });
 */
import { useState, useCallback } from 'react';
import { api } from '../lib/api.js';

/**
 * Maps the Pricing page's `plan.id` values to the DB slug used in subscription_plans.
 * Pricing.tsx uses: 'free' | 'basic' | 'basic_plus' | 'pro'
 * DB slugs are:      'free' | 'basic' | 'basic_plus' | 'pro_monthly' | 'pro_annual'
 */
function resolveDbSlug(planId: string, billingCycle: 'month' | 'year'): string {
  const slugMap: Record<string, { month: string; year: string }> = {
    free:       { month: 'free',        year: 'free' },
    basic:      { month: 'basic',       year: 'basic_annual' },
    basic_plus: { month: 'basic_plus',  year: 'basic_plus_annual' },
    pro:        { month: 'pro_monthly', year: 'pro_annual' },
  };
  return slugMap[planId]?.[billingCycle] ?? planId;
}

/** Returns true if the user's local timezone is India */
function isIndianUser(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta';
  } catch {
    return false;
  }
}

/** Dynamically load the Razorpay.js checkout script */
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface CheckoutOptions {
  /** plan.id from Pricing.tsx: 'basic' | 'basic_plus' | 'pro' */
  planSlug: string;
  billingCycle?: 'month' | 'year';
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function useCheckout() {
  const [isLoading, setIsLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const india = isIndianUser();

  const startCheckout = useCallback(async (options: CheckoutOptions) => {
    const { planSlug, billingCycle = 'month', onSuccess, onCancel } = options;

    setIsLoading(true);
    setCheckoutError(null);

    try {
      const dbSlug = resolveDbSlug(planSlug, billingCycle);

      if (india) {
        // ── RAZORPAY FLOW (Indian users) ──────────────────────────────────
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          throw new Error('Failed to load Razorpay. Check your internet connection.');
        }

        const data = await api.post('/api/billing/razorpay/checkout', {
          plan_slug: dbSlug,
          billing_cycle: billingCycle,
        });

        const rzpOptions = {
          key: data.key_id,
          subscription_id: data.subscription_id,
          name: 'MicroMove',
          description: `${data.plan_name ?? planSlug} Plan`,
          image: '/logo-square.png',
          currency: 'INR',
          prefill: { email: data.customer_email || '' },
          theme: { color: '#c8fa5f' },
          handler: () => {
            onSuccess?.();
            window.location.href = '/billing/success?gateway=razorpay';
          },
          modal: {
            ondismiss: () => {
              onCancel?.();
              setIsLoading(false);
            },
          },
        };

        const rzp = new (window as any).Razorpay(rzpOptions);
        rzp.open();
        // isLoading cleared by modal dismiss or success redirect

      } else {
        // ── STRIPE FLOW (International users) ─────────────────────────────
        const data = await api.post('/api/billing/checkout', {
          plan_slug: dbSlug,
          billing_cycle: billingCycle,
        });

        if (data?.data?.checkout_url) {
          window.location.href = data.data.checkout_url;
        } else if (data?.checkout_url) {
          window.location.href = data.checkout_url;
        } else {
          throw new Error('No checkout URL received. Please try again.');
        }
      }
    } catch (err: any) {
      const msg =
        err?.data?.message ||
        err?.message ||
        'Payment failed. Please try again.';
      setCheckoutError(msg);
      setIsLoading(false);
    }
  }, [india]);

  return {
    startCheckout,
    isLoading,
    checkoutError,
    /** true if the user is on an Indian timezone → Razorpay */
    isIndianUser: india,
  };
}
