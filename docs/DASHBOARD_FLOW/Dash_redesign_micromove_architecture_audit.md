# MicroMove Dashboard V2 — Complete Architecture & Development Audit

> **Audit Date:** 2026-06-29  
> **Auditor:** Lead Software Architect / Senior Full-Stack Engineer  
> **Codebase Root:** `/Users/sumit/Documents/Posture/Test`  
> **Method:** Full codebase inspection (frontend, backend, DB schema, migrations, hooks, services, types, agents)

---

## Deliverable 1 — Dashboard Purpose Analysis

### Primary Responsibility
The Dashboard is the **authenticated command center** — the first screen a user sees after login. Its job is to answer three questions instantly:
1. *"How am I doing today?"* — KPI ring cards, streak, pain
2. *"What should I do next?"* — Next Break countdown, Featured Exercise, Mission tasks
3. *"Am I improving over time?"* — Progress chart, Health Score, AI Insight

### Business Goals
| Goal | Dashboard contribution |
|------|------------------------|
| Retention | Daily streak motivation, mission gamification |
| Upsell | Premium blur-gate on Progress + AI Insight |
| Engagement | Realtime countdown, Live Timeline, badge celebration |
| Health Outcomes | Pain tracker delta, Hydration tracking |
| Virality | Streak sharing, team challenges (future) |

### User Actions That Originate Here
- ▶ **Start Break Now** → triggers exercise session
- **Snooze 10m** → delay next scheduled break
- **View Recommendations** → AI health page
- **View Full History** → /progress
- **Set up schedule** → /schedule (if no sessions)
- **Upgrade Banner** → /pricing
- **Drag-to-reorder widgets** → local UI only (no persistence yet)

### KPIs That Should Be Displayed
| KPI | Source | Current Status |
|-----|--------|----------------|
| Breaks Completed | `scheduled_sessions` | ✅ Live |
| Daily Streak | `user_streaks` | ✅ Live |
| Pain Reduction % | `user_metrics` + `progress_logs` | ✅ Live |
| Hydration glasses | **No table** | 🔴 Fake formula |
| Focus Score | Derived from health_score | 🟡 Hardcoded derivation |
| Time Moved Today | Session sum | ✅ Live |
| Health Score (0–100) | Computed formula | ✅ Live (basic+ only) |

### Information That Should NOT Be Here
- Raw SQL-level pain logs (belongs on /progress)
- Invoice/billing history (belongs on /settings)
- Full exercise library (belongs on /exercises)
- Admin analytics (belongs on admin dashboard)

### Realtime Data Requirements
| Data | Realtime Needed? | Implemented? |
|------|-----------------|--------------|
| Break countdown timer | Yes (client-side) | ✅ setInterval |
| Session status changes | Yes | ✅ Supabase channel |
| Badge earned | Yes | ✅ Supabase channel + toast |
| Streak updates | Yes | ✅ Supabase channel |
| Hydration log | Yes | 🔴 No table |
| Plan upgrade | Yes | ✅ Supabase channel |

---

## Deliverable 2 — Existing Project Audit

### ✅ Fully Implemented

#### Authentication
- **Files:** `auth.store.ts`, `src/pages/Auth/Login.tsx`, `AuthCallback.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`
- **Flow:** Email/password + magic-link via Supabase Auth. `onAuthStateChange` keeps Zustand store in sync. Backend `/api/auth/me` hydrates plan + role.
- **Tables:** `auth.users` (Supabase-managed), `profiles` (1-to-1 via trigger)
- **Limits:** No OAuth (Google/Apple) — schema supports it but not wired up

#### Exercise Engine
- **Files:** `src/pages/ExerciseLibrary/`, `src/hooks/useExercises.ts`, `micromove-api/src/routes/exercises/`
- **Features:** List, search (pg_trgm), play_count increment (RPC), plan-gated (`min_plan_required`), favorites
- **Tables:** `exercises`, `exercise_categories`, `exercise_media`, `exercise_tags`, `user_favourite_exercises`
- **Limits:** No video streaming; exercise_media URLs reference Supabase Storage but player is image-only

#### Badges & Gamification
- **Files:** `src/hooks/useBadges.ts`, `src/pages/Badges/Badges.tsx`, routes in `micromove-api/src/routes/badges/`
- **Features:** Badge list, user_badges, unnotified fetch, leaderboard, Lottie animations, realtime badge celebration toast
- **Tables:** `badges`, `user_badges`
- **Limits:** Badge awarding logic is not auto-triggered by DB trigger — must be called manually from session complete handler

#### Scheduling
- **Files:** `micromove-api/src/routes/schedule.ts`, `src/hooks/useScheduleSettings.ts`, `src/pages/Schedule/`
- **Features:** Create/update scheduled sessions, recurrence rules, goals
- **Tables:** `scheduled_sessions`, `recurrence_rules`, `workout_plans`

#### Dashboard Core
- **Files:** `Dashboard.tsx` (1,624 lines), `DashboardV2.css` (1,615 lines), `useDashboard.ts`, `useDashboardRealtime.ts`
- **Features:** Hero, Mission, KPI cards, Timeline, AI Insight, Featured Exercise, Recent Activity, Progress Chart, Badges, Motto Banner
- **API:** `GET /api/dashboard` → single RPC-style handler returning 9 data sections
- **Realtime:** 4 channels: streak, sessions, badges, plan

#### Settings & Notifications
- **Files:** `src/pages/Settings/`, `src/pages/Notifications/`, `micromove-api/src/routes/settings/`
- **Tables:** `user_settings`, `notification_preferences`
- **Features:** Theme, font, quiet hours, break intervals, notification toggles

#### Teams & Coach
- **Files:** `src/pages/TeamAdmin/`, `micromove-api/src/routes/teams/`
- **Tables:** `teams`, `team_members`, `coach_assignments`, `program_assignments`

#### Billing
- **Files:** `micromove-api/src/routes/billing/`, `micromove-api/src/routes/webhooks/`
- **Tables:** `subscriptions`, `subscription_plans`, `invoices`, `payment_transactions`, `payment_methods`, `coupons`
- **Features:** Stripe webhook handler, plan gating enforced at API level + frontend tier checks

#### Progress & Pain
- **Files:** `src/hooks/useProgress.ts`, `src/pages/Progress/ProgressPage.tsx`
- **Tables:** `progress_logs`, `user_metrics`, `goals`, `user_conditions`, `conditions`

---

### 🟡 Partially Implemented

#### Today's Mission
- **Progress:** Frontend renders mission list from `today_schedule` + hardcoded hydration task
- **Missing:**
  - No dedicated `missions` table — tasks are derived/hardcoded
  - Hydration goal item is fake (`Math.min(4, Math.round(breaksToday * 0.8))`)
  - XP value is computed client-side with `Math.max(earnedXp, 200)` — not persisted
  - No API for marking individual mission tasks as complete
- **Risk:** XP shown but never saved to DB

#### AI Health Insight Card
- **Progress:** UI renders with body diagram + animated risk bars (78% neck, 54% shoulders)
- **Missing:**
  - Risk percentages are **hardcoded** (`width: '78%'`, `width: '54%'`)
  - No AI API call — no OpenAI/Anthropic integration wired
  - Insight message is a simple conditional string based on pain_tracker presence
  - No body-region mapping from conditions → body heat map
- **Effort:** 2–3 weeks (LLM API + body-region condition mapping + caching)

#### Hydration Widget (KPI Card)
- **Progress:** UI renders `2/6` derived from `Math.round(breaks_today * 0.8)`
- **Missing:**
  - No `hydration_logs` table
  - No API for logging water intake
  - No notification trigger
  - No daily reset
- **Effort:** See Deliverable 8 for full design

#### Focus Score KPI
- **Progress:** UI renders derived value `Math.min(99, Math.round(health_score * 0.9))`
- **Missing:**
  - No real focus tracking data (eye breaks, Pomodoro sessions, keyboard activity)
  - Not a real metric — just health_score × 0.9
  - No API, no table
- **Effort:** 3–4 weeks if integrating app-level focus detection

#### Recent Badges Widget
- **Progress:** Renders 3 **hardcoded** Lottie badge items
- **Missing:**
  - Does NOT use `useBadges` hook or API data
  - No live badge data binding
  - Badge count "3 Unlocked" is hardcoded

#### Weekly Progress Chart — Monthly/6M Data
- **Progress:** Weekly ('W') tab uses real API data
- **Missing:**
  - Monthly and 6-month placeholders are completely hardcoded arrays (`PLACEHOLDER_MONTHLY`, `PLACEHOLDER_6M`)
  - API returns `monthly_progress` and `three_month_progress` but frontend ignores them
- **Fix:** 30 min — pass API data as props instead of PLACEHOLDER arrays

#### Draggable Widgets
- **Progress:** `DraggableItem` wrapper exists and works visually
- **Missing:**
  - Layout is NOT persisted — resets on page reload
  - No column/layout state saved to `user_settings.preferences`

#### Session Complete (session clock & XP award)
- **Progress:** Backend route `PATCH /api/dashboard/sessions/:id/complete` validates and updates session status
- **Missing:**
  - Streak engine relies on DB trigger (noted in code as "fires automatically") but **trigger SQL is not in the schema** — only schema-design comments
  - XP award after session completion is not implemented in API
  - No `session_start` → `session_complete` timer on the frontend dashboard

---

### 🔴 Missing Features

| Feature | Status | Notes |
|---------|--------|-------|
| **Hydration Module** | 🔴 No DB, no API | Entirely missing. See Deliverable 8 |
| **Sleep Tracking** | 🔴 No DB, no API | Hero status card shows "7h 20m" — hardcoded |
| **Posture Score** | 🔴 No DB, no API | Hero status card shows "Good" — hardcoded |
| **Recovery Score** | 🔴 Missing | Not referenced anywhere in codebase |
| **Real Focus Score** | 🔴 Missing | Derived hack only |
| **Body Status / Heatmap** | 🔴 Missing | AI card body diagram is static image |
| **Exercise Recommendations API** | 🔴 Missing | "View Recommendations" button links nowhere |
| **Push Notifications (FCM/APNS)** | 🔴 Missing | Schema has `push_breaks` flag but no push infra |
| **AI Coach / LLM Integration** | 🔴 Missing | No OpenAI/Claude calls anywhere |
| **Mission Persistence (XP save)** | 🔴 Missing | XP computed client-side, never stored |
| **Dashboard Layout Persistence** | 🔴 Missing | Draggable but not saved |
| **Cron Jobs (daily reset)** | 🔴 Missing | No scheduled functions found |
| **Streak Auto-Trigger** | 🟡 Schema comment only | Trigger SQL must be deployed |
| **Badge Auto-Award Trigger** | 🟡 Backend routes exist | Trigger not in deployment schema |
| **Snooze Break functionality** | 🔴 Missing | Button renders but has no handler |

---

## Deliverable 3 — Supabase Architecture Audit

### Authentication
Supabase-managed `auth.users`. Email OTP + magic-link. JWT tokens. Profile created via `handle_new_user()` trigger. `init_user_data()` trigger creates companion rows on `profiles` INSERT.

### Table Relationship Map
```
auth.users
  └─► profiles ──────────────────────────────────┐
         │                                         │
         ├─► user_settings                         │
         ├─► user_onboarding                       │
         ├─► notification_preferences              │
         ├─► user_streaks                          │
         ├─► user_metrics                          │
         ├─► goals                                 │
         ├─► progress_logs ──► goals              │
         │                  └─► exercises          │
         ├─► user_conditions ──► conditions        │
         ├─► user_badges ──────► badges            │
         ├─► team_members ─────► teams ────────────┤
         │         └─► coach_assignments            │
         │                    └─► program_assignments ──► program_templates
         ├─► scheduled_sessions ──► workout_plans
         │         └─► session_exercises ──► exercises ──► exercise_categories
         │                                              ├─► exercise_media
         │                                              ├─► exercise_restrictions ──► conditions
         │                                              └─► exercise_tags ──► tags
         └─► subscriptions ──► subscription_plans
                   ├─► invoices ──► invoice_items
                   ├─► payment_transactions
                   └─► payment_methods
```

### Table-by-Table Audit (Critical Tables)

#### `profiles` (36 tables total — see schema summary)
- **Purpose:** Extends `auth.users` 1-to-1
- **Key columns:** `id`, `username`, `display_name`, `avatar_url`, `role`, `plan`, `is_active`, `last_seen_at`
- **Missing:** No `timezone` column in schema definition (but code references `p.timezone` in overview.ts L88) — **schema drift risk**
- **Performance:** Indexed on `role`, `username`. Fine for current scale.

#### `user_streaks`
- **Purpose:** Denormalized streak counters for fast dashboard reads
- **Key:** `current_streak`, `longest_streak`, `last_active_date`, `total_sessions`, `total_points`
- **Risk:** `total_points` column exists but XP is never written from the API

#### `scheduled_sessions`
- **Purpose:** Every movement break a user schedules
- **Indexes:** `user_id`, `(user_id, scheduled_at DESC)`, `(user_id, status)`
- **Risk:** High write volume at scale — needs partitioning by `scheduled_at` year at >500k rows

#### `progress_logs`
- **Purpose:** Append-only time-series for pain_score, duration_sec, reps
- **Risk:** Will grow fastest of all tables. **No partitioning defined yet** — critical gap for 100k+ users

### Missing Tables (Required for V2)
| Missing Table | Priority | Deliverable |
|--------------|----------|-------------|
| `hydration_logs` | P0 | Deliverable 8 |
| `sleep_logs` | P1 | Phase 2 |
| `posture_scores` | P1 | Phase 2 |
| `focus_sessions` | P2 | Phase 3 |
| `ai_insights` | P2 | Phase 3 |
| `widget_layout_preferences` | P1 | Phase 2 |
| `mission_completions` | P1 | Phase 2 |
| `xp_transactions` | P1 | Phase 2 |

### RLS Assessment
- ✅ All 36 tables have RLS enabled
- ✅ Own-data policies correctly applied (user_id = auth.uid())
- ✅ Coach-view policies with `is_active` guard
- ⚠️ `profiles_select_coach` policy may return too many rows on large teams — needs row limit
- ⚠️ No admin bypass policy documented — service_role key should be used by backend (it is, via `supabaseAdmin`)

### Realtime Subscriptions (Enabled)
- `scheduled_sessions`, `progress_logs`, `user_badges`, `user_streaks`, `coach_assignments`, `subscriptions`, `invoices`

### Edge Functions
- None found in codebase — webhook handler runs as Express route in `micromove-api`
- **Gap:** No serverless Supabase Edge Functions for badge-award, streak-update, or cron jobs

### Cron Jobs
- **None implemented** — no `pg_cron` extension, no Edge Function scheduler
- **Critical gap:** Daily streak reset, hydration daily goal reset, nightly analytics aggregation all require cron

### Generated Types
- **Missing** — no `supabase gen types typescript` output found in `/src/types/`

---

## Deliverable 4 — API Audit

### Base URL
- Dev: `http://localhost:5001`
- Prod: env-configured (Render/Vercel)

### API Route Map

| Module | Routes | Auth | Status |
|--------|--------|------|--------|
| `POST /api/auth/login` | Login | Public | ✅ |
| `POST /api/auth/signup` | Register | Public | ✅ |
| `GET /api/auth/me` | Get profile + plan | Auth | ✅ |
| `GET /api/dashboard` | Full dashboard data | Auth | ✅ |
| `GET /api/dashboard/calendar` | Streak calendar | Auth | ✅ |
| `GET /api/dashboard/realtime-config` | Channel config | Auth | ✅ |
| `PATCH /api/dashboard/sessions/:id/complete` | Complete session | Auth | ✅ |
| `POST /api/dashboard/sessions/:id/start` | Start session | Auth | ✅ |
| `GET /api/dashboard/pain-logs` | Pain log history | Auth | ✅ |
| `POST /api/dashboard/pain-score` | Log pain score | Auth | ✅ |
| `GET /api/exercises` | List exercises | Auth | ✅ |
| `GET /api/exercises/:id` | Exercise detail | Auth | ✅ |
| `POST /api/exercises/:id/favourite` | Toggle favourite | Auth | ✅ |
| `GET /api/conditions` | Condition list | Auth | ✅ |
| `GET /api/badges` | All badges | Auth | ✅ |
| `GET /api/badges/me` | User badges | Auth | ✅ |
| `GET /api/badges/leaderboard` | Leaderboard | Auth | ✅ |
| `POST /api/badges/notify` | Mark notified | Auth | ✅ |
| `GET /api/progress` | Progress data | Auth | ✅ |
| `GET /api/schedule` | User schedule | Auth | ✅ |
| `POST /api/schedule` | Create session | Auth | ✅ |
| `GET /api/settings` | User settings | Auth | ✅ |
| `PUT /api/settings` | Update settings | Auth | ✅ |
| `GET /api/notifications` | Notifications | Auth | ✅ |
| `POST /api/billing/checkout` | Stripe checkout | Auth | ✅ |
| `POST /webhooks/stripe` | Stripe webhooks | Signed | ✅ |
| `GET /api/teams` | Team info | Auth | ✅ |
| `GET /api/integrations` | Integration config | Auth | ✅ |

### Missing APIs (Required for Dashboard V2)
| Missing API | Priority |
|-------------|----------|
| `POST /api/hydration/log` | P0 |
| `GET /api/hydration/today` | P0 |
| `GET /api/hydration/history` | P1 |
| `POST /api/sleep/log` | P1 |
| `POST /api/posture/score` | P1 |
| `GET /api/ai/insights` | P2 |
| `POST /api/missions/complete` | P1 |
| `POST /api/xp/award` | P1 |
| `GET /api/dashboard/layout` | P1 |
| `PUT /api/dashboard/layout` | P1 |
| `PATCH /api/snooze/:sessionId` | P1 |

### Broken APIs
- `GET /api/dashboard` → References `p.timezone` but `profiles` table has no `timezone` column in the documented schema — falls back to `'America/New_York'`
- Monthly/6M data returned in API response (`monthly_progress`, `three_month_progress`) but frontend ignores it

---

## Deliverable 5 — Backend Logic Audit

### Authentication
✅ JWT-based auth via Supabase. `requireAuth` middleware validates JWT, fetches user. Session refresh handled by Supabase client.

### Exercise Sessions (Break Flow)
✅ `POST /sessions/:id/start` → sets `in_progress`
✅ `PATCH /sessions/:id/complete` → validates 5-min window, sets `completed`, captures mood_after
🔴 No XP award on session complete
🔴 No badge evaluation triggered from API (schema mentions DB trigger but not deployed)

### Break Timer
🟡 Frontend-only countdown with `setInterval`. No server-side enforcement.

### XP System
🔴 `total_points` column exists in `user_streaks` but no write path. XP is computed in the frontend and displayed only.

### Badges
🟡 Badge catalog exists. `user_badges` table exists. `GET /api/badges/me` returns earned badges. **No automatic awarding mechanism** — backend `userBadges.ts` route has award logic but it's not called from session complete.

### Streaks
🟡 `user_streaks` table maintained. Dashboard reads it. Streak increment is referenced as "DB trigger" but trigger SQL is not in the migration files.

### Daily Reset
🔴 No cron job. No daily reset for breaks_today counter, hydration glass count, or mission state.

### Notifications
🟡 Email notification flags in `notification_preferences`. No push notification infrastructure (FCM/APNS). `GET /api/notifications` returns in-app records.

### Pain Tracking
✅ `POST /api/dashboard/pain-score` writes to `user_metrics` + `progress_logs`.
✅ Dashboard reads pain trend, computes reduction_pct.

### Analytics
🔴 No dedicated analytics service or event tracking (Mixpanel, Amplitude, PostHog, etc.)

### AI
🔴 No AI/LLM calls anywhere. AI Insight card returns conditional string logic only.

### Realtime
✅ 4 Supabase channels. `useDashboardRealtime.ts` manages subscriptions and cleanup.

### Edge Functions / Cron Jobs
🔴 None deployed. All async work happens in-request.

---

## Deliverable 6 — Frontend Data Binding Audit

### Data Sources Per Section

| Widget | Data Source | Status |
|--------|-------------|--------|
| Hero — Streak count | `stats.streak_days` (API) | ✅ Live |
| Hero — "50+ Exercises" | **Hardcoded** | 🔴 |
| Hero — "90s Per Break" | **Hardcoded** | 🔴 |
| Hero — "50% Less Pain" | **Hardcoded** | 🔴 |
| Hero — Health Score Orb | `data.health_score.score` (API, fallback 86) | ✅ Live |
| Hero — Status Card (Posture/Activity/Hydration/Sleep) | **All hardcoded** | 🔴 |
| Mission tasks | `today_schedule` (API) + hydration hardcoded | 🟡 |
| XP Points displayed | Client-computed, not stored | 🟡 |
| Next Break countdown | `next_session.scheduled_at` (API) | ✅ Live |
| Snooze button | **No handler** | 🔴 |
| Breaks KPI | `stats.breaks_today` / `breaks_target` (API) | ✅ Live |
| Pain Reduction KPI | `stats.pain_score` (API formula) | ✅ Live |
| Hydration KPI | `Math.round(breaks * 0.8)` fake | 🔴 |
| Focus Score KPI | `health_score * 0.9` fake | 🔴 |
| Streak widget | `stats.streak_days` + `completedDates` (API) | ✅ Live |
| Timeline nodes | `recent_activity` (API) + hardcoded fallbacks | 🟡 |
| AI Insight risk bars | **Hardcoded 78%, 54%** | 🔴 |
| Featured Exercise | **Hardcoded 3 exercises** | 🔴 |
| Recent Activity | `recent_activity` (API) | ✅ Live |
| Weekly chart | `weekly_progress` (API) | ✅ Live |
| Monthly/6M chart | **Hardcoded placeholder arrays** | 🔴 |
| Recent Badges | **Hardcoded 3 Lottie badges** | 🔴 |
| Bottom Stats (Total Breaks/Time/Pain) | Computed from weekly array | 🟡 |

### Technical Debt Summary
1. `Dashboard.tsx` is 1,624 lines — should be split into module files under `components/dashboard/`
2. Hero section props pass `data: any` — no TypeScript safety
3. Particle positions are hardcoded pixel coordinates — not responsive
4. Inline styles dominate — should be CSS classes
5. `DraggableItem` stores no layout state — useless UX

---

## Deliverable 7 — Widget-by-Widget Analysis

### 1. Hero Banner
| Attribute | Status |
|-----------|--------|
| Frontend | `HeroSection` in Dashboard.tsx:115-516 |
| DB table | `profiles`, `user_streaks` (streak only) |
| Realtime | ✅ streak via channel |
| Status card data | 🔴 All 4 items (Posture, Activity, Hydration, Sleep) hardcoded |
| Health Score Orb | ✅ from `health_score.score` |
| Ambient particles | ✅ Framer Motion |
| Loading state | ✅ DashboardSkeleton |
| Error state | 🟡 Falls back to 0 values |

### 2. Today's Mission
| Attribute | Status |
|-----------|--------|
| DB table | None dedicated |
| Data source | `today_schedule` + hardcoded hydration |
| XP persistence | 🔴 None |
| Hydration task | 🔴 Fake formula |
| Empty state | ✅ Shows link to /schedule |

### 3. Break Countdown
| Attribute | Status |
|-----------|--------|
| Data | `next_session` from API |
| Countdown | ✅ setInterval client-side |
| Snooze button | 🔴 No handler |
| Start button | 🟡 Calls `onStartBreak` prop but no modal/navigation |

### 4. Hydration KPI
| Attribute | Status |
|-----------|--------|
| DB table | 🔴 None |
| Data | Fake: `Math.round(breaks_today * 0.8)` |
| Logging | 🔴 None |
| Goal | Hardcoded `6` |

### 5. Pain Reduction KPI
| Attribute | Status |
|-----------|--------|
| DB table | `user_metrics`, `progress_logs` |
| Data | ✅ Real formula `(pain_score_30d_ago - current) / past` |
| Comparison | ✅ vs. yesterday |

### 6. Focus Score KPI
| Attribute | Status |
|-----------|--------|
| DB table | None |
| Data | `health_score * 0.9` client-side |
| Real tracking | 🔴 None |

### 7. Streak Widget
| Attribute | Status |
|-----------|--------|
| DB table | `user_streaks` |
| Period switching | ✅ Week/Month/Last Month/6M UI |
| Month/6M data | Computed client-side from `completedDates` |
| Realtime | ✅ via channel |

### 8. Activity Timeline
| Attribute | Status |
|-----------|--------|
| DB table | `scheduled_sessions` |
| Data | `recent_activity` + `nextSession` + hardcoded fallbacks |
| Wave animation | ✅ Framer Motion path draw |
| Node repulsion | ✅ Mouse physics |

### 9. AI Health Insight
| Attribute | Status |
|-----------|--------|
| LLM call | 🔴 None |
| Risk data | 🔴 Hardcoded 78%, 54% |
| Gating | ✅ Blurred for free users |
| Body diagram | ✅ Static image |

### 10. Featured Exercise
| Attribute | Status |
|-----------|--------|
| DB table | None used |
| Data | 3 hardcoded exercise images |
| Rotation | Client-side dots |
| Recommended by AI | 🔴 Not implemented |

### 11. Recent Activity
| Attribute | Status |
|-----------|--------|
| DB table | `scheduled_sessions` |
| Data | `recent_activity` (API, last 5 completed) |
| Loading state | ✅ Skeletons |
| Error state | ✅ Retry button |
| Empty state | ✅ CTA message |

### 12. Weekly Progress Chart
| Attribute | Status |
|-----------|--------|
| DB table | `scheduled_sessions` |
| Weekly data | ✅ Real API data |
| Monthly data | 🔴 Hardcoded placeholder |
| 6M data | 🔴 Hardcoded placeholder |
| Chart | ✅ Recharts AreaChart |

### 13. Recent Badges
| Attribute | Status |
|-----------|--------|
| DB table | `user_badges`, `badges` |
| Data | 🔴 Hardcoded — not from API |
| Lottie | ✅ Animated |
| Count | 🔴 Hardcoded "3 Unlocked" |

### 14. Bottom Wellness Banner
| Attribute | Status |
|-----------|--------|
| Content | Hardcoded motivational text |
| Personalization | None |
| CTA | None |

---

## Deliverable 8 — Hydration Module Architecture

### Database Schema

```sql
-- Daily hydration goal (per user, configurable)
CREATE TABLE hydration_goals (
    user_id        UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    daily_goal_ml  INTEGER NOT NULL DEFAULT 2000,   -- 2L default
    glass_size_ml  INTEGER NOT NULL DEFAULT 250,    -- 250ml per glass
    reminder_times TIME[] NOT NULL DEFAULT '{}',    -- ['09:00','11:00','14:00','16:00','18:00']
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Individual water intake logs (append-only)
CREATE TABLE hydration_logs (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    amount_ml    INTEGER NOT NULL DEFAULT 250,
    source       TEXT NOT NULL DEFAULT 'manual',  -- 'manual' | 'wearable' | 'apple_health' | 'google_fit'
    logged_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes        TEXT
);
CREATE INDEX idx_hydration_user_date ON hydration_logs(user_id, logged_at DESC);

-- Daily hydration summary (materialized for fast reads)
CREATE TABLE hydration_daily_summary (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    date          DATE NOT NULL,
    total_ml      INTEGER NOT NULL DEFAULT 0,
    glasses_count INTEGER NOT NULL DEFAULT 0,
    goal_met      BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (user_id, date)
);

-- Hydration achievements
CREATE TABLE hydration_achievements (
    id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    badge_id   UUID NOT NULL REFERENCES badges(id),
    earned_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, badge_id)
);

-- RLS
ALTER TABLE hydration_goals    ENABLE ROW LEVEL SECURITY;
ALTER TABLE hydration_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE hydration_daily_summary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hydration_own" ON hydration_goals            FOR ALL USING (user_id = auth.uid());
CREATE POLICY "hydration_logs_own" ON hydration_logs        FOR ALL USING (user_id = auth.uid());
CREATE POLICY "hydration_summary_own" ON hydration_daily_summary FOR ALL USING (user_id = auth.uid());
```

### APIs Required
```
GET  /api/hydration/today           → { glasses_count, goal_glasses, total_ml, goal_ml, pct }
POST /api/hydration/log             → { amount_ml?, source? } → logs intake
GET  /api/hydration/history?days=30 → daily summaries
PUT  /api/hydration/goal            → { daily_goal_ml, glass_size_ml }
GET  /api/hydration/stats           → streak, best day, avg
```

### Dashboard Widget
- Realtime: Supabase channel on `hydration_logs` → invalidate daily count
- Notification: Push at reminder_times if goal not met
- AI recommendation: "You're 3 glasses behind. Drink water before your next break."

### Future Integrations
- **Apple Health:** HealthKit `HKQuantityTypeIdentifierDietaryWater`
- **Google Fit:** `TYPE_HYDRATION` data type
- **WatchOS:** Complication showing hydration %
- **WearOS:** Tile with quick-log button
- **Smart Bottles:** BLE integration via Web Bluetooth API

---

## Deliverable 9 — UI/UX Review

### Visual Hierarchy
✅ Hero dominates correctly (380px)
✅ KPI cards in a clear 5-column grid
✅ Section progression: Action → Metrics → History → Progress
🟡 Mission card XP badge competes visually with countdown card — needs more separation

### Spacing & Grid
✅ 24px gap between sections
✅ 14px gap within sections
🟡 Mobile: no responsive breakpoints defined below 768px — everything will break

### Typography
✅ Syne (display) + Inter (body) — premium combination
✅ Font weights 400/600/700/800/900 used correctly
🔴 Fonts loaded via CSS `@import` not `next/font` or `<link preload>` — flash of unstyled text possible

### Accessibility
🔴 Hero character image has `alt=""` — not descriptive for screen readers
🔴 Ambient particles have no `aria-hidden` attribute
🔴 Interactive timeline dots have no keyboard focus state
🔴 Snooze/Start buttons lack `aria-label`
🟡 Color contrast on `--dv2-muted` (#9BA1B5 on #080A14) needs WCAG check

### Dark Mode
✅ Dark-only design. No light mode supported.

### Animations & Micro-interactions
✅ Framer Motion spring physics on card tilt
✅ Animated wave path draw on timeline
✅ Lottie badge animations
✅ Cursor spotlight radial gradient
✅ Node repulsion physics
🟡 `charIdle` CSS animation conflicts with Framer Motion x/y MotionValues on the same element

### Information Density
🟡 Hero panel is slightly too tall (380px) relative to page height on 768px screens
✅ KPI cards are compact and scannable
✅ Timeline is clear and progressive

### Loading States
✅ `DashboardSkeleton` renders 3 SkeletonBox blocks
🟡 Individual widget loading states missing — skeleton only fires for entire dashboard

### Error States
✅ Recent Activity has retry button
🟡 All other widgets fall back silently with 0/default values — no error UI

### Gamification & Motivation
✅ Streak fire emoji + day count
✅ XP hex badge on mission
✅ Lottie badge animations
✅ "Live Feed" tag on timeline
🔴 No confetti/celebration on daily goal completion
🔴 No social sharing hooks

---

## Deliverable 10 — Security Audit

### Authentication
✅ JWT validated server-side in `requireAuth` middleware
✅ Session managed by Supabase — not rolling own auth
✅ `supabaseAdmin` uses `service_role` — correct for server-to-DB
⚠️ **ANON KEY exposed in `.env.development`** — ensure `.env.*` files are in `.gitignore` ✅ (confirmed)

### RLS
✅ All 36 tables have RLS enabled
✅ Own-data pattern consistent
⚠️ `exercises_all_admin` policy uses `FROM profiles` — N+1 risk at scale; consider JWT claim instead

### Rate Limiting
✅ `generalLimiter` applied globally
✅ `writeLimiter` on session complete
✅ Auth routes have stricter limits
🟡 No per-IP tracking beyond express-rate-limit — consider Redis at scale

### Input Validation
✅ `express-validator` on request bodies
✅ HPP (parameter pollution protection) middleware
✅ `mongoSanitize` middleware (defense-in-depth)
✅ JSON body size limited to `10kb`

### CORS
✅ Allowlist-based CORS with regex for Netlify/Vercel preview URLs
🟡 `true` CORS in development — acceptable

### Stripe Webhooks
✅ Raw body preserved before JSON middleware
✅ Signature verification should be in webhook handler (verify this is implemented)

### XSS
✅ React renders are safe by default (JSX)
✅ Helmet middleware sets security headers
🟡 `innerHTML` used in badge celebration toast (`useDashboardRealtime.ts:31`) — **XSS vector** if badge data were ever user-controlled

### SQL Injection
✅ All DB queries use Supabase client parameterized queries
✅ No raw SQL strings from user input

### Session Validation
✅ `completed_at` timestamp validated within ±5 minutes to prevent cheating
✅ Session ownership check on complete

### Critical Security Issues
1. 🔴 **Badge toast innerHTML** (line 31, `useDashboardRealtime.ts`) — use DOM APIs instead
2. 🟡 **No CSRF protection** — API is JWT-only so less critical, but document it
3. 🟡 **Supabase anon key** in frontend env — acceptable (anon key is meant to be public, RLS is the protection)

---

## Deliverable 11 — Scalability Audit

### At 10K Users
✅ Current architecture handles this comfortably
✅ Supabase Postgres on their managed infra
✅ Indexes cover all FK and filter patterns
🟡 `progress_logs` will have ~30M rows — add partial indexes on recent data

### At 100K Users
⚠️ `GET /api/dashboard` makes 8 parallel DB queries per load — acceptable now, but add Redis caching layer
⚠️ Realtime: Supabase limits concurrent connections on Free tier (200 concurrent)
⚠️ `scheduled_sessions` will have ~100M rows — partition by `(user_id, year)` or `scheduled_at` range
⚠️ Streak recalculation on each dashboard load needs to be cached

### At 1M Users
🔴 Single Supabase project will not scale to 1M concurrent users without:
  - Read replicas
  - `progress_logs` time-series partitioning (monthly/annual)
  - Redis for session caching + rate limiting
  - CDN for exercise media
  - Separate analytics database (ClickHouse/BigQuery)
  - Queue system (BullMQ/SQS) for badge awarding, notifications
  - Horizontal API scaling (Render/Railway clusters)

### Key Bottlenecks
| Bottleneck | Impact | Fix |
|-----------|--------|-----|
| `progress_logs` table growth | High | Partition by year |
| 8 DB queries per dashboard load | Medium | Redis cache, 30s TTL |
| Supabase Realtime at scale | High | Migrate to Ably/Pusher at 10k+ concurrent |
| No CDN for exercise media | Medium | Supabase Storage + CloudFront |
| No background job queue | High | BullMQ for async badge/XP logic |
| No analytics pipeline | Medium | PostHog or ClickHouse |

---

## Deliverable 12 — Future Roadmap

### Modules to Design Now (to avoid refactoring later)

| Module | Priority | Timeline |
|--------|----------|----------|
| **Hydration complete system** | P0 | Phase 2 |
| **XP/Points ledger** (`xp_transactions`) | P0 | Phase 2 |
| **Dashboard layout persistence** | P1 | Phase 2 |
| **Sleep logging** | P1 | Phase 2 |
| **AI Coach (LLM)** | P1 | Phase 3 |
| **Push Notifications (FCM)** | P1 | Phase 2 |
| **Posture camera detection** | P2 | Phase 3 |
| **Apple Health / Google Fit sync** | P2 | Phase 3 |
| **Company/Admin Dashboard** | P1 | Phase 3 |
| **Leaderboards with privacy controls** (schema exists) | P1 | Phase 2 |
| **Challenges system** (page exists, schema missing) | P1 | Phase 2 |
| **Wearables (WatchOS/WearOS)** | P2 | Phase 4 |
| **Google Calendar integration** | P2 | Phase 3 |
| **Slack/Teams break reminder** | P2 | Phase 3 |
| **Manager analytics report** | P2 | Phase 4 |
| **Recovery Score** | P2 | Phase 3 |
| **Camera-based posture (ML)** | P3 | Phase 4 |

### Architecture Decisions to Lock In Now
1. **XP ledger design** — use `xp_transactions` append-only table (like `payment_transactions`)
2. **Event bus** — design all state changes to emit events (session_completed, badge_earned, xp_awarded) for future decoupling
3. **AI cache layer** — cache LLM responses in `ai_insights` table with TTL to control costs
4. **Widget config shape** — define `widget_layout_preferences` JSONB schema now before more widgets are added

---

## Deliverable 13 — Agents & Skills Audit

### Existing Agent System
The project uses a comprehensive `.agent/` configuration system:

| Agent | Purpose | Coverage |
|-------|---------|----------|
| `orchestrator` | Multi-domain coordination | ✅ Well-defined |
| `frontend-specialist` | React/UI | ✅ |
| `mobile-developer` | iOS/Android | ✅ |
| `backend-specialist` | API/DB | ✅ |
| `security-auditor` | Vulnerability scanning | ✅ |
| `debugger` | Problem investigation | ✅ |
| `project-planner` | Planning mode | ✅ |

### Skills Coverage
Comprehensive coverage: `clean-code`, `brainstorming`, `frontend-design`, `mobile-design`, `api-patterns`, `database-design`, `testing-patterns`, `tdd-workflow`, `react-best-practices`, `tailwind-patterns`, `supabase-postgres-best-practices`, `performance-profiling`, `vulnerability-scanner`, `webapp-testing`, `seo-fundamentals`, `geo-fundamentals`, etc.

### Missing Specialists for V2
| Missing Agent | Why Needed |
|--------------|------------|
| `ai-integration-specialist` | LLM prompt engineering, cost control |
| `animation-engineer` | GSAP/Framer Motion optimization |
| `data-engineer` | Progress_logs partitioning, analytics pipeline |
| `notification-specialist` | Push notification infra, FCM, quiet hours |

### Agent Collaboration Model for V2
```
orchestrator
├── frontend-specialist (Dashboard widgets, responsive)
├── backend-specialist (API endpoints, session logic)
├── database-design (hydration schema, xp_transactions)
├── ai-integration-specialist (LLM insight generation)
└── security-auditor (XSS badge toast, RLS review)
```

---

## Deliverable 14 — Production Readiness Report

| Feature | Status | Reason |
|---------|--------|--------|
| Authentication | 🟢 Ready | JWT, email OTP, magic-link, refresh |
| Exercise Library | 🟢 Ready | CRUD, search, plan gates |
| Dashboard Core UI | 🟡 Needs Improvement | Hardcoded widgets, no snooze |
| Break Timer | 🟡 Needs Improvement | Client-only, no server enforcement |
| Streak System | 🟡 Needs Improvement | Trigger SQL not deployed |
| Badge System | 🟡 Needs Improvement | Award logic not auto-triggered |
| XP System | 🔴 Missing | Never persisted |
| Hydration | 🔴 Missing | Fake formula |
| Sleep Tracking | 🔴 Missing | Hardcoded |
| Posture Score | 🔴 Missing | Hardcoded |
| Focus Score | 🔴 Missing | Derived hack |
| AI Insights | 🔴 Missing | No LLM integration |
| Push Notifications | 🔴 Missing | Schema only |
| Cron Jobs | 🔴 Missing | No daily reset |
| Billing/Stripe | 🟢 Ready | Full Stripe webhook flow |
| RLS Security | 🟢 Ready | All 36 tables covered |
| Rate Limiting | 🟢 Ready | Global + route-specific |
| CORS | 🟢 Ready | Allowlist with preview URLs |
| Teams | 🟢 Ready | Members, coach assignments |
| Progress Page | 🟢 Ready | Charts, logs |
| Settings | 🟢 Ready | Full settings CRUD |
| Mobile Responsive | 🔴 Missing | No breakpoints below 768px |
| Accessibility | 🔴 Missing | Missing aria attributes |

---

## Deliverable 15 — Implementation Roadmap

### Phase 1 — Core MVP Cleanup (2–3 weeks)

**Frontend:**
- [ ] Bind Recent Badges to real API data
- [ ] Use API monthly/3M data for chart — remove hardcoded placeholders
- [ ] Add Snooze break handler (PATCH /api/schedule/snooze/:id)
- [ ] Add aria-hidden to particles, aria-labels to buttons
- [ ] Fix badge toast to use DOM API (security fix)

**Backend:**
- [ ] Deploy streak-update trigger SQL to Supabase
- [ ] Wire badge awarding in session complete handler
- [ ] Add XP award to session complete (write to `user_streaks.total_points`)
- [ ] Add `timezone` column to `profiles` table via migration

**Database:**
- [ ] Run `supabase gen types typescript` and commit output
- [ ] Add `timezone` column migration for `profiles`

---

### Phase 2 — Dashboard Intelligence (4–6 weeks)

**Hydration Module:**
- [ ] Create `hydration_logs`, `hydration_goals`, `hydration_daily_summary` tables
- [ ] API: GET/POST hydration endpoints
- [ ] Wire Hydration KPI to real data
- [ ] Realtime channel for hydration updates

**XP Ledger:**
- [ ] Create `xp_transactions` table
- [ ] Award XP on: session complete, streak milestone, daily goal
- [ ] Dashboard displays real XP

**Dashboard Layout:**
- [ ] Create `widget_layout_preferences` column in `user_settings.preferences`
- [ ] Persist draggable widget positions on drop

**Sleep & Posture:**
- [ ] Create `sleep_logs` table
- [ ] Create `posture_scores` table
- [ ] Manual entry UI in dashboard (connect hero card status items)
- [ ] APIs for logging + retrieval

**Missions:**
- [ ] Create `mission_completions` table
- [ ] API to mark missions complete
- [ ] Daily mission reset via cron job

**Cron Jobs:**
- [ ] Implement Supabase Edge Function scheduler for daily reset
- [ ] Daily hydration goal reset
- [ ] Weekly streak email digest

---

### Phase 3 — AI & Gamification (6–8 weeks)

**AI Coach:**
- [ ] Create `ai_insights` table with TTL/caching
- [ ] Integrate OpenAI API for body-region insight generation
- [ ] Wire AI Insight card to real LLM response
- [ ] Exercise recommendation engine based on pain conditions + history

**Focus Score:**
- [ ] Define real focus tracking methodology (break frequency + duration)
- [ ] Create `focus_sessions` table
- [ ] API + dashboard widget

**Push Notifications:**
- [ ] Integrate Firebase Cloud Messaging
- [ ] Implement hydration reminders
- [ ] Implement break reminders
- [ ] Respect `notification_preferences` quiet hours

**Company Dashboard:**
- [ ] Admin view: team member compliance, average breaks, pain trends
- [ ] Manager report: weekly PDF export
- [ ] Team leaderboard (schema exists)

---

### Phase 4 — Enterprise Features (8–12 weeks)

- Apple Health / Google Fit integration
- Slack / Microsoft Teams break reminders
- Camera-based posture detection (TensorFlow.js PoseNet)
- WatchOS / WearOS native complications
- Google Calendar / Outlook sync
- Multi-org enterprise portal
- White-label support

---

## Deliverable 16 — Final Executive Summary

| Dimension | Score | Rationale |
|-----------|-------|-----------|
| **Overall Project Health** | **62/100** | Strong foundation; significant hardcoded data + missing modules drag score |
| **Dashboard Readiness** | **55/100** | Hero + KPI + Activity are live; Hydration/Sleep/Posture/AI/Badges all fake |
| **Backend Readiness** | **72/100** | Well-structured Express API, good RLS, missing XP/cron/triggers |
| **Supabase Readiness** | **68/100** | Schema is excellent; triggers not deployed, no Edge Functions, no generated types |
| **UI/UX Readiness** | **74/100** | Visually premium; accessibility gaps, hardcoded content, no mobile responsive |
| **Security Readiness** | **76/100** | Solid RLS, rate limiting, JWT; innerHTML XSS in badge toast, need audit |
| **Scalability Readiness** | **52/100** | No partitioning, no caching, no queue, Realtime won't scale past 10k |

### Technical Debt Summary
1. **1,624-line `Dashboard.tsx`** — must be split into feature modules
2. **12 hardcoded data points** in dashboard widgets — all must be API-driven
3. **Missing streak/badge DB triggers** — schema defines them but they're not deployed
4. **No `progress_logs` partitioning** — will become critical at 100k users
5. **No XP persistence** — entire gamification layer is display-only
6. **Monthly/6M chart placeholders** — API returns data but frontend ignores it

### Highest-Risk Architectural Issues
1. 🔴 `progress_logs` has no partitioning — time bomb at scale
2. 🔴 XP never persisted — gamification is fake
3. 🔴 Streak trigger not deployed — streak may break on new user activity
4. 🔴 No daily reset cron — `breaks_today` counter not resetting
5. 🟡 Badge toast innerHTML — XSS vector

### Top 25 Development Tasks (Priority Order)
| # | Task | Effort |
|---|------|--------|
| 1 | Fix badge toast innerHTML (security) | 1hr |
| 2 | Deploy streak-update DB trigger | 2hr |
| 3 | Wire badge award in session complete | 4hr |
| 4 | Add XP write to session complete | 4hr |
| 5 | Add `timezone` migration to `profiles` | 1hr |
| 6 | Bind Recent Badges widget to API | 3hr |
| 7 | Use API monthly/3M data in chart | 2hr |
| 8 | Implement Snooze handler | 4hr |
| 9 | Add accessibility attributes (aria) | 3hr |
| 10 | Run `supabase gen types` + commit | 1hr |
| 11 | Create `hydration_logs` + API | 2d |
| 12 | Wire Hydration KPI to real data | 4hr |
| 13 | Create `xp_transactions` table + API | 1d |
| 14 | Persist dashboard widget layout | 1d |
| 15 | Create `sleep_logs` table + entry UI | 2d |
| 16 | Create `posture_scores` table + UI | 2d |
| 17 | Create `mission_completions` + API | 2d |
| 18 | Daily reset cron (Edge Function) | 1d |
| 19 | Partition `progress_logs` by year | 4hr |
| 20 | Add Redis caching to dashboard API | 2d |
| 21 | Split Dashboard.tsx into modules | 2d |
| 22 | Mobile responsive CSS breakpoints | 2d |
| 23 | OpenAI AI Insight integration | 1w |
| 24 | FCM push notification infra | 1w |
| 25 | Body-region heatmap from conditions | 3d |
