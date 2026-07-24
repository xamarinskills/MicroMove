# MicroMove — Desk Wellness Platform

> **"Move More. Hurt Less."**
> The only desk-wellness platform that turns your micro-breaks into guided, condition-safe exercises — tracking your pain, streak, and health score in one cinematic dashboard.

---

## What Is MicroMove?

MicroMove is a **SaaS desk-wellness web application** for people who spend 6–10+ hours a day at a computer. It schedules intelligent micro-exercise breaks, guides users through 60–90 second targeted exercises, tracks pain conditions, and gamifies healthy movement habits with streaks, XP, and 58 badges.

Unlike simple break-reminder utilities (Stretchly, Workrave), MicroMove is a **full platform** with accounts, progress history, a guided exercise player (with MediaPipe AI posture check), team/corporate features, and a freemium subscription model.

---

## The Problem

Modern desk workers sit 6–10+ hours a day. They know they should move, but they never do. The result is a global epidemic of tech neck, lower-back pain, carpal tunnel, eye strain, and chronic fatigue. MicroMove solves the **consistency problem**, not the knowledge problem: it nudges, guides, logs, rewards, and holds users accountable — in 90 seconds or less per break.

---

## Target Audience

| Segment | Who | Core Pain |
|---|---|---|
| **Primary** | Desk-based professionals (25–55), remote workers, software engineers | Chronic pain from sitting; no time for real workouts |
| **Secondary** | Students (online/hybrid), freelancers | Eye strain, neck pain during long study/work blocks |
| **B2B** | HR / Ops teams, corporate wellness programs | Employee absenteeism, ergonomic injury costs, engagement metrics |

---

## Core MVP Loop

```
Reminder → Exercise → Complete → Log Event → Update Streak → Reward User
```

---

## Core Features

| Feature | Description |
|---|---|
| **Smart Break Scheduler** | Deterministic daily schedule from work hours + fitness level + exercise pool |
| **50+ Exercise Library** | Exercises across Neck, Back, Wrists, Hips, Eyes, Breathing, Full Body |
| **Guided Exercise Player** | Full-screen player with MediaPipe Pose readiness check, step-by-step timer |
| **Pain Condition Tracking** | Users declare conditions; exercises filtered accordingly |
| **Health Score** | Computed from consistency, pain improvement, and streak (Pro tier) |
| **Streak Engine** | Daily streak via Supabase trigger `handle_session_completion` |
| **58 Badges** | 12 badge categories — milestone, consistency, behaviour-triggered |
| **XP System** | XP per session, hydration log, streak milestone — ledger in `xp_transactions` |
| **Hydration Tracking** | Daily goals, glass-size settings, schedule-integrated reminders |
| **Team Dashboard** | Corporate teams with member management, leaderboards |
| **AI Insights** | Gemini 2.0 Flash daily coach messages + posture coaching |
| **Web Push Notifications** | VAPID-based, quiet hours, per-type toggles |
| **Google Calendar Integration** | OAuth-based, caches meetings for schedule awareness |
| **AI Posture Check** | MediaPipe Pose (client-side 30fps) + Gemini form correction overlay |

---

## Feature Surface (14 Pages)

| Page | Route | Status |
|---|---|---|
| Sign In | `/login` | ✅ Active |
| Sign Up | `/signup` | ✅ Active |
| Verify Email | `/verify-email` | ✅ Active |
| Forgot / Reset Password | `/auth/forgot-password`, `/auth/reset-password` | ✅ Active |
| Onboarding | `/onboarding` | ✅ Active |
| Dashboard | `/dashboard` | ✅ Active |
| Exercise Library | `/exercises` | ✅ Active |
| Exercise Player | `/exercise/:id/start` | ✅ Active (slug routing) |
| Schedule | `/schedule` | ✅ Active |
| Pain Conditions | `/pain-conditions` | ✅ Active |
| Progress & Analytics | `/progress` | ✅ Active |
| Badges | `/badges` | ✅ Active |
| Settings | `/settings` | ✅ Active (8 sections) |
| Notifications | `/notifications` | ✅ Active |
| Pricing | `/pricing` | ✅ Active |
| Team Admin | `/team` | ⚠️ Coming Soon placeholder |
| Challenges | `/challenges` | ⚠️ Coming Soon placeholder |
| Hydration | — | 🚧 Route exists, page inactive |
| Focus Sessions | — | 🚧 Route exists, page inactive |

---

## Subscription Plans

| Plan | Features |
|---|---|
| **Free** | Basic exercises, limited schedule, streaks |
| **Basic** | Health Score, Pain Charts, Progress Analytics |
| **Pro** | All Basic + advanced AI insights, posture check |
| **Team** | All Pro + Team dashboard, department leaderboards, admin panel |

---

## Tech Stack

### Frontend (`/src` — React 19 + Vite 8)

| Technology | Version | Purpose |
|---|---|---|
| React | 19 | UI Framework |
| TypeScript | 6 | Type-safe development |
| Vite | 8 | Dev server & bundler (strict port 5173) |
| React Router | v7 | Client-side routing |
| TanStack Query | v5 | Server state management & caching |
| Zustand | v5 | Auth & client-side state (`auth.store.ts`) |
| Tailwind CSS | v4 | Utility-first styling |
| Framer Motion | v12 | Component animations |
| GSAP + ScrollTrigger | 3 | Advanced landing page & scroll animations |
| Three.js + React Three Fiber | Latest | 3D graphics on landing page |
| MediaPipe Pose | Latest | Real-time posture detection (lazy-loaded) |
| Recharts | Latest | Analytics & progress charts |
| Lottie React | Latest | Badge unlock & celebration animations |

### Backend API (`/micromove-api` — Express 4 + Node.js ≥ 20)

| Technology | Purpose |
|---|---|
| Node.js ≥ 20 + Express 4 | HTTP API server |
| TypeScript 5 | Type safety (strict mode) |
| Zod | Environment variable validation (fail-fast) |
| Helmet + CORS + HPP | Security middleware |
| express-rate-limit | Per-route rate limiting (5 tiers) |
| express-validator | Input validation + sanitization |
| Stripe | Billing + webhooks (requires `express.raw()` before `express.json()`) |
| Winston | Structured logging |
| swagger-ui-express | OpenAPI 3.0 docs at `/api-docs` |

### Database & Infrastructure

| Tool | Purpose |
|---|---|
| **Supabase** (project `yibuufuvvxdlltagsaex`) | PostgreSQL 15, Auth (JWT/GoTrue), Realtime, Storage |
| **Netlify** | Frontend — auto-deploy `main` branch |
| **Render** | Backend API — `render.yaml` in repo root |
| **Supabase Storage** | Exercise media: GIFs, thumbnails, videos |

---

## Database Schema (49 tables, all RLS-enabled)

### Core Identity

| Table | Purpose |
|---|---|
| `profiles` | Extends `auth.users` — display_name, avatar, role (`user \| coach \| admin`), plan (`free \| basic \| pro \| team`), job_title, department, timezone |
| `user_settings` | Break intervals, quiet hours, theme, accent colour, notification toggles |
| `user_onboarding` | Onboarding state — fitness_level, primary_goals, work_setup, hours_at_desk |
| `user_streaks` | current_streak, longest_streak, last_active_date, total_sessions, total_points |

### Exercise Engine

| Table | Purpose |
|---|---|
| `exercises` (50 rows) | id, slug, name, category_id, difficulty, duration_sec, steps_json, muscle_groups, pain_areas, play_count |
| `exercise_categories` | Category groupings (Neck, Back, Wrists, Hips, Eyes, etc.) |
| `exercise_media` (151 rows) | Video/GIF/image assets ordered by sort_order |
| `exercise_tags` + `tags` | Exercise tagging system |
| `exercise_restrictions` | Condition-specific safety restrictions |
| `user_favourite_exercises` | User bookmarks |

### Sessions & Schedule

| Table | Purpose |
|---|---|
| `scheduled_sessions` (339 rows) | Status: `scheduled \| in_progress \| completed \| skipped \| cancelled` |
| `session_exercises` (258 rows) | Per-exercise completion within a session (⚠️ currently orphaned) |
| `recurrence_rules` | RRULE-based recurring schedule patterns |

### Health & Progress

| Table | Purpose |
|---|---|
| `conditions` | Pain conditions library (Tech Neck, Carpal Tunnel, Sciatica, etc.) |
| `user_conditions` | User's active conditions with severity and onset_date |
| `progress_logs` (300 rows) | **Append-only** — metric types: weight_kg, reps, sets, duration_sec, distance_m, mobility_score, pain_score, custom |
| `goals` (0 rows) | User goals with metric_type — ⚠️ not seeded at signup |
| `user_metrics` | Aggregated daily/weekly metrics |
| `hydration_logs` (70 rows) | Water intake per entry with amount_ml |
| `hydration_goals` (10 rows) | Daily target, glass_size, reminder_times |
| `hydration_daily_summary` (23 rows) | Auto-updated by trigger on hydration_logs |

### Gamification

| Table | Purpose |
|---|---|
| `badges` (58 rows) | Condition_type, condition_json, points, visual theming |
| `user_badges` (14 rows) | Earned badges with earned_at and trigger_ref |
| `xp_transactions` (136 rows) | **Append-only** XP ledger — triggers update user_streaks.total_points |
| `missions` (3 rows) + `mission_completions` | Daily mission system |

### Teams & Coaching

| Table | Purpose |
|---|---|
| `teams` | Team entity — name, slug, owner_id, plan, max_members |
| `team_members` | Membership with role (`member \| coach \| owner`) |
| `coach_assignments` | Coach-to-user assignments |
| `workout_plans`, `program_templates` (6 rows) | Training programs |

### Notifications & Integrations

| Table | Purpose |
|---|---|
| `notifications` (386 rows) | Status: `unread \| read \| archived` |
| `notification_preferences` | Per-type notification toggles |
| `user_devices` | Push notification device tokens |
| `user_integrations` (2 rows), `integration_credentials` | OAuth tokens for Google Calendar etc. |
| `calendar_events_cache` | Cached Google Calendar events for schedule awareness |

### Billing (Stripe-backed)

| Table | Purpose |
|---|---|
| `subscription_plans` | Plan definitions |
| `subscriptions` (0 rows) | Active subscriptions per user |
| `payment_methods`, `invoices`, `invoice_items` | Billing records |
| `payment_transactions` (0 rows) | **Append-only** payment audit trail |
| `coupons` | Discount coupons |

### AI & Focus

| Table | Purpose |
|---|---|
| `ai_insights` (10 rows) | Regional insights with recommendations JSON and TTL (expires_at) |
| `focus_sessions` (39 rows) | Focus score, breaks completed vs scheduled |

### Trigger Chain (Signup — Never Break)

```
auth.users INSERT
  → on_auth_user_created (handle_new_user)
      → public.profiles INSERT
          → on_profile_created (init_user_data)
              → public.user_settings INSERT
              → public.user_onboarding INSERT
              → public.user_streaks INSERT

⚠️ Known gap: goals and hydration_goals are NOT seeded here.
```

### Other Active Triggers

| Trigger | Function | Effect |
|---|---|---|
| `trg_scheduled_sessions_complete` | `handle_session_completion` | Awards XP on session completion |
| `trg_xp_transaction_change` | `update_user_streak_xp` | Syncs `user_streaks.total_points` |
| `trg_hydration_log_change` | `update_hydration_daily_summary` | Upserts daily hydration summary |
| `set_updated_at` | — | Auto-updates `updated_at` on all major tables |
| `increment_play_count` | RPC | Increments `exercises.play_count` |

---

## Project Structure

```
MicroMove/
├── src/                           # Frontend (React 19 + Vite 8)
│   ├── App.tsx                    # All routes + error boundaries (withErrorBoundary)
│   ├── components/                # AppLayout, ProtectedRoute, ErrorBoundary, ToastProvider
│   ├── hooks/                     # useDashboard, useExercises, useSettings, useBadges...
│   ├── lib/
│   │   ├── api.js                 # Fetch wrapper + ROUTES constants (single source of truth)
│   │   ├── queryClient.js         # TanStack Query client + inv cache invalidation helpers
│   │   ├── supabase.ts            # Supabase anon client (never service role)
│   │   └── motionTokens.ts        # Framer Motion shared easing tokens
│   ├── pages/
│   │   ├── Auth/                  # Login, Signup, VerifyEmail, ForgotPassword, ResetPassword, AuthCallback
│   │   ├── Dashboard/             # NextBreak timer, ActivityTimeline, Mission, AI Insight
│   │   ├── ExerciseLibrary/       # Library, Today's Schedule, Recommendations (ExerciseLibraryV2)
│   │   ├── ExercisePlayer/        # Full-screen player (MediaPipe + step timer + posture check)
│   │   ├── Schedule/              # Full schedule — COMPLETED / SKIPPED / NEXT UP / UPCOMING
│   │   ├── PainConditions/        # Condition declaration + safe exercise filtering
│   │   ├── Progress/              # Analytics charts, health score trend (ProgressPage)
│   │   ├── Badges/                # Gallery + progress bars (58 badges)
│   │   ├── Challenges/            # Team wellness challenges (Coming Soon)
│   │   ├── Notifications/         # Notification inbox
│   │   ├── Settings/              # 8 sections: Profile, Notifications, Schedule, Exercises,
│   │   │                          #   Appearance, Accessibility, Privacy, Account
│   │   ├── TeamAdmin/             # HR admin panel (Coming Soon)
│   │   ├── Onboarding/            # Multi-step wizard
│   │   └── Pricing/               # Plan comparison + Stripe checkout
│   ├── services/
│   │   ├── ai/                    # glmService.js, speechEngine.ts, rateLimiter.js
│   │   ├── authService.js
│   │   ├── exerciseService.js
│   │   └── postureApi.js
│   ├── store/
│   │   └── auth.store.ts          # Zustand: user, session, plan — single auth store
│   └── types/                     # Shared TypeScript types
│
├── micromove-api/                 # Backend (Express 4 + Node.js ≥ 20)
│   └── src/
│       ├── app.ts                 # createApp() factory — middleware order is critical
│       ├── server.ts              # Port binding + graceful shutdown + background schedulers
│       ├── config/
│       │   ├── env.ts             # Zod-validated env (process exits on missing vars)
│       │   ├── supabase.ts        # supabaseAnon + supabaseAdmin clients
│       │   ├── stripe.ts          # Stripe client
│       │   └── swagger.ts         # OpenAPI spec
│       ├── middleware/
│       │   ├── auth.ts            # requireAuth + optionalAuth
│       │   ├── rateLimiter.ts     # authLimiter, generalLimiter, writeLimiter, strictLimiter
│       │   ├── validate.ts        # handleValidationErrors (express-validator)
│       │   ├── errorHandler.ts    # Global error handler (must be last middleware)
│       │   └── teamRole.ts        # Team ownership/role guard
│       ├── routes/                # auth, exercises, dashboard, schedule, settings,
│       │                          #   badges, challenges, conditions, teams, progress,
│       │                          #   hydration, xp, missions, notifications, billing,
│       │                          #   integrations, webhooks, ai
│       ├── services/
│       │   ├── scheduler.ts       # THE scheduling engine — single source of truth
│       │   ├── aiCoachEngine.ts   # AI insight generation + DB cache
│       │   ├── reminderScheduler.ts # Background reminder cron
│       │   └── calendarSync.ts    # Google Calendar sync cron
│       └── utils/
│           ├── response.ts        # success() / error() helpers + ErrorCodes
│           └── logger.ts          # Winston structured logger
│
├── docs/                          # PRDs, TRDs, flow docs, architecture audit
│   ├── PRD_TRD/                   # Feature PRDs and TRDs
│   ├── DASHBOARD_FLOW/            # Dashboard flow documentation
│   ├── EXERCISE_LIBRARY_FLOW/     # Exercise library flow docs
│   ├── SCHEDULE_FLOW/             # Schedule flow docs
│   ├── BADGES_FLOW/               # Badge system docs
│   ├── SETTINGS_FLOW/             # Settings flow docs
│   └── MICROMOVE_ARCHITECTURE_AUDIT.md
│
├── micromoveDB/                   # Supabase migration SQL files
│   ├── micromove_schema.md        # Full schema documentation
│   ├── migration_badges.sql
│   ├── migration_v2_dashboard_phase2.sql
│   └── (other migrations)
│
├── e2e/                           # Playwright E2E tests (data-testid selectors only)
│   ├── dashboard/                 # dashboard.page.spec.ts
│   ├── settings/
│   ├── camera_privacy.spec.ts
│   └── exercise_video.spec.ts
│
├── .agent/                        # AI agent skills, workflows, rules
│   ├── agents/                    # 20 specialist agent definitions
│   ├── skills/                    # Reusable skill modules
│   └── workflows/                 # Slash command workflows
│
├── CLAUDE.md                      # AI coding rules and architecture constraints
├── AGENTS.md                      # AI agent standard operating procedures
├── GEMINI.md                      # Antigravity/Gemini-specific agent rules
├── netlify.toml                   # Frontend deploy config (Netlify)
├── render.yaml                    # Backend deploy config (Render)
└── vite.config.js                 # Vite config (strictPort: 5173)
```

---

## API Reference

| Base URL | Environment |
|---|---|
| `http://localhost:5001` | Development |
| *(see render.yaml)* | Production (Render) |

**Auth:** `Authorization: Bearer <supabase-jwt>`
**API Docs:** `http://localhost:5001/api-docs` (Swagger UI)

### Key Endpoints

| Route | Method | Description |
|---|---|---|
| `/api/dashboard` | GET | Full dashboard snapshot (9 sections in 1 round-trip) |
| `/api/dashboard/sessions/:id/complete` | PATCH | Complete session (triggers XP via DB trigger) |
| `/api/exercises` | GET | Paginated library (category, difficulty, search filters) |
| `/api/exercises/:id` | GET | Detail — accepts UUID **or slug** |
| `/api/exercises/:id/favourite` | POST/DELETE | Toggle favourite |
| `/api/schedule/sessions` | POST | Today's generated schedule |
| `/api/schedule/sessions/:id` | PATCH | Update session status |
| `/api/settings` | GET | All user settings (profile, notifications, schedule, etc.) |
| `/api/settings/profile` | PATCH | Update profile |
| `/api/settings/notifications` | PATCH | Notification preferences |
| `/api/settings/schedule` | PATCH | Work hours, break interval |
| `/api/progress` | GET | Analytics (weekly/monthly) |
| `/api/badges` | GET | Earned + locked badges + leaderboard |
| `/api/conditions` | GET | Pain conditions library |
| `/api/conditions/user` | GET/POST | User's active conditions |
| `/api/hydration/today` | GET | Today's hydration summary |
| `/api/hydration/log` | POST | Log water intake |
| `/api/xp/total` | GET | XP balance and recent history |
| `/api/missions/today` | GET | Daily missions and completion status |
| `/api/missions/complete` | POST | Complete a daily mission |
| `/api/ai/posture-check` | POST | Gemini 2.0 Flash posture coaching proxy |
| `/api/billing/plans` | GET | Available subscription plans |
| `/api/billing/checkout` | POST | Create Stripe checkout session |
| `/webhooks/stripe` | POST | Stripe webhook handler (raw body required) |
| `/api-docs` | GET | Swagger UI |
| `/api-docs.json` | GET | OpenAPI JSON spec |

---

## Getting Started

### Prerequisites

- Node.js ≥ 20 (the backend requires it; 18 works for frontend only)
- npm ≥ 9
- Supabase project credentials (project already provisioned at `yibuufuvvxdlltagsaex`)

### 1. Clone & Install

```bash
git clone https://github.com/xamarinskills/MicroMove.git
cd MicroMove

# Install frontend dependencies (from repo root)
npm install

# Install backend dependencies
cd micromove-api && npm install
```

### 2. Environment Variables

**Frontend** (`.env.development` in repo root):

```env
VITE_SUPABASE_URL=https://yibuufuvvxdlltagsaex.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
VITE_API_URL=http://localhost:5001
VITE_ENV=development
```

> ⚠️ **Never add `VITE_GEMINI_API_KEY` or `VITE_GROQ_API_KEY` here.** All AI calls go through the Express backend. The Gemini API key must only exist in `micromove-api/.env`.

**Backend** (`micromove-api/.env` — copy from `.env.example`):

```env
# Required
NODE_ENV=development
PORT=5001
SUPABASE_URL=https://yibuufuvvxdlltagsaex.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
FRONTEND_URL=http://localhost:5173
LOG_LEVEL=debug

# Optional (billing)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Optional (push notifications)
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
FIREBASE_SERVICE_ACCOUNT=<json-string>

# Optional (Google Calendar integration)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=...
ENCRYPTION_KEY=...
```

> ⚠️ **`SUPABASE_SERVICE_ROLE_KEY` bypasses RLS.** It must only ever exist server-side in `micromove-api/.env`. Never commit it. Never send it to the client.

### 3. Run Locally

```bash
# Terminal 1 — Frontend  (http://localhost:5173)
npm run dev

# Terminal 2 — Backend   (http://localhost:5001)
cd micromove-api && npm run dev
```

> **Note:** Vite is configured with `strictPort: true` on port 5173. If the port is in use, the dev server will fail loudly rather than silently switch to 5174 (which would break Supabase Site URL matching).

### 4. Verify

```bash
# Check API health
curl http://localhost:5001/health

# View API docs
open http://localhost:5001/api-docs
```

### 5. Run Tests

```bash
# Frontend unit tests (Vitest)
npm test

# Playwright E2E
npm run test:e2e
npm run test:e2e:headed    # with browser visible

# All tests
npm run test:all

# Backend unit tests (Jest)
cd micromove-api && npm test
```

### 6. TypeScript Check (Required Before Every Commit)

```bash
cd micromove-api && npx tsc --noEmit
```

---

## Deployment

| Layer | Platform | Branch | URL |
|---|---|---|---|
| **Frontend** | Netlify (auto-deploy) | `main` | `https://micro-move.netlify.app` |
| **Backend API** | Render (`render.yaml`) | `main` | Configured in Render dashboard |

**Active dev branches:**
- `dev` — stable development
- `dev-V2` — active feature work (always work here, never commit to `main`)

**Critical deployment note:** The Stripe webhook handler at `/webhooks/stripe` is mounted in `app.ts` with `express.raw()` **before** `express.json()`. This order must never change — Stripe signature verification requires the raw binary body.

---

## Known Issues & Blockers

| # | Issue | Impact | Status |
|---|---|---|---|
| 1 | `goals` not seeded by `init_user_data` at signup | Goals page empty for new users | 🔴 Blocker |
| 2 | `hydration_goals` not seeded at signup | Hydration page broken for new users | 🔴 Blocker |
| 3 | `session_exercises` rows orphaned from sessions | Exercise playback may fail | 🔴 Blocker |
| 4 | OAuth buttons (Google, Apple) are UI-only | Auth fails silently for OAuth | ⚠️ Needs provider config |
| 5 | Some `auth.users` have unconfirmed emails | Users stuck post-signup with no UX guidance | ⚠️ UX gap |
| 6 | `challenges` frontend exists but no DB table | Challenges page stuck at Coming Soon | ⚠️ Schema needed |
| 7 | Stripe not live | Billing page non-functional | ⚠️ Config needed |

---

## Success Metrics (from PRD)

| Metric | Target |
|---|---|
| Break completion rate | ≥ 40% |
| D1 retention | ≥ 60% |
| D7 retention | ≥ 25% |
| Avg breaks/day | ≥ 5 |
| Challenge participation | ≥ 40% of DAU within 30 days |

---

## Documentation

All planning and flow documents are in `/docs`:

- `PRD_TRD/` — Product and Technical Requirement Documents per feature
- `MICROMOVE_ARCHITECTURE_AUDIT.md` — full architecture audit report
- `DASHBOARD_FLOW/`, `SCHEDULE_FLOW/`, `EXERCISE_LIBRARY_FLOW/`, etc. — feature flow docs
- `01_APP_OVERVIEW.md` — high-level app overview
- `02_USER_JOURNEY.md` — end-to-end user journey
- `13_COMPLETE_TEST_SCENARIOS.md` — full test scenario catalogue

AI agent rules:
- `CLAUDE.md` — architecture constraints and coding rules for all AI agents
- `AGENTS.md` — agent SOPs, DB change protocol, data flow maps
- `GEMINI.md` — Antigravity IDE-specific agent rules

---

## License

Private — © 2026 MicroMove. All rights reserved.
