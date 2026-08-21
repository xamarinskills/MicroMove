# MicroMove — Payment Security Audit
## Authorized Vulnerability Assessment + Secure Payment Flow Review

**Date:** 2026-08-21  
**Auditor:** Security Agent (Antigravity / Gemini)  
**Scope:** Authorized assessment of MicroMove's own payment infrastructure  
**Mode:** Non-destructive, test-environment only  
**Project:** `yibuufuvvxdlltagsaex` (Supabase)  

---

## Executive Summary

MicroMove's dual-gateway payment architecture (Stripe for international, Razorpay for India) demonstrates a **strong overall security posture**. The most critical controls — webhook signature verification, server-side plan/price validation, secrets isolation, and JWT-based authentication — are all correctly implemented.

One **HIGH severity** finding was identified: the `mm_dev_plan_override` localStorage mechanism is active in ALL environments because the override is applied in `auth.store.ts` unconditionally, allowing any user to type one line in browser devtools to elevate their frontend plan.

One **MEDIUM severity** finding: Stripe secret key patterns appear in early git history. Rotation is advised.

**No CRITICAL vulnerabilities** (price manipulation, unauthenticated payment access, bypassed webhook verification, SQL injection, or RLS holes) were found.

---

## Architecture Map

```
STRIPE FLOW (International)
─────────────────────────────────────────────────────────────
Frontend (Pricing.tsx)
  └─ POST /api/billing/checkout  [strictLimiter + requireAuth]
       └─ plan_id/plan_slug validated against subscription_plans DB
       └─ stripePriceId fetched from DB (never from client)
       └─ Stripe Checkout Session created server-side
       └─ Returns checkout_url only
  └─ Browser redirects to Stripe-hosted checkout
  └─ GET /api/billing/checkout/success  [requireAuth]
       └─ Re-validates via Stripe API
       └─ Verifies session.metadata.user_id === req.user.id → 403 if mismatch

STRIPE WEBHOOKS
  Stripe → POST /webhooks/stripe  [express.raw BEFORE json()]
    └─ stripe.webhooks.constructEvent(rawBody, sig, SECRET) — first action
    └─ Events: checkout.session.completed, invoice.payment_succeeded,
               invoice.payment_failed, customer.subscription.updated/deleted
    └─ Upserts: onConflict: 'stripe_sub_id', onConflict: 'stripe_invoice_id'

RAZORPAY FLOW (India)
─────────────────────────────────────────────────────────────
Frontend (Pricing.tsx)
  └─ POST /api/billing/razorpay/checkout  [strictLimiter + requireAuth]
       └─ razorpay_plan_id fetched from DB (never from client)
       └─ Razorpay Subscription created server-side
       └─ Returns subscription_id + key_id (public key only)
  └─ Frontend opens Razorpay modal

RAZORPAY WEBHOOKS
  Razorpay → POST /webhooks/razorpay  [express.raw BEFORE json()]
    └─ HMAC-SHA256(rawBody, SECRET) via crypto.timingSafeEqual
    └─ Events: subscription.activated, subscription.charged,
               subscription.cancelled, payment.failed

DATABASE (Supabase / PostgreSQL)
─────────────────────────────────────────────────────────────
Table                  RLS    Read Policy              Write Policy
subscription_plans     ✅     is_active + is_public    None (read-only)
subscriptions          ✅     user_id = auth.uid()     None → backend only
invoices               ✅     user_id = auth.uid()     None → backend only
payment_transactions   ✅     user_id = auth.uid()     None → backend only
payment_methods        ✅     user_id = auth.uid()     ALL (user manages own)
coupons                ✅     is_active = true         None (read-only)
```

---

## Findings

### F-01 — 🔴 HIGH: `mm_dev_plan_override` localStorage Active in Production

**Component:** `src/store/auth.store.ts` (lines 49–53)

**Root Cause:** The `setUser()` function reads `localStorage.getItem('mm_dev_plan_override')` and overrides the user's plan object **unconditionally** — there is no `import.meta.env.DEV` guard in `auth.store.ts`. The Settings UI panel that *sets* this value is dev-gated, but a user can set it manually in browser devtools:

```javascript
// Any user can run this in browser devtools:
localStorage.setItem('mm_dev_plan_override', 'team')
// Then refresh → frontend treats them as Team plan
```

**Impact:** Frontend-only feature gates are bypassed. Server-side routes that load plan from DB (`req.user.plan`) are **NOT** affected — the backend is authoritative.

**Fix:**
```diff
// auth.store.ts — setUser
- if (finalUser && typeof window !== 'undefined') {
-   const override = localStorage.getItem('mm_dev_plan_override') as UserPlan | null
-   if (override && [...].includes(override)) {
-     finalUser = { ...finalUser, plan: override }
-   }
- }
+ if (finalUser && typeof window !== 'undefined' && import.meta.env.DEV) {
+   const override = localStorage.getItem('mm_dev_plan_override') as UserPlan | null
+   if (override && [...].includes(override)) {
+     finalUser = { ...finalUser, plan: override }
+   }
+ }
```

---

### F-02 — 🟠 MEDIUM: Stripe Test Key Pattern in Git History

**Component:** Git repository

`git log -p -- . | grep sk_test_` returned matches. Even test keys in history are a compliance risk.

**Fix:** Rotate both `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in Stripe Dashboard → Developers. Update Vercel env vars. Optionally purge history with `git-filter-repo`.

---

### F-03 — 🟠 MEDIUM: `payment_transactions` INSERT Not Idempotent

**Component:** Stripe webhook (`invoice.payment_succeeded`) and Razorpay webhook (`subscription.charged`)

Replaying the same webhook event creates duplicate `payment_transactions` rows.

**Fix:** Add `stripe_event_id TEXT UNIQUE` column and change `insert` to `upsert({ onConflict: 'stripe_event_id' })`.

---

### F-04 — 🟡 LOW: No IP Allowlisting on Webhook Endpoints

Webhook signature verification protects correctness, but adding Stripe/Razorpay IP allowlisting at the CDN/firewall level provides additional defence-in-depth.

---

### F-05 — 🟡 LOW: Broad CORS Regex in Production

`/^https:\/\/dev-micromove[a-z0-9-]*\.vercel\.app$/` matches any Vercel project with that prefix pattern. Lock to specific known deployment URLs.

---

### F-06 — 🟡 LOW: `getSubscription` Uses `supabaseAnon`

`getSubscription.ts` uses `supabaseAnon` (correct for reads — RLS enforces ownership), but if RLS were accidentally disabled on `subscriptions`, this endpoint would leak all subscriptions. Flag as a defence-in-depth note; current RLS is active.

---

## Security Assessment Tables

### Stripe

| Control | Status |
|---|---|
| Checkout created server-side | ✅ PASS |
| Price from DB (not client) | ✅ PASS |
| Plan validated server-side | ✅ PASS |
| `user_id` from `req.user!.id` only | ✅ PASS |
| Rate limiting (strictLimiter 5/hr) | ✅ PASS |
| Input validated (express-validator) | ✅ PASS |
| Raw body for webhook | ✅ PASS |
| Signature first, before processing | ✅ PASS |
| Upsert on `stripe_sub_id` | ✅ PASS |
| Upsert on `stripe_invoice_id` | ✅ PASS |
| `payment_transactions` idempotent | ⚠️ PARTIAL |

### Razorpay

| Control | Status |
|---|---|
| Subscription created server-side | ✅ PASS |
| Amount from DB (not client) | ✅ PASS |
| Plan validated server-side | ✅ PASS |
| HMAC-SHA256 signature verification | ✅ PASS |
| `crypto.timingSafeEqual` used | ✅ PASS |
| Raw body for webhook | ✅ PASS |
| Upsert on `user_id` | ✅ PASS |
| `payment_transactions` idempotent | ⚠️ PARTIAL |

### Authentication & Authorization

| Control | Status |
|---|---|
| JWT validated by GoTrue (not manually) | ✅ PASS |
| plan/role loaded from DB (not JWT) | ✅ PASS |
| Generic 401 messages (anti-enumeration) | ✅ PASS |
| IDOR: subscription access | ✅ PASS |
| IDOR: invoice access | ✅ PASS |
| IDOR: checkout session access | ✅ PASS (403 on mismatch) |
| Frontend plan override in production | 🔴 FAIL (F-01) |

### RLS

| Table | RLS On | Write Blocked from Client |
|---|---|---|
| subscriptions | ✅ | ✅ (no write policy → deny by default) |
| invoices | ✅ | ✅ |
| payment_transactions | ✅ | ✅ |
| payment_methods | ✅ | ✅ (own only) |
| subscription_plans | ✅ | ✅ |
| coupons | ✅ | ✅ |

---

## Final Security Scorecard

| Area | Status | Severity | Notes |
|---|---|---|---|
| Stripe Checkout | ✅ Secure | — | Server-side price/plan |
| Stripe Webhooks | ✅ Secure | — | constructEvent verified |
| Stripe Subscription | ✅ Secure | — | Ownership enforced |
| Stripe Transactions | ⚠️ Partial | MEDIUM | Idempotency gap (F-03) |
| Razorpay Checkout | ✅ Secure | — | Server-side creation |
| Razorpay Webhooks | ✅ Secure | — | HMAC + timingSafeEqual |
| Razorpay Subscription | ✅ Secure | — | Webhook-driven |
| Authentication | ✅ Secure | — | GoTrue + DB plan |
| Authorization / IDOR | ✅ Secure | — | All routes scoped |
| Supabase RLS | ✅ Secure | — | All 6 tables protected |
| Entitlements (server) | ✅ Secure | — | plan from DB only |
| Entitlements (frontend) | 🔴 Bypassable | HIGH | F-01 localStorage |
| Price Manipulation | ✅ Secure | — | Rejected server-side |
| Replay Protection | ✅ Partial | MEDIUM | Subscription ✅, txn ⚠️ |
| Rate Limiting | ✅ Secure | — | strictLimiter on checkout |
| Secret Management | ⚠️ Rotate | MEDIUM | Git history (F-02) |
| CORS | ⚠️ Broaden | LOW | Regex too wide (F-05) |
| Error Handling | ✅ Secure | — | No internal leakage |

---

## Remediation Priority

| Priority | Finding | Effort | Risk If Not Fixed |
|---|---|---|---|
| 1 | F-01: localStorage plan override | 1 line change | Users bypass frontend feature gates |
| 2 | F-02: Rotate Stripe keys | 10 min | Test env compromise |
| 3 | F-03: Transaction idempotency | Migration + code change | Duplicate payment history |
| 4 | F-05: Tighten CORS | Config change | Wider trusted surface |
| 5 | F-04: Webhook IP allowlist | Infra config | Defense-in-depth only |
