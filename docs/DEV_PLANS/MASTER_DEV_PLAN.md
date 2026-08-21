# MicroMove — Master Development Plan
**Version:** 1.0 · **Date:** 2026-08-21 · **Branch:** `dev-V2`  
**Status:** ACTIVE

---

## Where We Are Today

| Area | Status |
|---|---|
| Core MVP loop (Reminder → Exercise → Complete → Streak) | ✅ Complete |
| Authentication (email + magic link) | ✅ Complete |
| Dashboard, Schedule, Exercise Library, Exercise Player | ✅ Complete |
| Badge system (58 badges) | ✅ Complete |
| XP & streak engine (Supabase triggers) | ✅ Complete |
| Pain Conditions page | ✅ Complete |
| Progress page | ✅ Complete |
| Notifications page | ✅ Complete |
| Settings (all 8 sections) | ✅ Complete |
| Dual payment gateway (Stripe + Razorpay) | ✅ Complete |
| 6-tier subscription plans (Free → Team) | ✅ Complete |
| Billing success page | ✅ Complete |
| Challenges module (UI shell only — no DB backend) | ⚠️ Partial |
| Missions (backend exists, frontend state resets on refresh) | ⚠️ Bug |
| Google / GitHub OAuth | ❌ Missing |
| AI coaching engine | ❌ Missing |
| PDF/CSV export | ❌ Missing |
| Team admin / HR dashboard | ❌ Missing |
| Body recovery mapping | ❌ Missing |
| Webhook transaction idempotency | ❌ Security gap |

---

## Sprint Overview

```
Sprint 0  (1 week)   → Infrastructure, Security, 3 critical bug fixes
Sprint 1  (2 weeks)  → Regression bugs + OAuth + Dashboard completeness
Sprint 2  (2 weeks)  → Challenges module (DB + backend + frontend wire)
Sprint 3  (3 weeks)  → AI Health Coach + Pain Conditions full feature
Sprint 4  (2 weeks)  → Pro Plus tier (Exports, Body Recovery, Digest)
Sprint 5  (3 weeks)  → Team/Enterprise features (HR dashboard, leaderboard)
```

**Total:** ~13 weeks to full feature parity with subscription plan PRD

---

---

## Sprint 0 — Infrastructure & Security Hardening
**Duration:** 1 week | **Owner:** backend-specialist + security-auditor  
**Goal:** Close all audit findings. Zero security debt before feature work begins.

### Why First
Security issues get harder to close as the codebase grows. Sprint 0 removes all blockers identified in `PAYMENT_SECURITY_AUDIT.md` before new features add surface area.

---

### S0-1 · Stripe Key Rotation *(F-02 — MEDIUM)*
**Risk if skipped:** Stripe test environment compromise; compliance gap  
**Effort:** 30 min

**Steps:**
1. Stripe Dashboard → Developers → API Keys → Roll `sk_test_*` key
2. Recreate the webhook endpoint → copy new `whsec_*`
3. Update `micromove-api/.env` + Vercel env vars (API project)
4. Verify webhook receives next test event successfully

**Files:** `.env` (local), Vercel dashboard (prod)

---

### S0-2 · Payment Transaction Idempotency *(F-03 — MEDIUM)*
**Risk if skipped:** Replayed Stripe/Razorpay webhooks create duplicate `payment_transactions` rows  
**Effort:** 2 hours

**Migration:**
```sql
-- Name: add_stripe_event_id_to_payment_transactions
ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS stripe_event_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS payment_transactions_stripe_event_id_unique
  ON public.payment_transactions (stripe_event_id)
  WHERE stripe_event_id IS NOT NULL;
```

**Code change — Stripe webhook** (`micromove-api/src/routes/webhooks/stripe.ts`):
- Change all `payment_transactions INSERT` → `upsert({ onConflict: 'stripe_event_id' })`
- Pass `stripe_event_id: event.id` in every transaction row

**Code change — Razorpay webhook** (`micromove-api/src/routes/webhooks/razorpay.ts`):
- Same pattern using Razorpay `event.id`

**Verification:** Replay the same Stripe webhook event twice → confirm only 1 row in `payment_transactions`

---

### S0-3 · Tighten Production CORS *(F-05 — LOW)*
**Risk if skipped:** Broad regex allows any `dev-micromove*.vercel.app` subdomain  
**Effort:** 15 min

**File:** `micromove-api/src/app.ts`

Replace the regex pattern with a static allowlist of known deployment URLs.

---

### S0-4 · Webhook IP Allowlisting *(F-04 — LOW)*
**Risk if skipped:** Defense-in-depth gap (signature verification still protects)  
**Effort:** 1 hour

Add Cloudflare/Vercel firewall rule to allowlist Stripe and Razorpay IP ranges on `/webhooks/*`.
- Stripe IPs: [https://stripe.com/files/ips/ips_webhooks.json](https://stripe.com/files/ips/ips_webhooks.json)
- Razorpay IPs: Contact Razorpay support for current range

---

### S0-5 · TypeScript Strict Pass
**Effort:** 1–2 hours

```bash
cd micromove-api && npx tsc --noEmit
npm run lint
```

Fix all errors and warnings. No new code ships with type errors.

---

### Sprint 0 Definition of Done
- [ ] Stripe keys rotated, webhook verified
- [ ] `stripe_event_id` migration applied
- [ ] Stripe webhook `payment_transactions` uses `upsert`
- [ ] Razorpay webhook `payment_transactions` uses `upsert`
- [ ] CORS allowlist tightened
- [ ] `npx tsc --noEmit` passes
- [ ] `npm run lint` passes

---
---

## Sprint 1 — Regression Bug Fixes + OAuth + Dashboard Completeness
**Duration:** 2 weeks | **Owner:** frontend-specialist + backend-specialist  
**Goal:** Close all 6 issues from `REGRESSION_AUDIT_REPORT.md`. Make the dashboard show real data everywhere.

---

### S1-1 · Fix OAuth Buttons *(Issue #1 — HIGH)*
**Pages:** `/login`, `/signup`  
**Root cause:** Supabase OAuth providers (Google, GitHub) not configured in backend auth handler  
**Effort:** 4 hours

**Steps:**
1. Enable Google OAuth in Supabase Dashboard → Authentication → Providers
2. Configure Google Cloud OAuth consent screen + client ID/secret
3. Enable GitHub OAuth in Supabase + configure GitHub OAuth App
4. Wire Supabase `signInWithOAuth()` in the frontend auth handler
5. Verify redirect to `/dashboard` after successful OAuth

**Files:**
- `src/pages/Auth/Login.tsx`
- `src/pages/Auth/Signup.tsx`
- `micromove-api/src/routes/auth/` (if custom OAuth handler needed)
- Supabase Dashboard → Authentication

---

### S1-2 · Fix Mission State Reset on Refresh *(Issue #3 — HIGH)*
**Page:** `/dashboard`  
**Root cause:** Mission completion stored in transient client state, not persisted to server  
**Effort:** 4 hours

**Steps:**
1. `GET /api/missions/today` already returns server-side state — use it
2. Remove any `useState` that initializes mission completion locally
3. `useMutation` for mission completion → `POST /api/missions/complete`
4. On success → `queryClient.invalidateQueries(['missions-today'])`
5. TanStack Query refetch on window focus will restore state

**Files:**
- `src/pages/Dashboard/Dashboard.tsx` (mission section)
- `src/hooks/useMissions.ts` (create if not exists)

---

### S1-3 · Remove Static Sleep Chip *(Issue #2 — MEDIUM)*
**Page:** `/dashboard` → KPI hero chips strip  
**Root cause:** `user_metrics` has no sleep tracking column; UI shows hardcoded value  
**Effort:** 2 hours  
**Decision:** Two options — pick one:

| Option | Description | Effort |
|---|---|---|
| A (Recommended) | Hide the sleep chip entirely until sleep tracking is built | 30 min |
| B | Replace with "Active Minutes" metric derived from completed sessions | 2 hours |

**Recommended action:** Option A (hide), then build properly in Sprint 3.

---

### S1-4 · Remove Calories Burned Static Value *(Issue #4 — MEDIUM)*
**Page:** `/dashboard` → Weekly Progress card  
**Root cause:** No calorie calculation in database  
**Effort:** 2 hours

**Steps:**
1. Calculate estimate server-side: `completed_sessions * avg_duration_minutes * MET_factor`
2. Add `estimated_calories` field to `GET /api/dashboard` response
3. Wire to the Weekly Progress card

OR hide until a proper formula is validated. Flag for product decision.

---

### S1-5 · Goals & Hydration Goals: Seed on Signup *(Dashboard Data Gap)*
**Root cause:** `init_user_data` trigger doesn't seed `goals` or `hydration_goals` for new users  
**Effort:** 3 hours (Yellow Light — requires approval)

**Migration:**
```sql
-- Extend init_user_data() to also seed goals and hydration_goals
-- Existing: user_settings, user_onboarding, user_streaks
-- Add:
INSERT INTO public.goals (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
INSERT INTO public.hydration_goals (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
```

**Note:** Backfill existing users who are missing these rows with a one-time migration.

---

### S1-6 · Dashboard: Onboarding Banner Persistence
**Issue:** Onboarding banner state may flash even after completion  
**Effort:** 1 hour

Ensure `user_onboarding.status = 'completed'` is checked server-side, not from local state.

---

### Sprint 1 Definition of Done
- [ ] Google OAuth works end-to-end (login → redirect → dashboard)
- [ ] GitHub OAuth works end-to-end
- [ ] Mission completion state survives page refresh
- [ ] Sleep chip hidden (or replaced with Active Minutes)
- [ ] Calories Burned is calculated (or hidden with product decision)
- [ ] Goals + hydration_goals seeded for new users
- [ ] Backfill migration run for existing users
- [ ] All 6 regression issues closed in docs

---
---

## Sprint 2 — Challenges Module (Full Implementation)
**Duration:** 2 weeks | **Owner:** game-developer + backend-specialist + database-architect  
**Goal:** Make Challenges fully functional end-to-end: join, track progress, leaderboard, complete.

---

### Background
The Challenges page (`/challenges`) has a rich animated UI shell (Three.js canvas, GSAP scroll, trophy animations) but the backend is incomplete:
- `challenge_participants` DB table does not exist
- Joining a challenge returns a DB error
- Progress is not tracked
- Leaderboard has no real data

---

### S2-1 · Database: Create `challenge_participants` Table
**Effort:** 2 hours | **Owner:** database-architect

```sql
-- Name: create_challenge_participants_table
CREATE TABLE public.challenge_participants (
  id           UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge_id UUID NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  team_id      UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  joined_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  progress     NUMERIC NOT NULL DEFAULT 0,   -- 0–100 (%)
  status       TEXT NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active','completed','abandoned')),
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, challenge_id)              -- one row per user per challenge
);

ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "challenge_participants_own"
  ON public.challenge_participants FOR ALL
  USING (user_id = auth.uid());
```

---

### S2-2 · API: Challenge Routes
**Effort:** 4 hours | **Owner:** backend-specialist

New routes (add to `micromove-api/src/routes/challenges/`):

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/challenges` | List challenges (active, recommended, completed by user) |
| `GET` | `/api/challenges/:id` | Single challenge detail |
| `POST` | `/api/challenges/:id/join` | Join challenge → INSERT into `challenge_participants` |
| `GET` | `/api/challenges/:id/leaderboard` | Leaderboard (ranked by progress) |
| `POST` | `/api/challenges/:id/progress` | Update user progress (triggered by session completion) |

All routes: `requireAuth` + appropriate rate limiter.

---

### S2-3 · Progress Automation: Hook into Session Completion
**Effort:** 3 hours | **Owner:** game-developer

When `scheduled_sessions.status → 'completed'`:
- Check if user has active challenge_participants rows
- Evaluate challenge criteria against the completed session
- Update `challenge_participants.progress` accordingly

**Implementation options:**
1. Extend `handle_session_completion()` Postgres function (preferred — atomic)
2. Backend route calls update after session completion API

---

### S2-4 · Frontend: Wire Challenges Page to Real API
**Effort:** 6 hours | **Owner:** frontend-specialist

Replace all mock data in `Challenges.tsx` with real TanStack Query hooks:

```typescript
// src/hooks/useChallenges.ts
export function useChallenges() { ... }         // GET /api/challenges
export function useJoinChallenge() { ... }      // POST /api/challenges/:id/join
export function useChallengeLeaderboard() { ... }
```

Map API response to existing UI card/section components.

---

### S2-5 · Celebration Overlay on Challenge Completion
**Effort:** 2 hours | **Owner:** game-developer

When `challenge_participants.status → 'completed'`:
1. Backend fires `notifications INSERT` (type: `'challenge_completed'`)
2. Frontend Realtime listener shows celebration overlay (reuse badge celebration)

---

### Sprint 2 Definition of Done
- [ ] `challenge_participants` table exists with RLS
- [ ] Join challenge writes to DB (no more 500 error)
- [ ] Progress updates when sessions are completed
- [ ] Leaderboard shows real participants ranked by progress
- [ ] Completed challenges appear in "Completed" section
- [ ] Celebration overlay fires on challenge completion
- [ ] No mock data in Challenges page

---
---

## Sprint 3 — AI Health Coach + Pain Conditions Full Feature
**Duration:** 3 weeks | **Owner:** backend-specialist + frontend-specialist + database-architect  
**Goal:** Deliver the `basic_plus` plan's core value prop — AI coaching, pain trend charts, desk ergonomics.

---

### S3-1 · Pain Trend Chart (Basic Plus feature)
**Page:** `/pain-conditions`  
**Effort:** 4 hours

**Steps:**
1. `GET /api/conditions/trend` → query `user_conditions` history with severity over time
2. Frontend: Recharts line chart showing pain score trend (7-day / 30-day toggle)
3. Gate behind `basic_plus` plan check

---

### S3-2 · Pain Score Auto-write on Session Completion
**Issue:** Pain data is logged via manual condition tracking, but no auto-update on exercise completion  
**Effort:** 4 hours

When user completes a session with a pain-targeted exercise:
- Write a `progress_logs` entry with `pain_score` decrement (configurable per condition)
- Surface on Pain Trend chart immediately

---

### S3-3 · Desk Ergonomics Recommendations (Basic Plus)
**Page:** `/pain-conditions` (new section) or `/settings`  
**Effort:** 6 hours

- Static recommendation cards per active condition (e.g., "Tech Neck → Raise monitor to eye level")
- Data sourced from a `condition_recommendations` table (seed with 30 rows)
- No AI needed — static but highly personalised by condition

---

### S3-4 · AI Posture Check (Backend already exists)
**Route:** `POST /api/ai/posture-check` — Gemini 2.0 Flash proxy (already built)  
**Effort:** 6 hours (frontend only)

**What's needed:**
1. Webcam capture component in Exercise Player
2. Capture frame at 30s intervals during exercise
3. `POST /api/ai/posture-check` with base64 image
4. Display coaching feedback as an overlay card
5. Gate behind `basic_plus` plan

---

### S3-5 · AI Health Insight Widget (Dashboard — Basic Plus)
**Component:** Dashboard AI insight card  
**Effort:** 4 hours

- `POST /api/ai/health-insight` → send user's week summary (sessions, pain scores, XP)
- Gemini returns a 2–3 sentence personalised insight
- Display in dashboard card with animated text reveal
- Refresh daily (cache in `ai_insights` table)
- Gate behind `basic_plus` plan

---

### S3-6 · Adaptive AI Coaching Engine (Pro feature)
**Effort:** 8 hours | **Owner:** backend-specialist + game-developer

A server-side engine that runs daily (CRON job or on-demand):
1. Reads user's `progress_logs`, `user_conditions`, `completed sessions` (last 7 days)
2. Calls Gemini with structured prompt → returns recommended exercise categories and schedule adjustment
3. Writes result to `ai_insights` table
4. `GET /api/ai/coaching-plan` returns current plan
5. Frontend: "Your AI Plan" card on Dashboard (Pro gate)

---

### S3-7 · Fatigue & Tiredness Detection (Pro feature)
**Effort:** 4 hours

- User self-reports energy level (1–5 scale) at session start
- System skips high-intensity exercises when fatigue is high
- Write fatigue score to `user_metrics`
- Show fatigue trend on Progress page

---

### Sprint 3 Definition of Done
- [ ] Pain trend chart live on Pain Conditions page (Basic Plus gate)
- [ ] Pain score writes automatically on session completion
- [ ] Ergonomics recommendations show per active condition
- [ ] AI posture check works in Exercise Player (Basic Plus gate)
- [ ] AI health insight appears on dashboard (Basic Plus gate)
- [ ] AI coaching plan generates and displays (Pro gate)
- [ ] Fatigue detection integrated into session start flow

---
---

## Sprint 4 — Pro Plus Tier: Exports, Body Recovery, Email Digest
**Duration:** 2 weeks | **Owner:** backend-specialist + frontend-specialist  
**Goal:** Build the Pro Plus ($14.99/mo) feature set that justifies the premium price point.

---

### S4-1 · PDF Health Report Export (Pro Plus)
**Effort:** 8 hours

**Stack:** `puppeteer` (headless Chrome) or `@react-pdf/renderer`

**Report contents:**
- User profile + date range
- Total sessions, breaks, time moved
- Pain score trend chart (embedded image)
- Streak calendar
- Badge achievements
- Top 5 exercises

**Route:** `GET /api/reports/pdf?from=&to=` → returns PDF binary  
**Frontend:** "Export PDF" button on Progress page (Pro Plus gate)

---

### S4-2 · CSV Activity Data Export (Pro Plus)
**Effort:** 3 hours

**Route:** `GET /api/reports/csv?from=&to=`  
**Contents:** `session_id, date, exercise, duration, status, xp_earned, pain_score`  
**Frontend:** "Export CSV" button on Progress page (Pro Plus gate)

---

### S4-3 · Body Recovery Mapping (Pro Plus)
**Page:** New `/recovery` page or section on Progress page  
**Effort:** 8 hours | **Owner:** game-developer + frontend-specialist

**Visual:** Interactive body SVG map showing which muscle groups have been worked:
- Green = well-recovered
- Orange = moderate
- Red = may need rest

**Data source:** `body_recovery` table (exists in DB) + `session_exercises` completed in last 72h

---

### S4-4 · Monthly Email Wellness Digest (Pro Plus)
**Effort:** 6 hours

**Stack:** `Resend` (email API) or `Postmark`  
**Trigger:** CRON job on 1st of each month  
**Contents:**
- "Your month in motion" summary
- Streak milestone reached
- Top exercise category
- Pain trend direction
- Next month goal suggestion

**Route:** `POST /api/notifications/digest` (admin/cron only)  
**Config:** User can opt out in Settings → Notifications

---

### Sprint 4 Definition of Done
- [ ] PDF export generates and downloads (Pro Plus gate)
- [ ] CSV export downloads with correct data columns
- [ ] Body recovery map renders with real session data
- [ ] Monthly digest sends on schedule (test email verified)
- [ ] All exports gated behind `pro_plus` plan check (both frontend + backend)

---
---

## Sprint 5 — Team / Enterprise Features
**Duration:** 3 weeks | **Owner:** backend-specialist + frontend-specialist + database-architect  
**Goal:** Deliver the Team plan ($49.99/mo) value prop — HR dashboard, leaderboards, bulk management.

---

### S5-1 · Team Admin Dashboard Enhancement (`/team`)
**Page:** `/team` (shell exists, needs data)  
**Effort:** 8 hours

**Sections to build:**
1. Team overview (total members, active today, sessions this week)
2. Member list with individual stats (sessions, streak, last active)
3. Team leaderboard (ranked by XP or sessions this week)
4. Invite member by email

**API:** Extend `GET /api/teams/:id/stats` to return aggregated team data

---

### S5-2 · Department / Group Leaderboard
**Effort:** 4 hours

- Team members can be tagged with a `department` field
- Leaderboard shows departments ranked by average sessions per member
- Available for Team plan coaches and owners

---

### S5-3 · Group Movement Challenges (Team-scoped)
**Effort:** 4 hours

Extension of Sprint 2 Challenges:
- Create a challenge scoped to `team_id`
- Only team members can join
- Leaderboard shows only team members
- Coach can create challenges from `/team` admin view

---

### S5-4 · HR & Anonymised Wellness Analytics
**Effort:** 8 hours

**Page:** New `/team/analytics` section  
**Charts:**
- Participation rate over time (% of team completing ≥1 session/day)
- Average health score by week
- Most common pain conditions (anonymised)
- Session completion heatmap (day of week × hour)

**Privacy:** All data aggregated and anonymised — no individual-level data without explicit opt-in

---

### S5-5 · Bulk CSV Member Onboarding
**Effort:** 4 hours

**Route:** `POST /api/teams/:id/bulk-invite`  
**Format:** CSV with `email, display_name, department`  
**Flow:** Generates invite emails, creates placeholder profile rows, assigns `team_id`

---

### S5-6 · Seat Management + Role Assignment
**Effort:** 4 hours

**Page:** `/team` → Members tab  
**Actions:**
- Assign role: `member` | `coach` | `owner`
- Remove member (seat freed)
- Seat counter: `X / 25 seats used`

**API:** `PATCH /api/teams/:id/members/:userId` (role), `DELETE /api/teams/:id/members/:userId`

---

### Sprint 5 Definition of Done
- [ ] Team overview shows real aggregated stats
- [ ] Team leaderboard ranks real members by XP/sessions
- [ ] Department leaderboard works
- [ ] Team-scoped challenges joinable by team members only
- [ ] HR analytics charts render with real data
- [ ] Bulk CSV invite sends emails and creates profiles
- [ ] Seat management works (role change, remove member)
- [ ] All Team features gated behind `team` plan

---
---

## Ongoing / Parallel Work

### P-1 · Push Notifications (Browser + Mobile)
**Effort:** 6 hours (can be done in any sprint)

- Service Worker registration
- `POST /api/notifications/push-subscribe` → stores `user_devices` row
- CRON fires push notification at scheduled session time
- Respects user's notification preferences from Settings

---

### P-2 · Google Calendar Integration
**Effort:** 8 hours (Sprint 3 or 4)

- OAuth2 to Google Calendar (already has `user_integrations` table)
- Sync scheduled sessions as Google Calendar events
- 2-way: block focus time in Google → scheduler avoids those slots

---

### P-3 · Apple Watch / Wearable Integration
**Effort:** Sprint 5 or post-MVP

- HealthKit read permission → pull step count, stand hours
- Adjust daily exercise recommendations based on activity level

---

### P-4 · Performance & Bundle Optimization
**Effort:** Ongoing

- Lazy-load Three.js (Challenges page only)
- Code-split GSAP plugins
- Target: Lighthouse Performance Score ≥ 85

---
---

## Security + Quality Standards (All Sprints)

Every PR must pass:

```bash
cd micromove-api && npx tsc --noEmit   # TypeScript check
npm run lint                            # ESLint
npm test                                # Vitest + Jest
```

Every new API route must have:
- [ ] `requireAuth` middleware
- [ ] Rate limiter applied
- [ ] `user_id` from `req.user!.id` (never `req.body`)
- [ ] `success()` / `error()` response helpers
- [ ] RLS policy on any new DB table

Every new UI feature must have:
- [ ] `data-testid` on interactive elements
- [ ] `prefers-reduced-motion` fallback on animations
- [ ] Plan gate checked both frontend AND backend

---

## File Change Index

| Sprint | Key Files Changed |
|---|---|
| S0 | `micromove-api/.env`, `app.ts` (CORS), `webhooks/stripe.ts`, `webhooks/razorpay.ts` |
| S1 | `src/pages/Auth/*.tsx`, `src/pages/Dashboard/*.tsx`, `src/hooks/useMissions.ts`, `init_user_data` trigger |
| S2 | `micromove-api/src/routes/challenges/`, `src/hooks/useChallenges.ts`, `src/pages/Challenges/Challenges.tsx` |
| S3 | `micromove-api/src/routes/ai.ts`, `src/pages/PainConditions/`, `src/pages/ExercisePlayer/`, Dashboard AI widget |
| S4 | `micromove-api/src/routes/reports/`, `src/pages/Progress/`, body recovery page, Resend email |
| S5 | `micromove-api/src/routes/teams/`, `src/pages/Team/`, `src/pages/Team/Analytics.tsx` |

---

## Metrics for Success

| Metric | Target |
|---|---|
| TypeScript errors | 0 |
| Open regression bugs | 0 |
| Plan gate bypasses | 0 (server-side enforced) |
| Lighthouse Performance | ≥ 85 |
| Lighthouse Accessibility | ≥ 90 |
| API p95 response time | < 400ms |
| Stripe/Razorpay webhook duplicate rows | 0 (idempotency) |
| Free → Basic conversion rate | Track from Sprint 1 launch |

---

## Branch Strategy

```
main            ← production (never commit directly)
dev             ← stable merge target
dev-V2          ← active development (all sprint work here)
feature/*       ← per-sprint feature branches, PR → dev-V2
```

```bash
# Start each sprint
git checkout dev-V2
git pull origin dev-V2

# After each sprint
git checkout dev && git merge dev-V2 --no-edit && git push origin dev
git checkout dev-V2
```
