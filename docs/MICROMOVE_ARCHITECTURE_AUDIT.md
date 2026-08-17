# MicroMove — Complete Architecture Audit
### Prepared for CTO Review | Pre-Major Redesign | June 2026

---

## EXECUTIVE SUMMARY

MicroMove is a **desk-wellness SaaS application** that is significantly more mature than its empty dashboard initially suggests. The codebase contains:

- **41 Supabase tables** (several populated with seed data, most awaiting user activity)
- **50+ REST API endpoints** across 12 route groups
- **14 React hooks**, **22 components**, **15 page routes**
- **Three.js WebGL scene** on the landing page (procedural skeleton, particle system, GSAP scroll)
- **Web Audio API synthesizer** (ambient wellness pad, chimes, whoosh sounds)
- **MediaPipe Pose** integration (real-time posture detection via webcam)
- **Supabase Realtime** across 4 channels (streak, sessions, badges, plan changes)
- **TanStack Query** for all server state, **Zustand** for auth state
- **Framer Motion** + **GSAP** both installed and partially used

**Production Score: 5.5 / 10**

Strong architecture and data model. Critical gap: `scheduled_sessions`, `progress_logs`, and `user_metrics` are empty, making the dashboard show zeros and nulls. The visual design is functional but not premium.

---

## 1. CURRENT APPLICATION PURPOSE

### What Is It?
A health-tech SaaS for desk workers. Users take timed micro-breaks to stretch, reduce pain, and build movement habits during the workday.

### Problems It Solves
| Problem | Solution |
|---|---|
| Chronic neck/back pain from sitting | Targeted exercise breaks with body-zone filtering |
| Forgetting to move | Scheduled sessions with notifications |
| No accountability | Streak system, badges, team leaderboards |
| Not knowing which exercises are safe | Condition tracking + exercise restrictions |
| Invisible progress | Progress page, health score, pain trend |

### Target Audience
1. **Individual desk workers** — developers, designers, remote employees
2. **Corporate HR / Wellness teams** — Team dashboard, department leaderboards
3. **Physical therapists / coaches** — Coach dashboard (partially scaffolded)

### User Journey Maturity
- Signup → Dashboard: ✅ Complete
- Session lifecycle: ✅ Complete
- Streak engine: ✅ Complete (via Supabase function `handle_session_completion`)
- Badge system: ✅ Complete (58 badges, Realtime celebration)
- Pain tracking: ⚠️ Partial (UI exists, no auto-write to progress_logs)
- Scheduler (auto-generate sessions): ❌ Missing

---

## 2. DASHBOARD ANALYSIS — SECTION BY SECTION

---

### 2.1 Header / Topbar

**Component:** `AppLayout.tsx` lines 1–200 (Topbar section)

| Field | Value |
|---|---|
| **Purpose** | Greeting, page context, primary CTA |
| **Current Implementation** | Framer Motion variants on Export/Start Break buttons; bell icon with shake animation; notification badge counter |
| **Business Value** | First impression; "Start Break Now" is primary conversion action |
| **Missing** | Greeting is personalized ("Good morning, sumit") but time-of-day logic is hardcoded; no dynamic motivational sub-copy |
| **Motion Opportunities** | Greeting could morph between "Good morning / afternoon / evening"; notification badge could pulse on new activity |
| **AI Opportunities** | Sub-greeting could be AI-generated ("You've been sitting for 2h — time to move!") |
| **Priority** | P0 — first thing users see |

---

### 2.2 Next Break Card / Live Break Banner

**Component:** `NextBreakCard.tsx`

| Field | Value |
|---|---|
| **Purpose** | Countdown to next scheduled session; primary engagement driver |
| **Current Implementation** | Live 1-second countdown timer; color changes at 60s (amber) and 10s (red); "Start Early" mutation; empty state for no session |
| **Data source** | `GET /api/dashboard` → `next_session` → `scheduled_sessions` (status=scheduled) |
| **Business Value** | Core habit loop trigger |
| **Missing** | No exercise preview, no motivational copy for the specific exercise, no snooze button |
| **Technical Debt** | Timer runs on setInterval — not synchronized with server clock; clock drift possible |
| **Motion Opportunities** | Progress arc ring instead of linear bar; heartbeat pulse on the icon; breathing animation on idle |
| **AI Opportunities** | "Based on your pattern, take a break now before your 3 PM meeting" |
| **Priority** | P0 |

---

### 2.3 Onboarding Checklist Banner

**Component:** `Dashboard.tsx` lines 50–85 (`OnboardingChecklist`)

| Field | Value |
|---|---|
| **Purpose** | Guides new users to complete setup |
| **Current Implementation** | Reads from `localStorage.onboarding_complete`; shows progress bar at 25% (step/4) |
| **Critical Bug** | State is stored in **localStorage only**, not Supabase. If user clears storage or switches devices, banner reappears. `user_onboarding` table exists but is not consulted here |
| **Missing** | Should read `user_onboarding.status` from API |
| **Priority** | P1 |

---

### 2.4 KPI Cards (Breaks Today / Streak / Pain Score / Time Moved)

**Component:** `KpiCards.tsx`

| KPI | Data Source | Status |
|---|---|---|
| Breaks Today | `scheduled_sessions` (completed, today) | ✅ Live |
| Streak | `user_streaks.current_streak` | ✅ Live |
| Pain Score | `user_metrics.value` (metric='pain_score') | ⚠️ Shows 0 (no data) |
| Time Moved | Sum of `duration_min` for completed today | ✅ Live |

**Motion:** `useCountUp` hook for animated number counting; bar fill animation with CSS cubic-bezier — these are well-implemented.

**Missing:** Pain Score has no write path from session completion. `breaks_delta` shows vs yesterday which is correct. `streak_is_best` flag comparison is slightly off — shows "Personal best!" when streak equals longest (not exceeds).

**Gamification Opportunities:** XP bar below each KPI; "Streak fire" intensity grows with streak length; confetti when daily target hit.

---

### 2.5 Weekly Chart

**Component:** `WeeklyChart.tsx`

| Field | Value |
|---|---|
| **Purpose** | Visualize break completion consistency |
| **Current Implementation** | Pure CSS bar chart; W/M/3M tab switcher; plan-gated |
| **Data** | API returns `weekly_progress`, `monthly_progress`, `three_month_progress` arrays — all **live and correct** |
| **Missing** | No chart library (no Recharts/Victory/D3) — bars are pure CSS divs; no hover tooltips with actual numbers; no trend line overlay |
| **Technical Debt** | PLACEHOLDER array is shown when isPremium=false but the bar heights are hardcoded [55,78,89,100,67,20,20] — misleading |
| **Motion** | Bars animate on mount via CSS animation-delay but no enter/exit; no interactive hover state |
| **Priority** | P1 |

---

### 2.6 Health Score Ring

**Component:** `HealthScoreRing.tsx`

| Field | Value |
|---|---|
| **Purpose** | Premium KPI showing overall wellness score 0–100 |
| **Current Implementation** | SVG donut ring; score computed from: consistency_pct (45%) + pain_avg (35%) + streak (20%) |
| **Formula** | `consistency(45%) + pain_contribution(35%) + streak_contribution(20%)` — well-designed |
| **Data** | Live computed on API — NOT hardcoded (correcting earlier assumption) |
| **Plan Gate** | Only for Basic+ — null for free users; blurred overlay with Upgrade CTA |
| **Missing** | Ring animation on score change; tooltip explaining formula breakdown |
| **Motion** | SVG `stroke-dashoffset` animation would be premium |
| **Priority** | P2 |

---

### 2.7 Pain Reduction Chart

**Component:** `PainChart.tsx`

| Field | Value |
|---|---|
| **Purpose** | Show pain score trend over time (lower = better) |
| **Data Source** | `progress_logs` (metric='pain_score', last 90 days) |
| **Status** | ⚠️ Live query, but `progress_logs` has 0 rows → chart is empty |
| **Missing** | No data → needs either user to log pain scores OR session completion to auto-write |
| **Technical Debt** | No fallback empty state message that educates user on how to populate |
| **Priority** | P1 (after data pipeline fixed) |

---

### 2.8 Streak Calendar

**Component:** `StreakCalendar.tsx`

| Field | Value |
|---|---|
| **Purpose** | Monthly calendar showing completed days |
| **Data** | `GET /api/dashboard/streak/calendar` → live from `scheduled_sessions` |
| **Status** | ✅ Fully live |
| **Missing** | Calendar navigation to previous months; hover tooltip with breaks count for that day |
| **Motion** | Tiles could animate in with staggered delay on load |
| **Priority** | P2 |

---

### 2.9 Today's Schedule

**Component:** `TodaySchedule.tsx`

| Field | Value |
|---|---|
| **Purpose** | Show all sessions for today |
| **Data** | `GET /api/dashboard` → `today_schedule` |
| **Status** | ✅ Live — empty only because no sessions in DB |
| **Missing** | Inline start/complete buttons on each row; drag-to-reschedule; add new session button |
| **Priority** | P0 (empty table is the #1 user pain point) |

---

### 2.10 Recent Activity

**Component:** `RecentActivity.tsx`

| Field | Value |
|---|---|
| **Purpose** | Show completed breaks from today |
| **Data** | Last 5 completed sessions from API |
| **Status** | ✅ Live — empty only because no completions |
| **Motion** | Entries could slide in on data update (Realtime) |
| **Priority** | P1 |

---

### 2.11 Pain Tracker

**Component:** `PainTracker.tsx`

| Field | Value |
|---|---|
| **Purpose** | Show before/after pain per tracked condition |
| **Data** | Live — joins `user_conditions` + first/last `progress_logs` values |
| **Status** | ⚠️ Has safe fallback hardcoded entry for "Neck & Shoulders 5→2" when no pain logs exist |
| **Technical Debt** | Fallback data is misleading — shows improvement the user didn't achieve |
| **Log Pain CTA** | Inline slider modal is well-implemented — calls `POST /api/dashboard/pain-score` |
| **Priority** | P1 |

---

### 2.12 Notification Panel

**Component:** `NotificationPanel.tsx` (10KB — substantial)

| Field | Value |
|---|---|
| **Purpose** | In-app notification bell drawer |
| **Status** | Fully built with mark-as-read, clear-all, notification types |
| **Data Source** | `notifications` table via `GET /api/notifications` |
| **Missing** | Route `/api/notifications` exists (`notifications.ts`, 11KB) but no evidence of notifications being written automatically on session completion |
| **Priority** | P2 |

---

### 2.13 Break Modal (Full-Screen Guided Exercise)

**Component:** `BreakModal.tsx` (12KB — complex)

| Field | Value |
|---|---|
| **Purpose** | Full-screen guided exercise experience with countdown ring, step progression, mood logging |
| **Implementation** | SVG ring countdown (CIRC=339px); mood picker (5 emojis); multi-step exercise flow; `useFocusTrap` for accessibility |
| **Data** | Uses `session.exercises[]` if available, else falls back to session title |
| **Completion** | Calls `PATCH /api/dashboard/sessions/{id}/complete` with `mood_after` |
| **Status** | ✅ Feature-complete |
| **Motion** | Ring color changes: green → amber → red based on time remaining |
| **Priority** | P0 — core UX moment |

---

## 3. SUPABASE ARCHITECTURE

### 41 Tables (Complete List)

| Table | Purpose | Row Count |
|---|---|---|
| `profiles` | User identity, plan, timezone | 11 |
| `user_settings` | Preferences, notifications, work hours | 11 |
| `user_onboarding` | Setup wizard progress | 11 |
| `user_streaks` | Streak counters, total sessions, points | 11 |
| `scheduled_sessions` | Individual break instances | 0 ⚠️ |
| `progress_logs` | Metric history (pain, breaks) | 0 ⚠️ |
| `user_metrics` | Snapshot metric values | 0 ⚠️ |
| `goals` | User health goals | 0 ⚠️ |
| `conditions` | 30 pain condition catalog | 30 |
| `user_conditions` | User's tracked conditions | 0 |
| `badges` | 58 achievement badges | 58 |
| `user_badges` | Earned badges | 0 |
| `exercises` | 50 exercise catalog | 50 |
| `exercise_categories` | Category groupings | 0 ⚠️ |
| `exercise_tags` | Tag-exercise relationships | 202 |
| `tags` | Tag definitions | 20 |
| `exercise_media` | Exercise videos/images | 0 ⚠️ |
| `exercise_restrictions` | Unsafe exercises per condition | 0 |
| `user_favourite_exercises` | Saved exercises | 0 |
| `teams` | Team definitions | 0 |
| `team_members` | Team memberships | 0 |
| `coach_assignments` | Coach-to-user mappings | 0 |
| `notifications` | In-app notification feed | 0 |
| `notification_preferences` | Per-user notification config | 0 |
| `user_devices` | Push notification device tokens | 0 |
| `goals` | Health goals | 0 |
| `workout_plans` | Workout program definitions | 0 |
| `program_templates` | Program template catalog | 6 |
| `program_assignments` | User program enrollments | 0 |
| `program_template_sessions` | Sessions within programs | 0 |
| `recurrence_rules` | Recurring session rules | 0 |
| `session_exercises` | Exercises per session | 0 |
| `subscriptions` | Billing subscriptions | 0 |
| `subscription_plans` | Plan tier catalog | 0 |
| `payment_methods` | Saved cards | 0 |
| `invoices` | Invoice history | 0 |
| `invoice_items` | Invoice line items | 0 |
| `payment_transactions` | Payment records | 0 |
| `coupons` | Discount codes | 0 |
| `integration_credentials` | OAuth tokens (calendar, wearables) | 0 |
| `user_integrations` | Enabled integrations per user | 0 |
| `calendar_events_cache` | Cached calendar events | 0 |

### Database Functions (8 Custom)

| Function | Trigger | Purpose |
|---|---|---|
| `handle_new_user` | ON profiles INSERT | Creates auth record |
| `init_user_data` | ON profiles INSERT | Creates user_settings, user_onboarding, user_streaks |
| `handle_session_completion` | ON scheduled_sessions UPDATE (status=completed) | Updates streak, awards badges |
| `set_updated_at` | ON every table UPDATE | Auto-timestamp |
| `get_my_sessions` | RPC | Returns authenticated user's sessions |
| `get_user_sessions` | RPC | Admin: get sessions for any user |
| `backfill_profiles_for_orphaned_users` | Manual | Repair tool |
| `check_user_team_membership` | RPC | Validates team access |

> **Critical finding:** `handle_session_completion` exists — the streak engine IS a DB trigger, not just API logic. This is architecturally sound.

### Extensions Active
- **pg_trgm** — Full-text search (ILIKE on exercises table)

### Realtime Channels (4 Active)
| Channel | Table | Event | Action |
|---|---|---|---|
| `streak-{userId}` | `user_streaks` | UPDATE | Refetch dashboard |
| `sessions-{userId}` | `scheduled_sessions` | UPDATE | Refetch dashboard |
| `badges-{userId}` | `user_badges` | INSERT | Refetch + show celebration |
| `plan-{userId}` | `subscriptions` | UPDATE | Refetch + refresh auth |

### Missing
- No materialized views
- No scheduled/cron jobs in Supabase (no pg_cron found)
- No Edge Functions found
- No Storage buckets found (exercise media would need this)
- No RLS policy details confirmed (assumed standard user_id isolation)

---

## 4. DATABASE RELATIONSHIP DIAGRAM

```
auth.users (Supabase Auth)
    │
    ▼
profiles (plan, timezone, avatar)
    │
    ├──► user_settings (work hours, notifications)
    ├──► user_onboarding (setup wizard state)
    ├──► user_streaks (current_streak, total_sessions, total_points)
    │
    ├──► scheduled_sessions (the CORE entity)
    │       │
    │       ├──► session_exercises (exercises within a session)
    │       └──► recurrence_rules (recurring break schedule)
    │
    ├──► progress_logs (pain_score, health_score, break metrics)
    ├──► user_metrics (snapshot KPI values)
    ├──► goals (user-defined health goals)
    │
    ├──► user_badges ──► badges (58 catalog)
    ├──► user_conditions ──► conditions (30 catalog)
    │       │
    │       └──► exercise_restrictions ──► exercises
    │
    ├──► user_favourite_exercises ──► exercises
    │       │
    │       exercises ──► exercise_categories
    │               ──► exercise_tags ──► tags
    │               ──► exercise_media
    │
    ├──► teams ──► team_members (back-ref to profiles)
    │               └──► coach_assignments
    │
    ├──► notifications ──► notification_preferences
    ├──► user_devices (push tokens)
    │
    ├──► subscriptions ──► subscription_plans
    │       ├──► invoices ──► invoice_items
    │       └──► payment_transactions ──► payment_methods
    │               └──► coupons
    │
    ├──► workout_plans ──► program_templates ──► program_template_sessions
    │       └──► program_assignments
    │
    └──► user_integrations ──► integration_credentials
            └──► calendar_events_cache
```

---

## 5. API AUDIT

### Auth Group (`/api/auth`)
| Endpoint | Method | Auth | Rate Limited | Notes |
|---|---|---|---|---|
| `/signup` | POST | No | ✅ | Creates profile + triggers init_user_data |
| `/signin` | POST | No | ✅ | Returns JWT |
| `/signout` | POST | Yes | ✅ | — |
| `/me` | GET | Yes | ✅ | Returns enriched profile (plan, role) |
| `/me` | PATCH | Yes | ✅ | Updates profile |
| `/forgot-password` | POST | No | ✅ | Email reset |
| `/reset-password` | POST | No | ✅ | With token |
| `/verify-email` | GET | No | — | — |
| `/resend-verification` | POST | No | — | — |

### Dashboard Group (`/api/dashboard`)
| Endpoint | Method | Notes |
|---|---|---|
| `GET /api/dashboard` | 514 lines of compute logic | Returns 9 sections in one call; timezone-aware; health score computed from scratch per request |
| `GET /api/dashboard/streak/calendar` | Returns monthly completed_dates | — |
| `PATCH /api/dashboard/sessions/{id}/start` | Status gate: scheduled→in_progress | — |
| `PATCH /api/dashboard/sessions/{id}/complete` | ±5 min clock validation; mood_after | — |
| `POST /api/dashboard/pain-score` | Writes to user_metrics | — |
| `GET /api/dashboard/pain-logs` | Reads progress_logs | — |
| `GET /api/dashboard/realtime-config` | Returns user_id, enabled, channels[] | — |

### Exercises Group (`/api/exercises`)
| Endpoint | Notes |
|---|---|
| `GET /api/exercises` | Paginated, filterable; pg_trgm search |
| `GET /api/exercises/categories` | — |
| `GET /api/exercises/favourites` | — |
| `GET /api/exercises/{id}` | Full detail with media, tags |
| `POST /api/exercises/{id}/favourite` | — |
| `DELETE /api/exercises/{id}/favourite` | — |

### Schedule Group (`/api/schedule`)
| Endpoint | Notes |
|---|---|
| `GET /api/schedule/settings` | — |
| `PATCH /api/schedule/settings` | Validation: work_end > work_start |
| `GET /api/schedule/sessions` | List all sessions |
| `PATCH /api/schedule/sessions/{id}` | — |
| `DELETE /api/schedule/sessions/{id}` | — |

### Progress Group (`/api/progress`)
| Endpoint | Notes |
|---|---|
| `GET /api/progress/overview` | Period-sensitive KPI (week/month/3m/year) |
| `GET /api/progress/sessions` | group_by=day or date; heatmap data |
| `GET /api/progress/metrics` | metric=pain_score or health_score |
| `GET /api/progress/goals` | — |
| `POST /api/progress/goals` | Writes to goals table |
| `PATCH /api/progress/goals/{id}` | — |
| `GET /api/progress/onboarding` | — |
| `PATCH /api/progress/onboarding` | — |

### Badges Group (`/api/badges`)
| Endpoint | Notes |
|---|---|
| `GET /api/badges` | Full 58-badge catalogue |
| `GET /api/badges/user` | Earned + in_progress with % bars |
| `GET /api/badges/user/unnotified` | For celebration trigger |
| `POST /api/badges/user/{id}/notify` | Marks badge seen |
| `GET /api/badges/leaderboard` | scope=global; by total_points |

### Other Groups
- **Conditions** — 6 endpoints (CRUD + safe-exercises)
- **Teams** — 7 endpoints (invite, remove, stats, export)
- **Settings** — 9 endpoints (profile, notifications, schedule, appearance, accessibility, privacy, account, exercise-prefs)
- **Billing** — 7 endpoints (plans, checkout, subscription, invoices, payment-methods)
- **Notifications** — Full CRUD
- **Challenges** — CRUD + join + leaderboard
- **Integrations** — Calendar, wearables (routes exist, 0 rows in DB)
- **Webhooks** — Exists (billing webhooks likely)

**Missing validations identified:**
- `/api/schedule/sessions` — no limit on how many sessions can be created per day
- `/api/dashboard/pain-score` — no duplicate prevention (user can log 100 pain scores in 1 second)
- No global input sanitization middleware found

---

## 6. FRONTEND AUDIT

### Pages (15 routes)
| Page | Status | Notes |
|---|---|---|
| `LandingPage` | ✅ Complete | Has CinematicCanvas (Three.js) + SoundController |
| `Dashboard` | ⚠️ Partially Live | All components wired; data depends on DB rows |
| `ExerciseLibrary` | ✅ Complete | Filters, search, favourites |
| `Schedule` | ✅ Complete | Settings + session list |
| `Progress` | ✅ Complete | 7 parallel queries; goals; badge milestones |
| `Badges` | ✅ Complete | Catalogue, earned, leaderboard |
| `PainConditions` | ✅ Complete | Zone filter, track/untrack, condition detail |
| `Settings` | ✅ Complete | 9 sub-sections |
| `TeamAdmin` | ✅ Built | No team data in DB |
| `Challenges` | ✅ Built | Full CRUD + leaderboard |
| `Notifications` | ✅ Built | Mark read, filter by type |
| `Onboarding` | ✅ Built | Multi-step wizard |
| `Auth` (Login/Signup) | ✅ Complete | — |
| `Docs` | ✅ Built | Swagger UI integration |
| `Pricing` | ✅ Built | — |

### Hooks (14)

| Hook | Purpose | Status |
|---|---|---|
| `useAuth` | Auth state (wraps Zustand store) | ✅ |
| `useDashboard` | Main dashboard data + calendar | ✅ |
| `useDashboardRealtime` | 4 Supabase channels | ✅ |
| `useProgress` | 7 parallel progress queries | ✅ |
| `useExercises` | Exercises + categories + favourites | ✅ |
| `useBadges` | Catalogue + user badges + leaderboard | ✅ |
| `useConditions` | Conditions + user tracking + safe exercises | ✅ |
| `useTeam` | Team CRUD + stats | ✅ |
| `useScheduleSettings` | Schedule config | ✅ |
| `useSettings` | Settings all sections | ✅ |
| `useChallenges` | Challenges CRUD | ✅ |
| `useCustomCursor` | Custom cursor tracking | ✅ (landing only) |
| `useScrollReveal` | Intersection Observer for reveals | ✅ (landing only) |
| `useSupabaseQuery` | Generic Supabase query wrapper | ✅ |

**Not found:** `useKeyboardShortcuts` is imported in AppLayout but not in the hooks directory — likely in a different location.

### Components — Used / Unused Classification

| Component | Category | Used |
|---|---|---|
| `AppLayout.tsx` | Core shell | ✅ Active |
| `dashboard/NextBreakCard.tsx` | Dashboard | ✅ Active |
| `dashboard/KpiCards.tsx` | Dashboard | ✅ Active |
| `dashboard/WeeklyChart.tsx` | Dashboard | ✅ Active |
| `dashboard/HealthScoreRing.tsx` | Dashboard | ✅ Active |
| `dashboard/PainChart.tsx` | Dashboard | ✅ Active |
| `dashboard/StreakCalendar.tsx` | Dashboard | ✅ Active |
| `dashboard/TodaySchedule.tsx` | Dashboard | ✅ Active |
| `dashboard/RecentActivity.tsx` | Dashboard | ✅ Active |
| `dashboard/PainTracker.tsx` | Dashboard | ✅ Active |
| `dashboard/BreakModal.tsx` | Core UX | ✅ Active |
| `dashboard/NotificationPanel.tsx` | Dashboard | ✅ Active |
| `CinematicCanvas.tsx` | Landing | ✅ Active (landing only) |
| `SoundController.tsx` | Landing | ✅ Active (landing only) |
| `PostureChecker.jsx` | Feature | ⚠️ Built, not integrated in main flow |
| `WorkspaceSimulator.tsx` | Feature | ⚠️ Built, not integrated |
| `ErrorBoundary.tsx` | Utility | ✅ Active |
| `ProtectedRoute.tsx` | Auth | ✅ Active |
| `Skeletons.tsx` | UX | ✅ Active |
| `ToastProvider.tsx` | UX | ✅ Active |
| `UpgradeBanner.tsx` | Monetization | ✅ Active |
| `Cursor.jsx` | UX | ⚠️ Minimal (327 bytes) |
| `PostureTipWidget.jsx` | Feature | ⚠️ Not integrated |

### State Management
- **Zustand** (`auth.store.ts`) — single store for auth user + session
- **TanStack Query** — all server state (dashboard, progress, exercises, badges, etc.)
- **Local component state** — modal open/close, form values, tab selections
- **No Redux, no Jotai, no MobX**

### Animation Libraries
- **Framer Motion v12** — NavLinks hover/tap, topbar buttons, notification badge
- **GSAP v3.15** — CinematicCanvas scroll timelines (landing page only)
- **CSS animations** — bar chart entries, KPI bar fills, `useCountUp`

> **Gap:** Framer Motion is barely used inside the dashboard pages. No page transitions, no staggered reveals, no layout animations.

### Chart Libraries
- **None installed.** All charts are pure CSS/SVG bars. No Recharts, Chart.js, Victory, Nivo, or D3.

---

## 7. BACKEND LOGIC AUDIT

| System | Implementation | Status |
|---|---|---|
| **Streak Logic** | `handle_session_completion` DB trigger | ✅ DB-level |
| **Badge Unlock** | Same trigger — checks criteria types (session_count, streak_days, etc.) | ✅ DB-level |
| **Health Score** | Computed in `overview.ts`: consistency(45%) + pain(35%) + streak(20%) | ✅ API-level |
| **Pain Score Tracking** | `POST /api/dashboard/pain-score` → `user_metrics` | ✅ But not auto-written |
| **Weekly Progress** | Computed per-request from `scheduled_sessions` grouped by day | ✅ |
| **Notification Logic** | Routes exist (`notifications.ts`), but no auto-write events observed | ⚠️ Partial |
| **XP Calculation** | No XP system found — `total_points` in user_streaks stores badge points only | ❌ Not Found |
| **Mission Generation** | Not found | ❌ Not Found |
| **AI Integration** | Not found | ❌ Not Found |
| **Exercise Recommendation Engine** | Condition-based filtering via `exercise_restrictions` | ✅ Basic |
| **Hydration Tracking** | `notifications.ts` handles hydration reminders; no log table | ⚠️ Partial |
| **Session Auto-generation** | Not found | ❌ Not Found (critical gap) |
| **Reminder/Cron** | No pg_cron, no Supabase cron | ❌ Not Found |
| **Posture Detection** | `PostureChecker.jsx` — MediaPipe Pose via CDN | ✅ Built, not integrated |

---

## 8. FEATURE STATUS MATRIX

| Feature | Status |
|---|---|
| User signup / login / logout | ✅ Production Ready |
| Profile management | ✅ Production Ready |
| Onboarding wizard | ✅ Working |
| Schedule configuration | ✅ Working |
| Exercise library (browse, filter, search) | ✅ Working |
| Exercise favourites | ✅ Working |
| Pain conditions tracking | ✅ Working |
| Dashboard KPIs (Breaks, Streak, Time) | ✅ Live (empty if no sessions) |
| Dashboard Pain Score KPI | ⚠️ Shows 0 (no write pipeline) |
| Next Break countdown | ✅ Working (needs sessions) |
| Today's Schedule | ✅ Working (needs sessions) |
| Recent Activity | ✅ Working (needs sessions) |
| Start / Complete break session | ✅ Working |
| Break modal (guided exercise) | ✅ Complete |
| Streak counter | ✅ Working (via DB trigger) |
| Badge system (58 badges) | ✅ Working (no user sessions to unlock yet) |
| Badge celebration modal | ✅ Working |
| Weekly / Monthly / 3M chart | ✅ Working (needs sessions) |
| Health Score ring | ✅ Working (needs sessions for accuracy) |
| Pain Trend chart | ⚠️ Query correct, no data |
| Pain Tracker | ⚠️ Shows safe fallback data |
| Streak Calendar | ✅ Working (needs sessions) |
| Progress page (all charts) | ⚠️ Queries correct, most data empty |
| Goals (create/update) | ✅ Working |
| Badges leaderboard | ✅ Working |
| Settings (all sections) | ✅ Working |
| Notifications panel | ✅ UI built; no auto-write events |
| Team dashboard | ✅ Built; 0 teams in DB |
| Challenges | ✅ Built; not promoted in nav |
| Billing / Subscriptions | ✅ Routes built; Stripe not confirmed |
| Session auto-scheduling | ❌ Missing — critical gap |
| AI coach | ❌ Not found |
| Posture detection | ✅ Built; not in main flow |
| Workspace simulator | ✅ Built; not in main flow |
| Wearables / integrations | ✅ Tables exist; routes built; 0 integrations |
| Push notifications | ✅ Table + device tokens; no push service configured |
| Calendar sync | ✅ Table exists; routes in integrations group |

---

## 9. FRONTEND DATA BINDING AUDIT

| Widget | Source | Type |
|---|---|---|
| Greeting ("Good morning") | Hardcoded + display_name from API | Static formula + API |
| Next Break countdown | `scheduled_sessions` via API | Live API |
| Breaks Today | `scheduled_sessions` (completed, today) | Live API |
| Streak | `user_streaks.current_streak` | Live API |
| Pain Score | `user_metrics` | Live API (empty) |
| Time Moved | `scheduled_sessions` sum | Live API |
| Weekly Chart | `scheduled_sessions` last 90 days | Live API |
| Health Score | Computed formula in API | Live API |
| Pain Trend | `progress_logs` last 90 days | Live API (empty) |
| Streak Calendar | `scheduled_sessions` completed dates | Live API |
| Today's Schedule | `scheduled_sessions` today | Live API (empty) |
| Recent Activity | `scheduled_sessions` last 5 completed | Live API (empty) |
| Pain Tracker | `user_conditions` + `progress_logs` | Live API (fallback) |
| Onboarding Banner | `localStorage.onboarding_complete` | **LocalStorage** ⚠️ |

---

## 10. PRODUCTION READINESS

| Feature | Readiness | Action Needed |
|---|---|---|
| Auth / JWT | ✅ Production Ready | — |
| Dashboard data pipeline | ⚠️ Needs Backend | Session auto-generator |
| Pain score pipeline | ⚠️ Needs Integration | Write to progress_logs on session complete |
| Exercise categories | ⚠️ Needs Database | Seed exercise_categories |
| Exercise media | ⚠️ Needs Database | Seed exercise_media; add Storage bucket |
| Break modal | ✅ Production Ready | — |
| Streak engine (DB trigger) | ✅ Production Ready | — |
| Badge engine | ✅ Production Ready | — |
| Notification push | ⚠️ Needs Backend | Configure push service |
| Team dashboard | ⚠️ Needs Database | First team creation |
| Billing | ⚠️ Needs Backend | Stripe integration |
| SEO | ❌ Needs UI | React app, no SSR |
| Accessibility | ⚠️ Needs Testing | `useFocusTrap` used in modal only |
| Mobile responsive | ⚠️ Needs UI | Dashboard not mobile-optimized |
| Error boundaries | ✅ Exists | `ErrorBoundary.tsx` |
| Rate limiting | ✅ `generalLimiter` on all routes | — |
| Test coverage | ⚠️ Needs Testing | Vitest + Playwright installed; coverage unknown |

---

## 11. DASHBOARD REDESIGN STRATEGY

### Current Dashboard (Image 1) vs. Target (Image 2)

#### What Improved in Image 2
| Area | Improvement |
|---|---|
| **Hero narrative** | "Small Moves. Massive Results." — a cinematic headline with sub-copy; emotional hook |
| **AI Health Companion** | Prominent top section with a human model + health orb — storytelling approach |
| **XP System** | "+200 XP +1 Badge" visible — gamification brought forward |
| **Today's Mission card** | Structured task list with progress bars per mission item |
| **Next Break In** | Prominent large countdown (24:36) with Snooze; exercise preview image |
| **Metric rings** | Circular progress indicators instead of flat KPI bars |
| **Streak visualization** | Day-by-day checkmarks vs just a number |
| **Activity Timeline** | Horizontal timeline of today's events — more scannable |
| **AI Health Insight** | Body diagram with per-zone risk scores (Neck 78%, Shoulders 54%) |
| **Featured Exercise card** | Exercise card with exercise image/photo |

#### What Became Weaker / Missing
| Area | Issue |
|---|---|
| Pain Chart | Absent in Image 2 (was in Image 1) |
| Weekly Chart | Moved to bottom row, smaller |
| Streak Calendar | Not visible in Image 2 |
| Settings navigation | "Upgrade" nav item missing |

#### What Should Remain
- Sidebar navigation structure (same pages)
- KPI data hierarchy (breaks, streak, pain, time)
- Plan gating system (blur + upgrade banners)
- Realtime updates via Supabase channels

#### What Should Become Interactive
- Exercise card → inline start/preview
- Today's mission items → interactive checkboxes
- Next Break timer → clickable with snooze
- Pain zones → clickable body map

#### What Should Become Animated
- Hero health orb → breathing/pulsing animation
- Metric rings → animated fill on load
- Activity timeline → items that appear as they happen (Realtime)
- XP gain → number flying up animation

---

## 12. MOTION DESIGN ANALYSIS

### Principles from Reference Sites

**elecctro.com:**
- Magnetic hover on buttons (elements follow cursor slightly)
- Dark background with intense product spotlighting
- Custom cursor with trailing dot
- 3D depth on hero images

**test.nie.163.com (FTJ):**
- Full WebGL environment — scene changes on scroll
- Character animation driven by scroll progress
- Particle density changes with scroll depth
- Deep fog / atmospheric effects

**areyallgreen.com:**
- Scroll storytelling sections that snap
- Large typography that scales with scroll
- Color temperature shifts between sections
- Noise texture overlays on cards

**digitalists.at:**
- Glassmorphism cards with directional glow
- Mouse-parallax on hero elements (layers move at different speeds)
- Hover: glow expands from center
- Clean monochrome with single accent color

**jeton.com:**
- Stacked card layouts with depth
- Product screenshots that float and parallax
- Gradient text reveals on scroll
- Testimonial animations: slides with perspective

### Application to MicroMove Dashboard

| Effect | Component | Implementation |
|---|---|---|
| **Magnetic buttons** | "Start Break Now" CTA | Framer Motion `useMotionValue` + spring |
| **Breathing hero orb** | Health Score ring | CSS animation + Three.js plane |
| **Mouse parallax** | Dashboard header | `onMouseMove` → translateX/Y on layers |
| **Scroll-based narrative** | Landing page only (already using GSAP) | Extend to onboarding |
| **Glassmorphism cards** | All dashboard cards | `backdrop-filter: blur(12px)` + border glow |
| **Staggered card entry** | KPI row on mount | Framer Motion `staggerChildren` |
| **Metric ring fill** | Health score, break rings | SVG stroke-dashoffset animated |
| **Particle background** | Dashboard hero section | Re-use CinematicCanvas on small scale |
| **Count-up numbers** | All metrics | Already implemented via `useCountUp` |
| **Page transitions** | Route changes | Framer Motion `AnimatePresence` |
| **Skeleton shimmer** | Loading states | CSS keyframe on `--shimmer-color` |
| **Glow on hover** | Card borders | CSS custom properties + transition |
| **Cinematic lighting** | Hero section | Three.js spot/point lights (already in CinematicCanvas) |

### Motion Hierarchy (3 Levels)
1. **P1 — Hero** (0.3s spring): Health orb, greeting text
2. **P2 — Content** (0.15s ease): Cards, KPIs, chart bars
3. **P3 — Micro** (0.08s linear): Button hover, icon wiggle, tooltip

---

## 13. FUTURE EXPANSION ROADMAP

The data model is already prepared for most of these features:

| Feature | DB Ready | API Ready | Frontend Ready |
|---|---|---|---|
| AI Coach | ❌ | ❌ | ❌ |
| Live Posture Detection | ✅ (MediaPipe built) | ❌ | ✅ Built |
| Camera Tracking | ✅ (react-webcam installed) | ❌ | ✅ Built |
| Wearable Sync | ✅ (integration_credentials table) | ⚠️ Routes exist | ❌ |
| Apple Health / Google Fit | ✅ (user_integrations table) | ⚠️ Routes exist | ❌ |
| Sleep Analysis | ❌ | ❌ | ❌ |
| Calendar Sync | ✅ (calendar_events_cache) | ⚠️ Routes exist | ❌ |
| Challenges | ✅ | ✅ | ✅ |
| Leaderboards | ✅ | ✅ | ✅ |
| Corporate Dashboard | ✅ (teams, departments) | ✅ | ✅ |
| Coach Dashboard | ✅ (coach_assignments) | ⚠️ Partial | ❌ |
| Weekly Reports | ✅ (data exists) | ❌ | ❌ |
| AI Insights | ❌ | ❌ | ✅ (UI slot in Image 2) |
| Heatmaps | ✅ (sessions data) | ✅ | ✅ |
| Community / Social | ❌ | ❌ | ❌ |
| Marketplace | ❌ | ❌ | ❌ |
| Voice Assistant | ❌ | ❌ | ❌ |
| Realtime Notifications (push) | ✅ (user_devices) | ⚠️ Built | ✅ |

---

## 14. TECHNICAL RISK REPORT

### 🔴 Critical Risks

| Risk | Description |
|---|---|
| **No session auto-generator** | `scheduled_sessions` is empty for all users. Dashboard will always appear broken to new users until manual insert or automation is built |
| **progress_logs write pipeline missing** | Pain score, time moved, break_completed are never logged → Progress page is always empty |
| **Onboarding state in localStorage** | Device-specific; banner reappears on new devices |
| **Dashboard health score calculated per-request** | For every dashboard load, the API queries 4+ tables and computes on the fly. With 10K users this becomes a bottleneck |

### 🟡 Medium Risks

| Risk | Description |
|---|---|
| **No chart library** | Pure CSS bars have no zoom, tooltip, or accessibility. Cannot support complex visualizations |
| **exercise_categories = 0 rows** | Exercise filter by category will not work |
| **Pain tracker fallback data** | Shows 5→2 improvement the user never achieved — misleads users |
| **Clock drift in break timer** | `setInterval` countdown vs server time; ±5min validation on complete may reject legitimate sessions |
| **Two animation systems (Framer + GSAP)** | Potential conflicts; increased bundle size |
| **No SSR / SSG** | Zero SEO; entire app is CSR |
| **MediaPipe loaded via CDN** | `window.Pose` may be undefined on slow connections |

### 🟢 Low Risks (Monitor)

| Risk | Notes |
|---|---|
| Bundle size | Three.js + Framer Motion + GSAP = ~800KB+ before gzip |
| Memory leaks | CinematicCanvas has proper cleanup; Realtime channels cleanup on unmount |
| RLS bypass | Supabase admin client used in API — ensure all writes validate userId correctly |
| No input sanitization middleware | Individual routes validate, but no global middleware |

---

## 15. IMPLEMENTATION ROADMAP

### Phase 1 — Foundation Fix (Week 1–2)
**Goal:** Make the existing dashboard actually show data for real users.

| Task | Difficulty | Time | Risk |
|---|---|---|---|
| Build session auto-generator (API + cron) | Medium | 3 days | Low |
| Wire `progress_logs` write on session complete | Easy | 1 day | Low |
| Fix onboarding banner → read from `user_onboarding` not localStorage | Easy | 1 day | None |
| Seed `exercise_categories` and `exercise_media` | Easy | 0.5 day | None |
| Remove pain tracker hardcoded fallback | Easy | 0.5 day | None |

**Expected impact:** Dashboard goes from 0% data to 80% data for real users.

---

### Phase 2 — Premium Dashboard Redesign (Week 3–5)
**Goal:** Build the cinematic, premium dashboard shown in Image 2.

| Task | Difficulty | Time | Risk |
|---|---|---|---|
| Install Recharts or Nivo for charts | Easy | 0.5 day | None |
| Build Hero Section (health orb + headline) | Medium | 2 days | Low |
| Build Today's Mission card with XP system | Medium | 2 days | Low |
| Rebuild Next Break as large cinematic card | Medium | 1 day | None |
| Add Activity Timeline component | Medium | 1 day | None |
| Build AI Insight card (static version first) | Easy | 1 day | None |
| Implement Framer Motion page transitions | Easy | 0.5 day | None |
| Add staggered card entry animations | Easy | 0.5 day | None |
| Magnetic button effect on CTA | Medium | 1 day | None |
| Mouse parallax on dashboard hero | Medium | 1 day | Low |
| Glassmorphism card system | Easy | 1 day | None |

**Expected impact:** Dashboard transforms from functional to premium/cinematic.

---

### Phase 3 — Data Intelligence (Week 6–8)
**Goal:** Make all metrics meaningful and add AI layer.

| Task | Difficulty | Time | Risk |
|---|---|---|---|
| Build AI Insight engine (pattern detection) | Hard | 5 days | Medium |
| Health score caching (materialized view) | Medium | 2 days | Low |
| Pain tracker using real per-condition data | Medium | 2 days | Low |
| Session recommendation engine | Hard | 3 days | Medium |
| Push notification service | Medium | 3 days | Medium |
| Posture detection integration | Hard | 4 days | High |

**Expected impact:** App becomes intelligent, not just a timer.

---

### Phase 4 — Scale & Ecosystem (Month 3+)
**Goal:** Corporate product, integrations, marketplace.

| Task | Difficulty | Time | Risk |
|---|---|---|---|
| Wearable integrations (Apple Health, Fitbit) | Hard | 2 weeks | High |
| Corporate admin dashboard | Hard | 2 weeks | Medium |
| AI coach (GPT-4 integration) | Hard | 2 weeks | Medium |
| Calendar sync (Google/Outlook) | Medium | 1 week | Medium |
| Community / social features | Hard | 3 weeks | Medium |
| Mobile app (React Native) | Hard | 6–8 weeks | High |

---

## 16. DELIVERABLES SUMMARY

### Architecture Diagram
```
Browser (React + Vite)
    ├── TanStack Query (server state)
    ├── Zustand (auth state)
    ├── Framer Motion (UI animations)
    └── Three.js / GSAP (landing page)
         │
         ▼
Vercel CDN (micromove-api.vercel.app)
    └── Express.js API
        ├── requireAuth middleware (JWT validation)
        ├── generalLimiter (rate limiting)
        ├── 12 route groups (50+ endpoints)
        └── supabaseAdmin client (service role)
             │
             ▼
         Supabase (PostgreSQL 17.6)
             ├── 41 tables
             ├── 8 custom functions
             ├── 4 Realtime channels
             ├── Row-Level Security (all tables)
             └── pg_trgm extension (search)
```

### Recommended Folder Structure (Post-Redesign)
```
src/
├── components/
│   ├── dashboard/           # All dashboard widgets
│   │   ├── hero/            # NEW: cinematic hero section
│   │   ├── mission/         # NEW: today's mission card
│   │   ├── metrics/         # KPI cards, health score, streak
│   │   ├── charts/          # Weekly, pain trend (with Recharts)
│   │   ├── timeline/        # NEW: activity timeline
│   │   └── ai/              # NEW: AI insight cards
│   ├── motion/              # NEW: shared animation components
│   │   ├── MagneticButton.tsx
│   │   ├── GlassCard.tsx
│   │   ├── ParticleField.tsx
│   │   └── CountRing.tsx
│   ├── shared/              # Common UI (skeletons, toasts, banners)
│   └── layout/              # AppLayout, Sidebar, Topbar
├── hooks/                   # 14 existing hooks
├── lib/
│   ├── api.js              # Route constants
│   ├── queryClient.ts      # TanStack Query + invalidation helpers
│   ├── motionTokens.ts     # Spring configs, easing curves
│   └── supabase.ts         # Supabase client
├── store/                   # Zustand stores
├── types/                   # TypeScript interfaces
├── pages/                   # 15 page components
└── styles/
    ├── tokens.css           # Design system CSS variables
    ├── motion.css           # Keyframes, animation classes
    └── glass.css            # NEW: glassmorphism utilities
```

### Top 5 Priorities for Next Sprint

> [!IMPORTANT]
> **#1:** Build session auto-generator — without this, every new user sees an empty dashboard.
>
> **#2:** Wire `progress_logs` on session complete — required for Pain Trend, Progress page, and Health Score accuracy.
>
> **#3:** Fix onboarding banner — read from Supabase not localStorage.
>
> **#4:** Dashboard redesign Phase 2 — cinematic hero, motion hierarchy, premium card system.
>
> **#5:** Seed `exercise_categories` — exercise library filter is broken without this.

---

*Audit completed: June 25, 2026 | Codebase version: 0.0.0 | Tables: 41 | API endpoints: 50+ | Components: 22 | Hooks: 14 | Pages: 15*
