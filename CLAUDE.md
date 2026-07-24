# CLAUDE.md — AI Coding Rules for MicroMove
> **Read this entire file before writing a single line of code.**
> Last audited: 2026-07-24 — verified against live codebase.

---

## 1. Project Identity

| Field | Value |
|---|---|
| **Product** | MicroMove (codename: DeskFit) |
| **Tagline** | "Move More. Hurt Less." |
| **Supabase project ID** | `yibuufuvvxdlltagsaex` |
| **Frontend** | React 19 + TypeScript + Vite 8 → `localhost:5173` |
| **Backend** | Express 4 + Node.js ≥ 20 → `localhost:5001` |
| **Frontend prod URL** | `https://micro-move.netlify.app` |
| **Backend prod URL** | `https://micromove-api.vercel.app` |
| **Active branches** | `dev` (stable) · `dev-V2` (active feature dev) |

### Core MVP Loop
```
Reminder → Exercise → Complete → Log Event → Update Streak → Reward User
```
Every feature you build must strengthen this loop or it doesn't belong in the MVP.

---

## 2. Repository Layout

```
/                          ← Frontend root (React 19 + Vite 8)
  src/
    App.tsx                ← All routes + error boundaries
    pages/                 ← Route-level page components (PascalCase dirs)
    components/            ← Reusable UI components
    hooks/                 ← Data-fetching hooks (useXxx.ts)
    store/
      auth.store.ts        ← Zustand: user, session, plan — single auth store
    lib/
      api.js               ← fetch wrapper + ROUTES constants (single source of truth)
      supabase.ts          ← Frontend Supabase client (anon key only)
      queryClient.js       ← TanStack Query client config
      motionTokens.ts      ← Framer Motion shared easing tokens
    services/              ← Client-side service helpers
    types/                 ← Shared TypeScript types
    utils/                 ← Pure utility helpers

micromove-api/             ← Backend root (Express 4 + Node 20)
  src/
    app.ts                 ← createApp() factory — all middleware + routes
    server.ts              ← Port binding + graceful shutdown + schedulers
    config/
      env.ts               ← Zod-validated env (fail-fast on startup)
      supabase.ts          ← supabaseAnon + supabaseAdmin clients
      stripe.ts            ← Stripe client
      swagger.ts           ← OpenAPI spec config
    middleware/
      auth.ts              ← requireAuth + optionalAuth
      rateLimiter.ts       ← authLimiter, generalLimiter, writeLimiter, strictLimiter
      validate.ts          ← express-validator handleValidationErrors
      errorHandler.ts      ← Global Express error handler
      teamRole.ts          ← Team ownership/role guard
    routes/                ← Route modules (flat files + subdirectories)
    services/
      scheduler.ts         ← THE scheduling engine (single source of truth)
      aiCoachEngine.ts     ← AI insight generation + DB cache
      insightEngine.ts     ← Health insight logic
      pushNotification.ts  ← VAPID web push
      reminderScheduler.ts ← Background reminder cron
      calendarSync.ts      ← Google Calendar sync cron
    utils/
      response.ts          ← success() / error() helpers + ErrorCodes
      logger.ts            ← Winston logger
    types/                 ← Shared backend TypeScript types
```

---

## 3. Security Rules — Non-Negotiable

```
❌ NEVER read user_id from req.body or query params
✅ ALWAYS read user_id from req.user!.id (set by requireAuth after JWT verification)

❌ NEVER put the Gemini API key in frontend code or VITE_ env vars
✅ ALL Gemini/AI calls go through Express: POST /api/ai/posture-check

❌ NEVER put the Stripe secret key in frontend code
✅ ALL Stripe operations go through Express backend

❌ NEVER store JWT tokens in localStorage or sessionStorage
✅ Supabase Auth handles token storage (storageKey: 'micromove-auth' in src/lib/supabase.ts)

❌ NEVER put JWT tokens in the browser URL (no ?token= params)

❌ NEVER use supabaseAdmin in frontend code (src/)
✅ supabaseAdmin lives only in micromove-api/src/config/supabase.ts

❌ NEVER bypass RLS using supabaseAdmin on user-initiated routes
✅ Frontend uses supabase (anon key) — src/lib/supabase.ts only
```

---

## 4. Supabase Client Usage

### Frontend (`src/lib/supabase.ts`) — Anon Key Only

```typescript
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
  auth: {
    persistSession:     true,
    autoRefreshToken:   true,
    detectSessionInUrl: true,
    storageKey:         'micromove-auth',
  },
  realtime: { params: { eventsPerSecond: 10 } },
})
```

### Backend (`micromove-api/src/config/supabase.ts`)

```typescript
// PUBLIC client — for user-context + JWT-validated operations (respects RLS)
export const supabaseAnon = createClient(url, env.SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
});

// ADMIN client — bypasses RLS; server-side privileged operations only
export const supabaseAdmin = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
});
```

---

## 5. API Client — Frontend

All backend requests go through `src/lib/api.js`:

```javascript
// Automatically attaches Supabase JWT Bearer token to every call.
// Throws ApiError on non-success responses.
import { api, ROUTES } from '../lib/api'

// Examples:
api.get(ROUTES.DASH.main)                           // GET /api/dashboard
api.patch(ROUTES.DASH.completeSession(id), body)    // PATCH /api/dashboard/sessions/:id/complete
api.patch(ROUTES.SET.profile, payload)              // PATCH /api/settings/profile
```

`ROUTES` contains every endpoint constant — **always use ROUTES, never hardcode paths.**

---

## 6. Full API Route Map (Verified)

```
GET  /health | /api/health             — Health check

— Auth —
POST /api/auth/signup
POST /api/auth/signin
POST /api/auth/signout
GET  /api/auth/me
PATCH /api/auth/me
POST /api/auth/forgot-password
POST /api/auth/reset-password
GET  /api/auth/verify-email
POST /api/auth/resend-verification

— Dashboard —
GET  /api/dashboard                    — Full overview (9 sections in one call)
GET  /api/dashboard/streak/calendar
PATCH /api/dashboard/sessions/:id/start
PATCH /api/dashboard/sessions/:id/complete  ← triggers XP/streak via DB trigger
PATCH /api/dashboard/sessions/:id/snooze
POST /api/dashboard/pain-score
GET  /api/dashboard/pain-logs
GET  /api/dashboard/realtime-config
GET  /api/dashboard/ai-insight
POST /api/dashboard/ai-insight/refresh
GET  /api/dashboard/focus/today
POST /api/dashboard/focus/log-break

— Exercises —
GET  /api/exercises                    — Paginated list with filters
GET  /api/exercises/categories
GET  /api/exercises/favourites
GET  /api/exercises/:id                — UUID or slug (both supported)
POST /api/exercises/:id/favourite
DELETE /api/exercises/:id/favourite

— Schedule —
POST /api/schedule/sessions
GET  /api/schedule/settings
GET  /api/schedule/plans
PATCH /api/schedule/sessions/:id
DELETE /api/schedule/sessions/:id
GET  /api/schedule/sessions/:id/exercises

— Settings —
GET  /api/settings
PATCH /api/settings/profile
PATCH /api/settings/notifications
PATCH /api/settings/schedule
PATCH /api/settings/exercise-preferences
PATCH /api/settings/appearance
PATCH /api/settings/accessibility
PATCH /api/settings/privacy
PATCH /api/settings/account
POST /api/settings/security/password
GET  /api/settings/security/sessions
DELETE /api/settings/security/sessions/:id
PATCH /api/settings/layout

— Other —
/api/conditions/*
/api/progress/*
/api/badges/*
/api/challenges/*
/api/teams/* (alias /api/team/*)
/api/hydration/*
/api/xp/*
/api/missions/*
/api/billing/*
/api/notifications/*
/api/integrations/*
POST /api/ai/posture-check             — Gemini 2.0 Flash posture coaching
/webhooks/*                            — Stripe webhooks (raw body)

GET  /api-docs                         — Swagger UI
GET  /api-docs.json                    — OpenAPI JSON spec
```

---

## 7. Frontend Page Map (Verified from App.tsx)

| Route | Page Component | Data Source |
|---|---|---|
| `/` | LandingPage / → /dashboard | — |
| `/login` | `Auth/Login` | — |
| `/signup` | `Auth/Signup` | — |
| `/auth/verify-email` | `Auth/AuthCallback` | — |
| `/auth/callback` | `Auth/AuthCallback` | — |
| `/verify-email` | `Auth/VerifyEmail` | — |
| `/auth/forgot-password` | `Auth/ForgotPassword` | — |
| `/auth/reset-password` | `Auth/ResetPassword` | — |
| `/pricing` | `Pricing/Pricing` | — |
| `/onboarding` | `Onboarding/Onboarding` | — |
| `/exercise/:id/start` | `ExercisePlayer/ExercisePlayer` | `/api/exercises/:id` (UUID or slug) |
| `/dashboard` | `Dashboard/Dashboard` | `useDashboard` → `/api/dashboard` |
| `/exercises` | `ExerciseLibrary/ExerciseLibraryV2` | `useExercises` → `/api/exercises` |
| `/schedule` | `Schedule/Schedule` | → `/api/schedule/sessions` |
| `/pain-conditions` | `PainConditions/PainConditions` | `useConditions` → `/api/conditions` |
| `/progress` | `Progress/ProgressPage` | `useProgress` → `/api/progress/*` |
| `/badges` | `Badges/Badges` | `useBadges` → `/api/badges/*` |
| `/challenges` | `Challenges/Challenges` | `useChallenges` → `/api/challenges/*` |
| `/settings` | `Settings/Settings` | `useSettings` → `/api/settings` |
| `/notifications` | `Notifications/Notifications` | → `/api/notifications` |
| `/team` | `TeamAdmin/TeamAdmin` | `useTeam` → `/api/teams/*` |

All protected routes use `<ProtectedRoute />`.
`/exercise/:id/start` and `/onboarding` use `<ProtectedRoute />` **without** `<AppLayout />` sidebar.

---

## 8. Auth Middleware (Backend)

```typescript
// requireAuth — blocks with 401 if token missing/invalid
// Sets: req.user = { id, email, role, plan, display_name }
//       req.token = raw Bearer token
router.get('/protected', requireAuth, handler)

// optionalAuth — never blocks; enriches req.user if token is valid
// Use for public routes that personalise content when logged in
router.get('/public', optionalAuth, handler)
```

**Role/plan on `req.user` come from `public.profiles`, not the JWT payload.** They cannot be spoofed.

### AuthUser Shape

```typescript
interface AuthUser {
  id:           string    // Supabase user UUID
  email:        string    // from auth.users
  role:         'user' | 'coach' | 'admin'
  plan:         'free' | 'basic' | 'pro' | 'team'
  display_name: string
}
```

---

## 9. Standard Backend Route Template

```typescript
import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter, writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { success, error, ErrorCodes } from '@/utils/response';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

const router = Router();

router.post(
  '/',
  writeLimiter,          // choose: generalLimiter | writeLimiter | strictLimiter
  requireAuth,
  [
    body('field').isString().notEmpty().withMessage('field is required'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;  // ← ONLY source of truth

      const { data, error: dbErr } = await supabaseAdmin
        .from('some_table')
        .select('*')
        .eq('user_id', userId);

      if (dbErr) {
        logger.error('Failed to fetch data', { error: dbErr.message, userId });
        return error(res, 'Failed to fetch data', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Data retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
```

### Rate Limiter Selection Guide

| Limiter | Limit | Use For |
|---|---|---|
| `generalLimiter` | 100 req / 15 min | All GET reads |
| `writeLimiter` | 30 req / 15 min | POST/PATCH mutations, AI calls |
| `strictLimiter` | 5 req / 60 min | Exports, report generation |
| `authLimiter` | 50 req / 15 min | Login, signup |
| `forgotPasswordLimiter` | 3 req / 60 min | Password reset |
| `resendLimiter` | 3 req / 60 min | Resend verification |

---

## 10. Response Envelope (Mandatory)

Never call `res.json()` directly. Always use the helpers.

```typescript
// Success
success(res, data, 'Human-readable message', 200)

// Error
error(res, 'User-safe message', 404, ErrorCodes.NOT_FOUND)
error(res, 'Validation failed', 400, ErrorCodes.VALIDATION_ERROR, fieldErrors)
```

### Available ErrorCodes

```
VALIDATION_ERROR | UNAUTHENTICATED | UNAUTHORIZED | INVALID_CREDENTIALS
FORBIDDEN | EMAIL_NOT_VERIFIED | ACCOUNT_SUSPENDED | NOT_FOUND | CONFLICT
SAME_PASSWORD | TOKEN_EXPIRED | INVALID_OTP | USERNAME_TAKEN | NO_FIELDS
RATE_LIMITED | INTERNAL_ERROR | BAD_REQUEST
```

---

## 11. Middleware Order in app.ts (Critical — Do Not Change)

```
1.  helmet (security headers)
2.  CORS
3.  /webhooks → express.raw() — MUST be before JSON parser
4.  Content-Type validation (POST/PATCH/PUT must be application/json)
5.  express.json({ limit: '10kb' })
6.  HPP (HTTP Parameter Pollution)
7.  mongoSanitize (strips $ / . from user input keys)
8.  Morgan HTTP logging
9.  generalLimiter (global backstop)
10. GET /health + /api/health
11. All /api/* routes
12. /api-docs Swagger UI
13. 404 handler
14. Global errorHandler — MUST be last (4-argument signature)
```

**The `/webhooks` route must be registered before `express.json()`** — Stripe signature verification requires the raw binary body.

---

## 12. Scheduling Engine — ONE Source of Truth

`micromove-api/src/services/scheduler.ts` is the **only** place the daily schedule is computed.

```typescript
export interface ScheduleSlot {
  id:              string         // synthetic slot ID
  time:            string         // "9:00 AM" display string
  time_iso:        string         // ISO timestamp
  exercise:        string         // display name
  exercise_slug:   string | null  // ← USE THIS for navigation
  exercise_db_id:  string | null  // UUID in exercises table
  type:            'ex' | 'hyd' | 'pos' | 'eye'
  status:          'completed' | 'skipped' | 'current' | 'scheduled'
  duration_secs:   number
  is_completed:    boolean
  is_skipped:      boolean
  is_missed:       boolean
  scheduled_at:    string
  completed_at:    string | null
}
```

**If schedule behavior needs changing → edit only `scheduler.ts`.**

### Exercise Navigation — Slug, Never Slot ID

```typescript
// ✅ CORRECT
navigate(`/exercise/${slot.exercise_slug}/start`)

// ❌ WRONG — slot.id is a synthetic schedule ID, not a DB exercise UUID
navigate(`/exercise/${slot.id}/start`)
```

---

## 13. Database Rules

### 13a. Append-Only Tables — Never UPDATE or DELETE

```
progress_logs        — immutable fitness log
payment_transactions — immutable payment audit trail
xp_transactions      — immutable XP ledger
```

### 13b. No New Tables Without a Migration

Never `CREATE TABLE` in application code. All schema changes must:
1. Be written as a named SQL migration
2. Applied via `apply_migration` (Supabase MCP) or `supabase db push`
3. Be documented in the relevant TRD

### 13c. XP Logic Lives in Postgres Triggers Only

Do **not** write XP award logic in Express handlers:

```
trg_scheduled_sessions_complete → handle_session_completion (awards XP)
trg_xp_transaction_change       → update_user_streak_xp (syncs total_points)
trg_hydration_log_change        → update_hydration_daily_summary
```

To award XP: **INSERT into `xp_transactions`** with correct `reason` + `source_id`. Let the trigger chain handle the rest.

### 13d. Signup Trigger Chain — Never Break

```
auth.users INSERT
  → handle_new_user()
      → profiles INSERT
          → init_user_data()
              → user_settings INSERT
              → user_onboarding INSERT
              → user_streaks INSERT
```

**Known gap:** `init_user_data` does NOT seed `goals` or `hydration_goals`. Features depending on these must either extend the trigger (via migration) or check for nulls gracefully.

### 13e. Key Enum Types

| Column | Valid Values |
|---|---|
| `profiles.role` | `user`, `coach`, `admin` |
| `profiles.plan` | `free`, `basic`, `pro`, `team` |
| `exercises.difficulty` | `beginner`, `intermediate`, `advanced`, `all_levels` |
| `scheduled_sessions.status` | `scheduled`, `in_progress`, `completed`, `skipped`, `cancelled` |
| `goals.status` | `active`, `achieved`, `paused`, `abandoned` |
| `goals.metric` / `progress_logs.metric` | `weight_kg`, `reps`, `sets`, `duration_sec`, `distance_m`, `mobility_score`, `pain_score`, `custom` |
| `user_conditions.severity` | `mild`, `moderate`, `severe` |
| `subscriptions.status` | `trialing`, `active`, `past_due`, `cancelled`, `unpaid`, `paused` |
| `team_members.role` | `member`, `coach`, `owner` |
| `recurrence_rules.freq` | `daily`, `weekly`, `monthly`, `custom` |
| `notifications.status` | `unread`, `read`, `archived` |
| `exercise_media.type` | `video`, `image`, `gif`, `thumbnail` |

### 13f. RLS Patterns

```sql
-- Standard: user owns row
user_id = auth.uid()

-- Admin bypass (exercises)
EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')

-- Coach sees client data
EXISTS (SELECT 1 FROM coach_assignments WHERE coach_id = auth.uid() AND user_id = <target> AND is_active = true)

-- Team owner/coach access
EXISTS (SELECT 1 FROM team_members WHERE team_id = <table>.team_id AND user_id = auth.uid() AND role IN ('owner','coach'))

-- Public read tables (no auth):
-- badges, conditions, exercises (is_published=true), exercise_categories,
-- exercise_media, exercise_tags, exercise_restrictions, missions
```

### 13g. Email Lives in auth.users Only

The `profiles` table has **no email column**.

```typescript
// ✅ Server-side — email is already on req.user (auth middleware fetches it)
const email = req.user!.email

// ✅ Admin lookup outside middleware
const { data } = await supabaseAdmin.auth.admin.getUserById(userId)
const email = data?.user?.email

// ✅ Frontend — from auth store
const { user } = useAuthStore()
const email = user?.email ?? ''

// ❌ Wrong — profiles has no email column
await supabase.from('profiles').select('email')
```

### 13h. Schedule Queries

```sql
-- Always exclude cancelled sessions
WHERE user_id = $1 AND status != 'cancelled'
ORDER BY scheduled_at ASC
```

---

## 14. Frontend Conventions

### 14a. State Management

| State | Tool | Location |
|---|---|---|
| Auth / session / plan | Zustand | `src/store/auth.store.ts` |
| Server state (API data) | TanStack Query v5 | `src/hooks/useXxx.ts` |
| Component-local | `useState` / `useReducer` | In component |

```typescript
// TanStack Query with optimistic update + rollback
const mutation = useMutation({
  mutationFn: (payload) => api.patch(ROUTES.SOME.update, payload),
  onMutate: async (newData) => {
    await queryClient.cancelQueries({ queryKey: ['some-data'] })
    const previous = queryClient.getQueryData(['some-data'])
    queryClient.setQueryData(['some-data'], newData)
    return { previous }
  },
  onError: (_err, _vars, context) => {
    queryClient.setQueryData(['some-data'], context?.previous)
  },
  onSettled: () => queryClient.invalidateQueries({ queryKey: ['some-data'] }),
})
```

### 14b. Design System Tokens

```css
/* Colors */
--bg:   #07080D    /* Near-black base */
--surf: #0C0F18
--card: #111520
--ac:   #C8F135    /* Lime — primary accent */
--gold: #F5C542
--txt:  #EFF1F8
--mu2:  #8B96A8

/* Typography */
--fd: 'Syne', sans-serif     /* Headings / display */
--fb: 'DM Sans', sans-serif  /* Body copy */
```

### 14c. Naming Conventions

```
src/pages/      PascalCase dirs: Dashboard/, ExerciseLibrary/
src/components/ PascalCase files: BreakTimer.tsx, XPProgressBar.tsx
src/hooks/      camelCase + use prefix: useDashboard.ts, useSettings.ts
src/lib/        camelCase: api.js, queryClient.js, supabase.ts
```

### 14d. Animation — prefers-reduced-motion Required

```typescript
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// GSAP
gsap.to(el, { duration: prefersReducedMotion ? 0 : 0.8 })

// CSS
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

### 14e. Error Boundaries

All page-level routes in `App.tsx` are wrapped with `withErrorBoundary()`. Never remove one.

### 14f. MediaPipe + AI Posture Check

```
Frontend: MediaPipe Pose (30fps, client-side)
  ↓ on failure: capture single frame
  ↓ POST /api/ai/posture-check { image_base64, exercise: { name, category, pain_areas } }
Backend: Gemini 2.0 Flash → { coaching_text }
Frontend: FormCorrectionOverlay

Rules:
- MediaPipe WASM bundle must lazy-load AFTER camera permission granted
- Gemini key lives only in micromove-api/.env — never VITE_ vars
- 4-second per-user cooldown enforced server-side in ai.ts
```

---

## 15. Playwright E2E Testing Rules

```typescript
// ✅ data-testid ONLY
await page.click('[data-testid="start-break-btn"]')

// ❌ CSS class selectors — breaks on style refactors
await page.click('.break-button')

// ✅ Dynamic dates
const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

// ❌ Hardcoded dates
const label = 'Jan 24'
```

### Test Commands

```bash
# Frontend unit tests (Vitest)
npm test | npm run test:watch | npm run test:coverage

# Backend unit tests (Jest)
cd micromove-api && npm test

# E2E (Playwright)
npm run test:e2e
npm run test:e2e:headed

# All
npm run test:all
```

---

## 16. Branch & Commit Protocol

```
main   — production (NEVER commit directly)
dev    — stable development
dev-V2 — active feature work (always work here)
```

```bash
git checkout dev-V2
# ... make changes ...
cd micromove-api && npx tsc --noEmit    # backend TypeScript check
cd .. && npm run lint                   # frontend ESLint

git add -A
git commit -m "type: description"

git push origin dev-V2

# Sync dev
git checkout dev
git merge dev-V2 --no-edit
git push origin dev
git checkout dev-V2
```

### Commit Format

```
type: description (imperative, max 72 chars)
Types: feat | fix | style | refactor | test | docs | chore
```

---

## 17. Checklist — Before Marking a Feature Complete

- [ ] All API errors surface a user-visible error state (no silent failures)
- [ ] Optimistic updates have rollback in `onError`
- [ ] `prefers-reduced-motion` respected in all animations
- [ ] All interactive elements have `data-testid` attributes
- [ ] `requireAuth` applied to all user-scoped routes
- [ ] Inputs validated with `express-validator` + `handleValidationErrors`
- [ ] Response uses `success()` / `error()` (no raw `res.json()`)
- [ ] Appropriate rate limiter applied
- [ ] No `supabaseAdmin` in any `src/` (frontend) file
- [ ] No secrets in any committed file
- [ ] `cd micromove-api && npx tsc --noEmit` passes

---

## 18. Anti-Patterns — Never Do These

```
❌ Read user_id from req.body or req.query
❌ Call Gemini or Stripe from frontend code
❌ Write XP mutation logic in Express (use DB triggers)
❌ UPDATE or DELETE from progress_logs, payment_transactions, or xp_transactions
❌ CREATE TABLE in application code (use named migrations)
❌ Use CSS class selectors in Playwright tests (use data-testid only)
❌ Hardcode date/month/year strings in E2E tests
❌ Store JWT in localStorage, sessionStorage, or URL params
❌ Import supabaseAdmin in any file under src/ (frontend)
❌ Load MediaPipe before camera permission is granted
❌ Add OAuth code without first configuring the provider in Supabase Dashboard
❌ Navigate to an exercise using slot.id — use slot.exercise_slug
❌ Match exercises by name against paginated results (only first 12 items visible)
❌ Query profiles for email — it doesn't exist there; use auth.users
❌ Remove error boundaries from App.tsx routes
❌ Remove rate limiters from any route
❌ Commit directly to main or dev branches
❌ Compute the daily schedule anywhere except scheduler.ts
```

---

## 19. Known Gotchas (Bugs That Have Been Fixed — Do Not Reintroduce)

| Bug | Root Cause | Status |
|---|---|---|
| Exercise nav → 404 | Used synthetic slot ID instead of `exercise_slug` | ✅ Fixed |
| Wrong email in Settings | `profiles` has no email column | ✅ Fixed |
| Cancelled sessions shown as UPCOMING | Query didn't exclude `cancelled` status | ✅ Fixed |
| Exercises not found by name | Name-match used paginated data (only first 12) | ✅ Fixed |
| Schedule status not updating | Missed sessions not being marked skipped | ✅ Fixed |

---

## 20. Known Blockers (Do Not Ignore)

| # | Blocker | Impact | Fix Needed |
|---|---|---|---|
| 1 | `goals` not seeded at signup | Goals page empty for new users | Extend `init_user_data` trigger |
| 2 | `hydration_goals` not seeded at signup | Hydration page broken for new users | Extend `init_user_data` trigger |
| 3 | OAuth buttons present but providers not configured | Sign-in with Google/Apple fails silently | Configure providers in Supabase Auth Dashboard |
| 4 | `session_exercises` join rows may be orphaned | Exercise playback might break | Seed join records via migration |
| 5 | No email confirmation pending state in auth flow | Users stuck post-signup | Add pending state to auth UX |

---

## 21. Supabase MCP Usage Rules

```
Project ID: yibuufuvvxdlltagsaex

✅ Use execute_sql for COUNT(*) queries (list_tables returns stale estimates)
✅ Query auth.* tables with the auth. schema prefix
✅ Get trigger source:
   SELECT proname, prosrc FROM pg_proc
   WHERE proname IN ('handle_new_user', 'init_user_data')
   AND pronamespace='public'::regnamespace
✅ Use apply_migration for ALL schema changes (DDL)
✅ Tool order: list_tables → execute_sql → apply_migration → get_logs → get_advisors

❌ Never use list_tables verbose:true for row count accuracy
❌ Never assume rate-limit config is in the DB — it's in the Dashboard UI only
❌ Never DROP or ALTER tables without explicit user approval
```

---

## 22. Background Services

Server starts two background schedulers on boot (`server.ts`):

```typescript
startCalendarSyncScheduler()   // calendarSync.ts — Google Calendar sync
startReminderScheduler()        // reminderScheduler.ts — wellness reminders
```

Both are stopped gracefully on SIGTERM/SIGINT. Do not add background tasks outside `server.ts`.

---

## 23. Feature Status Quick Reference

| Feature | Status |
|---|---|
| Auth (login/signup/reset/verify) | ✅ Active |
| Onboarding | ✅ Active |
| Dashboard | ✅ Active |
| Exercise Library | ✅ Active |
| Exercise Player | ✅ Active (slug routing) |
| Schedule | ✅ Active (scheduler.ts) |
| Pain Conditions | ✅ Active |
| Progress | ✅ Active |
| Badges (58 badges) | ✅ Active |
| Settings | ✅ Active (8 sections) |
| Notifications | ✅ Active |
| AI Posture Check | ✅ Active (Gemini 2.0 Flash) |
| AI Insights | ✅ Active (DB cached) |
| Web Push | ✅ Active (VAPID/Firebase) |
| Google Calendar Sync | ✅ Active |
| Stripe Billing | ✅ Active |
| Swagger Docs | ✅ Active (/api-docs) |
| Challenges | ⚠️ Coming Soon |
| Team Admin | ⚠️ Coming Soon |
| Hydration Page | 🚧 Route exists, page inactive |
| Focus Sessions | 🚧 Route exists, page inactive |
