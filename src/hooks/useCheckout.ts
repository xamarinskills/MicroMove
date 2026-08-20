/**
 * useCheckout.ts
 *
 * Abstracts the payment gateway selection:
 *   - Indian users (Asia/Kolkata timezone) → Razorpay modal (UPI / Indian Cards)
 *   - International users → Stripe Checkout redirect
 *
 * Usage:
 *   const { startCheckout, isLoading, error } = useCheckout();
 *   await startCheckout(planId, billingCycle);
 */
import { useState, useCallback } from 'react';
import { api } from '../lib/api.js';

/** Razorpay plan IDs mapped from our internal plan slugs */
const PLAN_SLUG_TO_DB_ID: Record<string, string> = {
  // These UUIDs must match subscription_plans.id in Supabase
  basic: 'da04139f-c49f-47e4-a3aa-b3143859a775',
  basic_plus: '0c81a570-ab65-431c-b7d3-4500e13fe666',
  pro_monthly: '97ce123d-19a2-4213-a611-252768d380f2',
};

/** Returns true if the user's local timezone is India */
function isIndianUser(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta';
  } catch {
    return false;
  }
}

/** Dynamically load the Razorpay.js checkout script (avoids blocking initial load) */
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
  planSlug: string;         // e.g. 'basic', 'basic_plus', 'pro_monthly'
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

    const planId = PLAN_SLUG_TO_DB_ID[planSlug];
    if (!planId) {
      setCheckoutError('Unknown plan. Please try again.');
      return;
    }

    setIsLoading(true);
    setCheckoutError(null);

    try {
      if (india) {
        // ── RAZORPAY FLOW (Indian users) ──────────────────────────────────
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          throw new Error('Failed to load Razorpay. Check your internet connection.');
        }

        const data = await api.post('/api/billing/razorpay/checkout', {
          plan_id: planId,
          billing_cycle: billingCycle,
        });

        const rzpOptions = {
          key: data.key_id,
          subscription_id: data.subscription_id,
          name: 'MicroMove',
          description: `${data.plan_name} Plan`,
          image: '/logo-square.png',
          currency: 'INR',
          prefill: {
            email: data.customer_email || '',
          },
          theme: {
            color: '#7c3aed', // MicroMove purple accent
          },
          handler: () => {
            // Payment success — webhook will activate subscription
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
        // Loading state cleared by modal dismiss handler or success

      } else {
        // ── STRIPE FLOW (International users) ─────────────────────────────
        const data = await api.post('/api/billing/checkout', {
          plan_id: planId,
          billing_cycle: billingCycle,
        });

        if (data.checkout_url) {
          window.location.href = data.checkout_url;
        } else {
          throw new Error('No checkout URL received from server.');
        }
      }
    } catch (err: any) {
      const message =
        err?.message || err?.data?.message || 'Payment failed. Please try again.';
      setCheckoutError(message);
      setIsLoading(false);
    }
  }, [india]);

  return {
    startCheckout,
    isLoading,
    checkoutError,
    /** true if the user is on an Indian timezone and will use Razorpay */
    isIndianUser: india,
  };
}
