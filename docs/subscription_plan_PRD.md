# MicroMove — Subscription Plans PRD
**Product Requirements Document**
Version: 1.0 · Status: DRAFT · Date: 2026-08-17
Author: Product Team (AI-assisted)

---

## 1. Overview

MicroMove is an offline-first desk-wellness SaaS that helps users build healthy movement habits through guided micro-exercise breaks, streaks, badges, and lightweight gamification.

Subscriptions serve two purposes:
1. **Monetization** — convert free users into paying subscribers
2. **Feature gating** — deliver more value at each tier to drive upgrades

The plan hierarchy uses a simple rank system:

```
free (0) → basic (1) → basic_plus (1.5) → pro (2) → pro_plus (2.5) → team/enterprise (3)
```

Each tier is strictly additive — every higher tier includes all features of tiers below it.

---

## 2. Plan Definitions

### 🆓 Free Plan
- **Slug:** `free` | **Price:** $0 forever | **Trial:** None
- **Target user:** Curious newcomers evaluating MicroMove
- **Goal:** Demonstrate value; drive conversion to Basic

### 🥉 Basic Plan
- **Slug:** `basic` | **Price:** $4.99 / month | **Trial:** 14 days free
- **Target user:** Individual desk workers who want structured movement and analytics
- **Goal:** Core habit loop with measurable data

### 🥈 Basic Plus Plan
- **Slug:** `basic_plus` | **Price:** $6.99 / month | **Trial:** 14 days free
- **Target user:** Users with pain conditions (back, neck, wrists) who need targeted care
- **Goal:** Pain condition management + AI health insights

### 🥇 Pro Plan
- **Slug:** `pro` | **Price:** $9.99 / month · $71.88 / year | **Trial:** 14 days free
- **Target user:** Power users who want the complete wellness experience
- **Goal:** No limits, full AI coaching, all gamification

### 💎 Pro Plus Plan
- **Slug:** `pro_plus` | **Price:** $14.99 / month · $107.88 / year | **Trial:** 14 days free
- **Target user:** Professionals who need exportable reports and deep recovery analytics
- **Goal:** Productivity-grade wellness data with PDF/CSV exports

### 🏢 Team / Enterprise
- **Slug:** `team` / `enterprise` | **Price:** $49.99/mo (up to 25 seats) · Custom for Enterprise | **Trial:** 14 days free
- **Target user:** HR managers, team leads, wellness coordinators
- **Goal:** Company-wide ergonomics, leaderboards, HR analytics

---

## 3. Feature Comparison Table

> **Legend:** ✅ Included &nbsp;|&nbsp; ❌ Not available &nbsp;|&nbsp; ⭐ New unlock at this tier

| # | Feature | Free | Basic | Basic Plus | Pro | Pro Plus | Team / Enterprise |
|---|---------|:----:|:-----:|:----------:|:---:|:--------:|:-----------------:|
| **EXERCISE & SCHEDULING** |
| 1 | Daily exercise breaks (per day) | 3 | 6 | 8 | ⭐ Unlimited | Unlimited | Unlimited |
| 2 | Exercise categories unlocked | 5 of 10 | 7 of 10 | 8 of 10 | ⭐ All 10 | All 10 | All 10 |
| 3 | Break duration customisation | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ |
| 4 | Custom break schedule & intervals | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ |
| 5 | Smart schedule auto-generation | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 6 | Audio cues & sound reminders | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 7 | Push / browser notifications | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **ANALYTICS & HEALTH TRACKING** |
| 8 | Daily streak & habit tracker | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 9 | Hydration & focus tracking | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 10 | Weekly progress stats (chart) | ❌ | ⭐ ✅ | ✅ | ✅ | ✅ | ✅ |
| 11 | Daily health score | ❌ | ⭐ ✅ | ✅ | ✅ | ✅ | ✅ |
| 12 | Activity history depth | 7 days | 30 days | 90 days | 1 year | Unlimited | Unlimited |
| 13 | Focus score & focus break log | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **PAIN CONDITION MANAGEMENT** |
| 14 | Pain condition targeting (Neck, Back, Wrists…) | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ | ✅ |
| 15 | Pain trend & recovery charts | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ | ✅ |
| 16 | Desk ergonomics recommendations | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ | ✅ |
| 17 | Deep body recovery mapping | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ |
| **AI & COACHING** |
| 18 | AI health insight widget (dashboard) | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ | ✅ |
| 19 | Adaptive AI coaching engine | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ |
| 20 | Dynamic fatigue & tiredness detection | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ |
| 21 | Personalised exercise plan generation | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ |
| **GAMIFICATION** |
| 22 | Core streak badges (30-day milestones) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 23 | All 58 badges & cinematic unlock animations | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ |
| 24 | XP system & level progression | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 25 | Daily missions (core set) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 26 | All daily & weekly missions | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ | ✅ |
| 27 | Community & global leaderboard | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **REPORTING & EXPORTS** |
| 28 | Exportable PDF health reports | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ |
| 29 | CSV activity data export | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ |
| 30 | Monthly email wellness digest | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ | ✅ |
| **TEAM & ORGANISATION** |
| 31 | Included user seats | 1 | 1 | 1 | 1 | 1 | ⭐ Up to 25 / Unlimited |
| 32 | Coach & Team Admin dashboard `/team` | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ |
| 33 | Company / team leaderboard | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ |
| 34 | Group movement challenges | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ |
| 35 | HR & anonymised wellness analytics | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ |
| 36 | Bulk CSV member onboarding | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ |
| 37 | Seat management & role assignment | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ |
| **SUPPORT & EXPERIENCE** |
| 38 | Ad-free experience | ❌ | ⭐ ✅ | ✅ | ✅ | ✅ | ✅ |
| 39 | Customer support | Community | Email (48 h) | Email (24 h) | Priority | Priority | Dedicated manager |
| 40 | SSO / SAML authentication | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ (Enterprise) |
| 41 | SLA 99.9% uptime guarantee | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ (Enterprise) |
| 42 | Custom branding & white-label | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ (Enterprise) |
| 43 | Full API access | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ (Enterprise) |
| 44 | Compliance & audit reporting | ❌ | ❌ | ❌ | ❌ | ❌ | ⭐ ✅ (Enterprise) |

---

## 4. Pricing Summary

| Plan | Monthly | Annual | Savings | Trial |
|------|---------|--------|---------|-------|
| **Free** | $0 | $0 | — | — |
| **Basic** | $4.99 | $47.88 ($3.99/mo) | 20% | 14 days |
| **Basic Plus** | $6.99 | $71.88 ($5.99/mo) | 14% | 14 days |
| **Pro** | $9.99 | $71.88 ($5.99/mo) | 40% | 14 days |
| **Pro Plus** | $14.99 | $107.88 ($8.99/mo) | 40% | 14 days |
| **Team** | $49.99 / 25 seats | $479.88 ($39.99/mo) | 20% | 14 days |
| **Enterprise** | Custom | Custom | — | Custom |

---

## 5. Code Implementation Reference

### PLAN_RANK (frontend · `src/types/api.types.js`)
```js
// Current implementation — needs pro_plus added
export const PLAN_RANK = {
  free:       0,
  basic:      1,
  basic_plus: 1.5,
  pro:        2,
  pro_plus:   2.5,   // ← TODO: add this tier
  team:       3,
};
```

### Feature Flags (`src/hooks/useAuth.ts`)
```ts
// Current implementation — needs pro_plus features added
const FEATURE_PLAN: Record<Feature, UserPlan> = {
  weekly_stats:   'basic',
  health_score:   'basic',
  pain_charts:    'basic_plus',
  pain_tracker:   'basic_plus',
  ai_insights:    'pro',
  team:           'team',
  // TODO: add when pro_plus is live:
  // pdf_export:    'pro_plus',
  // csv_export:    'pro_plus',
  // body_recovery: 'pro_plus',
};
```

### Backend Plan Weights (`micromove-api/src/routes/exercises/list.ts`)
```ts
// Used to filter exercises visible to each plan
const planWeights = { free: 0, basic: 1, basic_plus: 1.5, pro: 2, pro_plus: 2.5, team: 3 };
```

### Database (`public.subscription_plans`)
| Action | Status |
|--------|--------|
| `free` slug | ✅ Exists |
| `pro_monthly` slug | ✅ Exists |
| `pro_annual` slug | ✅ Exists |
| `team_monthly` slug | ✅ Exists |
| `team_annual` slug | ✅ Exists |
| `enterprise` slug | ✅ Exists |
| `basic` slug | ❌ **Missing — needs to be created** |
| `basic_plus` slug | ❌ **Missing — needs to be created** |
| `pro_plus` slug | ❌ **Missing — needs to be created** |

---

## 6. Open Questions

> [!IMPORTANT]
> The following decisions need to be confirmed before implementation begins.

| # | Question | Impact |
|---|----------|--------|
| 1 | Should `basic` and `basic_plus` use the plan slugs `basic` / `basic_plus` in `profiles.plan`? Currently the `profiles` table stores the short slug (`free`, `pro`, `team`). | DB schema alignment |
| 2 | Is `pro_plus` a separate monthly/annual billing product, or a feature addon? | Stripe + DB schema |
| 3 | What happens to `basic_plus` plan check in `useDashboard.ts`? Currently it uses `['basic', 'pro', 'team'].includes(plan)` — note `basic_plus` is missing from this array. | Bug in current code |
| 4 | Should `basic` and `basic_plus` be inserted into `subscription_plans` table now? | Billing readiness |
| 5 | Should Team seat count scale beyond 25 (e.g. per-seat pricing above 25)? | Pricing model |

---

## 7. Known Bug: `isBasicPlus` Gate is Incomplete

> [!WARNING]
> In `src/hooks/useDashboard.ts` line 125, the `isBasicPlus` flag incorrectly excludes `basic_plus` from its own gate:
>
> ```ts
> // ❌ CURRENT — 'basic_plus' is MISSING from this array
> const isBasicPlus = isBypass || ['basic', 'pro', 'team'].includes(plan)
>
> // ✅ SHOULD BE
> const isBasicPlus = isBypass || ['basic_plus', 'pro', 'pro_plus', 'team'].includes(plan)
> ```
>
> This means a user on `basic_plus` plan **cannot see Pain Charts or AI Health Insight** despite being on the correct tier. This must be fixed before `basic_plus` goes live.

---

## 8. Acceptance Criteria

### Basic Plan
- [ ] `weekly_stats` widget visible on dashboard
- [ ] `health_score` card visible on dashboard
- [ ] Exercise library shows 7 categories
- [ ] Activity history shows last 30 days
- [ ] Ad-free experience enabled

### Basic Plus Plan
- [ ] All Basic features accessible
- [ ] Pain condition selector accessible on Onboarding & Settings
- [ ] Pain Trend chart visible on dashboard
- [ ] AI Health Insight widget visible (blurred on lower plans)
- [ ] Ergonomics guide accessible from Exercise Library

### Pro Plan
- [ ] All Basic Plus features accessible
- [ ] Break limit removed (unlimited breaks schedulable)
- [ ] All 10 exercise categories unlocked in library
- [ ] Custom schedule editor enabled in Settings
- [ ] All 58 badge types unlockable
- [ ] All daily & weekly missions available
- [ ] Adaptive AI coaching notifications active

### Pro Plus Plan
- [ ] All Pro features accessible
- [ ] PDF export button active on Progress page
- [ ] CSV download active on Progress page
- [ ] Deep Body Recovery Map visible on Progress page
- [ ] Monthly email wellness digest sends on 1st of month

### Team / Enterprise
- [ ] `/team` route accessible (ProtectedRoute gate: `team`)
- [ ] Coach dashboard shows all team members
- [ ] Team leaderboard data feeds from all seat holders
- [ ] HR analytics export available (Manager role only)
- [ ] Bulk CSV onboarding input functional
- [ ] Enterprise: SSO login redirect works
- [ ] Enterprise: Custom branding CSS variables applied

---

## 9. Migration & Rollout Plan

### Phase 1 — Database (now)
1. Insert `basic`, `basic_plus`, `pro_plus` rows into `public.subscription_plans`
2. Add `pro_plus` to `PLAN_RANK` in `api.types.js`
3. Fix `isBasicPlus` gate in `useDashboard.ts`

### Phase 2 — Feature Gates (next sprint)
1. Add `pdf_export`, `csv_export`, `body_recovery` to `FEATURE_PLAN` in `useAuth.ts`
2. Add `pro_plus` to backend `planWeights` in `exercises/list.ts`
3. Add `ProtectedRoute requiredPlan="pro_plus"` on Pro Plus pages

### Phase 3 — Billing (Stripe integration sprint)
1. Create Stripe Products & Prices for `basic`, `basic_plus`, `pro_plus`
2. Map Stripe `price_id` → `subscription_plans.stripe_price_id`
3. Wire `stripe.ts` webhook to update `profiles.plan` on subscription change

### Phase 4 — UI (UI sprint)
1. Update Pricing page with all 6 plans
2. Update Settings → Subscription Plan card to show correct plan name/features
3. Update upgrade banners with correct plan names and CTAs
