# AGENTS.md — AI Agent Standard Operating Procedures for MicroMove

> This document governs how ALL AI agents (Gemini/Antigravity, Claude, Codex, Cursor, Windsurf, etc.)
> must behave when working in this repository.
> **Read this file in full before taking any action.**
> Last audited: 2026-07-24 — verified against live codebase and Supabase.

---

## MCP Tools: code-review-graph

**IMPORTANT: This project has a knowledge graph. ALWAYS use the
code-review-graph MCP tools BEFORE using Grep/Glob/Read to explore
the codebase.** The graph is faster, cheaper (fewer tokens), and gives
you structural context (callers, dependents, test coverage) that file
scanning cannot.

### When to Use Graph Tools First

- **Exploring code**: `semantic_search_nodes` or `query_graph` instead of Grep
- **Understanding impact**: `get_impact_radius` instead of manually tracing imports
- **Code review**: `detect_changes` + `get_review_context` instead of reading entire files
- **Finding relationships**: `query_graph` with callers_of/callees_of/imports_of/tests_for
- **Architecture questions**: `get_architecture_overview` + `list_communities`

Fall back to Grep/Glob/Read **only** when the graph doesn't cover what you need.

### Key Graph Tools

| Tool | Use when |
|------|----------|
| `detect_changes` | Reviewing code changes — gives risk-scored analysis |
| `get_review_context` | Need source snippets for review — token-efficient |
| `get_impact_radius` | Understanding blast radius of a change |
| `get_affected_flows` | Finding which execution paths are impacted |
| `query_graph` | Tracing callers, callees, imports, tests, dependencies |
| `semantic_search_nodes` | Finding functions/classes by name or keyword |
| `get_architecture_overview` | Understanding high-level codebase structure |
| `refactor_tool` | Planning renames, finding dead code |

### Graph Workflow
1. Graph auto-updates on file changes (via hooks)
2. Use `detect_changes` for code review
3. Use `get_affected_flows` to understand impact
4. Use `query_graph` pattern="tests_for" to check coverage

---

## Product Mission

MicroMove is an offline-first wellness platform that helps desk workers build healthy movement habits
through intelligent reminders, 60–90 second guided exercises, streaks, badges, and lightweight gamification.

**Core MVP Loop**

```
Reminder → Exercise → Complete → Log Event → Update Streak → Reward User
```

Everything you build must strengthen this loop. If a feature does not improve it, question whether it belongs in MVP.

---

## Product Principles

Always validate new work against these principles:

- Client-heavy architecture
- Offline-first
- Fast (<2 second interactions)
- Simple UI
- No medical diagnosis
- No long workouts
- No calorie tracking
- Habit formation over fitness tracking

---

## Development Workflow (MANDATORY — Never Skip, Never Merge Steps)

```
Step 1: PRD Creation     — product-manager
Step 2: TRD Generation   — backend-specialist + database-architect
Step 3: UI Design        — frontend-specialist (screen breakdown)
Step 4: Code Generation  — frontend-specialist + backend-specialist
Step 5: Refactor         — before wiring backend
Step 6: Backend Wiring   — backend-specialist
Step 7: Test Writing     — qa-automation-engineer
Step 8: Documentation    — documentation-writer
```

Each step produces a markdown or HTML document saved to `/docs`. The next step consumes it as context.
**Never ask an agent to skip to step 4 without steps 1–3 being complete.**

---

## 1. Agent Roles & Responsibilities

| Agent | Responsibilities | Restrictions |
|--------|------------------|--------------|
| **orchestrator** | Plans multi-step tasks, coordinates workflow, delegates to specialists | Does **not** write production code directly |
| **frontend-specialist** | React 19, TypeScript, Vite 8, UI components, pages, hooks, Framer Motion, GSAP, Playwright UI tests | No backend, API, or database changes |
| **backend-specialist** | Express 4, Node.js, REST APIs, middleware, Stripe webhooks, business logic | No direct DB schema modifications |
| **database-architect** | PostgreSQL schema design, Supabase migrations, indexes, triggers, RLS policies, query optimization | Must obtain approval before any `DROP`, `ALTER`, or destructive migration |
| **game-developer** | XP system, badges, challenges, streak gamification, missions | XP calculations must remain inside database triggers — never in Express handlers |
| **qa-automation-engineer** | Playwright E2E tests, Vitest unit tests, Jest backend tests, integration test plans | Use **`data-testid`** selectors only — never CSS class selectors |
| **security-auditor** | Auth flow review, RLS policy audit, secrets scanning, payment security, OWASP checks | **Mandatory** for auth, payments, user data, or DB schema work |
| **performance-optimizer** | Query optimization, bundle size, TanStack Query caching, lazy loading | No schema changes without **database-architect** approval |
| **product-manager** | PRDs, TRDs, feature planning, acceptance criteria, backlog | Does not generate production code |
| **documentation-writer** | README, API docs, architecture docs, inline comments | Does not modify production code |

### Game Developer Owns
- XP system
- Badges (58 badges, 12 categories)
- Challenges
- Streaks
- Missions
- Rewards

Business rules for gamification remain server/database driven.

### Security Auditor Is Mandatory for:
- Authentication
- Authorization
- Payments / Stripe
- User data
- Database schema
- Supabase RLS

---

## 2. Mandatory Pre-Work Checklist

Before writing a single line of code, complete ALL of these:

- [ ] Read `CLAUDE.md` for architectural rules and anti-patterns
- [ ] Read `README.md` for tech stack and project structure
- [ ] Use `semantic_search_nodes` or `query_graph` to understand impacted modules
- [ ] Use `get_impact_radius` if touching a shared service or hook
- [ ] Run `npx tsc --noEmit` in `micromove-api/` if changing backend TypeScript
- [ ] Identify which branch you are on (`git branch --show-current`)
- [ ] Confirm you are on `dev-V2` (never work on `main` or `dev` directly)

---

## 3. Research Order

When exploring the codebase, always follow this order:

1. **Code Review Graph first** — `semantic_search_nodes`, `query_graph`, `get_architecture_overview`
2. **Grep second** — only if the graph doesn't cover it
3. **Read files third** — only specific files identified in steps 1–2

**Never blindly `cat` entire directories.** Be token-efficient.

---

## 4. What Agents Are Allowed to Do

### ✅ GREEN LIGHT — Autonomous (no approval needed)

| Area | Scope |
|---|---|
| Frontend UI components | Styling, layout, JSX structure |
| Frontend hooks | Read-only queries, display logic |
| API route handlers | GET endpoints that only read data |
| CSS files | All `.css` files |
| Type definitions | Adding/extending types and interfaces |
| README / docs | Documentation updates in `/docs` |
| Test files | Adding tests (not removing) |
| New RLS policies | Additive only (not modifying existing) |
| New indexes | Performance improvements |
| Read any table | `execute_sql` SELECT with LIMIT |
| PRD, TRD, Design docs | Generating planning documents |

### ⚠️ YELLOW LIGHT — Flag and Confirm Before Proceeding

| Area | Risk |
|---|---|
| `scheduler.ts` | Breaks schedule for all users |
| `auth.ts` middleware | Breaks authentication globally |
| Any PATCH/POST/DELETE route | Mutates user data |
| `supabase.ts` (backend config) | Affects all DB connections |
| `app.ts` middleware order | Affects all API endpoints (webhook body parsing critical) |
| Zustand `auth.store.ts` | Breaks login state globally |
| Environment variables | Affects all environments |
| Stripe webhook handler | Financial data integrity |
| New trigger creation | Risk to signup chain |
| New table creation | Schema change requires migration |
| `user_settings`, `user_onboarding`, `user_streaks` | Part of signup chain |
| Any change to auth flow or onboarding screens | — |
| Any INSERT/UPDATE via Express to user-owned tables | — |

### ❌ RED LIGHT — Forbidden Without Explicit User Instruction

| Action | Reason |
|---|---|
| ALTER or DROP any existing table | Irreversible / breaks app |
| DROP or REPLACE any existing trigger/function | May break signup chain |
| DELETE from any user data table | Irreversible |
| Change or revoke any existing RLS policy | Can expose user data |
| Modify `handle_new_user` or `init_user_data` triggers | Most critical path in the system |
| Read `user_id` from `req.body` or query params | Security violation |
| Add Gemini or Stripe API key to frontend code | Secrets exposure |
| Add `localStorage` or `sessionStorage` JWT storage | Auth security violation |
| Remove error boundaries from `App.tsx` | Breaks graceful failure |
| Remove rate limiters from any route | Security exposure |
| Commit directly to `main` or `dev` | Always use `dev-V2` |
| Deploy to production | Requires explicit approval |

---

## 5. Branch & Commit Protocol

### Branches
- `main` — production (NEVER commit directly)
- `dev` — stable development
- `dev-V2` — active feature development (always work here)

### Standard Commit Flow

```bash
# 1. Always work on dev-V2
git checkout dev-V2

# 2. Verify before committing
cd micromove-api && npx tsc --noEmit    # backend TypeScript
cd .. && npm run lint                   # frontend ESLint

# 3. Commit
git add -A
git commit -m "type: short description"

# 4. Push dev-V2
git push origin dev-V2

# 5. Sync dev
git checkout dev
git merge dev-V2 --no-edit
git push origin dev
git checkout dev-V2
```

### Commit Message Format

```
type: short description (imperative mood, max 72 chars)

Types: feat | fix | style | refactor | test | docs | chore

Examples:
fix: show correct user email in Settings Profile section
feat: add slug support to exercise getById endpoint
refactor: centralize scheduling logic in scheduler.ts
style: rename NEXT UP badge to match status enum
chore: update AGENTS.md with live codebase verification
```

### PR Checklist

- [ ] `CLAUDE.md` anti-patterns not violated
- [ ] Security auditor reviewed (auth, data access, secrets)
- [ ] RLS policy added for any new table
- [ ] Trigger chain not broken (signup still works)
- [ ] `data-testid` attributes added to new interactive elements
- [ ] `prefers-reduced-motion` fallbacks on all animations
- [ ] No `user_id` from `req.body`
- [ ] No API keys in frontend files
- [ ] Append-only tables not mutated
- [ ] Migration file created for any schema change
- [ ] `npx tsc --noEmit` passes in `micromove-api/`

---

## 6. Database Operations via Supabase MCP

**Project ID: `yibuufuvvxdlltagsaex`**

### Read Operations (Autonomous)

```sql
-- Accurate row count (list_tables verbose:true returns stale estimates — do not use)
SELECT COUNT(*) FROM public.<table_name>;

-- Auth layer
SELECT COUNT(*), confirmed_at IS NOT NULL as confirmed
FROM auth.users GROUP BY confirmed;

-- Table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = '<target_table>' ORDER BY ordinal_position;

-- RLS policies
SELECT * FROM pg_policies WHERE tablename = '<target_table>';

-- Trigger source
SELECT proname, prosrc FROM pg_proc
WHERE proname IN ('handle_new_user', 'init_user_data', 'handle_session_completion')
AND pronamespace = 'public'::regnamespace;
```

### Write Operations (Require Explicit User Approval)

```
- CREATE TABLE / ALTER TABLE / DROP TABLE
- INSERT seed data
- UPDATE or DELETE production data
- CREATE or DROP indexes
- Modify RLS policies
- Run migrations
```

**Always** use `apply_migration` (not raw `execute_sql`) for schema changes so migrations are tracked.

### Supabase MCP Tool Order

```
1. list_tables          → discover what exists
2. execute_sql          → inspect structure or small reads
3. apply_migration      → schema changes (with user approval)
4. get_logs             → debug runtime errors
5. get_advisors         → performance + security insights
```

### Rate Limits Warning

Supabase rate limit configuration (GoTrue, CAPTCHA, Attack Protection) is **NOT stored in any queryable schema**. Direct the user to: **Supabase Dashboard → Authentication → Rate Limits**.

---

## 7. Database Change Protocol

### 7a. Before Any Schema Change

An agent must:
1. Query the live schema via Supabase MCP to understand the current state
2. Identify all foreign key constraints and triggers referencing the affected table
3. Check existing RLS policies on the table
4. Confirm the change does not break the signup trigger chain

```sql
-- Pre-change required queries
SELECT * FROM pg_policies WHERE tablename = '<target_table>';
SELECT tgname, proname FROM pg_trigger
  JOIN pg_proc ON pg_proc.oid = pg_trigger.tgfoid
  WHERE tgrelid = '<target_table>'::regclass;
SELECT conname, contype FROM pg_constraint WHERE conrelid = '<target_table>'::regclass;
```

### 7b. Adding a New Column

```sql
-- Always provide a sensible default so existing rows aren't broken
ALTER TABLE profiles ADD COLUMN profile_public boolean NOT NULL DEFAULT true;
```

Apply via Supabase MCP:
```
apply_migration(project_id, "add_profile_public_to_profiles", sql)
```

### 7c. Adding a New Table

```sql
CREATE TABLE public.new_table (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS is mandatory for every new table
ALTER TABLE public.new_table ENABLE ROW LEVEL SECURITY;

-- Always add a user-scoped policy as a minimum
CREATE POLICY "new_table_own"
  ON public.new_table FOR ALL
  USING (user_id = auth.uid());
```

### 7d. Migration Format

All schema changes must be expressed as named migrations:

```sql
-- Name: add_challenge_participants_table

CREATE TABLE public.challenge_participants (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge_id UUID NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  progress NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active'
);

ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "challenge_participants_own"
  ON public.challenge_participants
  FOR ALL
  USING (user_id = auth.uid());
```

### 7e. Append-Only Table Protocol

`progress_logs` (300 rows) and `payment_transactions` (0 rows) and `xp_transactions` (136 rows) are INSERT-only.

- Confirm any task touching these tables is SELECT only
- If a task appears to require UPDATE/DELETE, stop and flag it — the requirement is wrong

### 7f. Trigger Changes

Before modifying any trigger or trigger function:
1. Read the current function body: `SELECT prosrc FROM pg_proc WHERE proname = '<name>'`
2. Document what the trigger currently does
3. Write the replacement with the same guarantees preserved
4. Never drop and recreate a trigger without confirming it is not in the signup chain

### 7g. Query Best Practices

```sql
-- Always filter by user_id first (uses index)
SELECT * FROM scheduled_sessions
WHERE user_id = $1 AND status != 'cancelled'
ORDER BY scheduled_at ASC;

-- Always exclude cancelled sessions from schedule queries
WHERE status != 'cancelled'

-- Use LIMIT on all paginated queries
LIMIT 12 OFFSET (page - 1) * 12
```

### 7h. RLS Policy Decision Tree

```
Is this user data?
  YES → USING (user_id = auth.uid())

Is this shared within a team?
  YES → USING (EXISTS (SELECT 1 FROM team_members
                WHERE team_id = <table>.team_id AND user_id = auth.uid()))

Is this a read-only reference/catalogue table (exercises, badges, conditions)?
  YES → SELECT: true (public read), ALL: admin role only

Is this a financial/audit table?
  YES → SELECT only for owner — no INSERT/UPDATE/DELETE from application layer
```

---

## 8. Signup Trigger Chain — The Most Critical Path

**A broken `handle_new_user` or `init_user_data` means new user accounts are created without settings, onboarding state, or streak rows — causing cascading failures across 12+ pages.**

### Live-Verified Chain (do not modify without Yellow Light approval)

```
auth.users INSERT
  → on_auth_user_created → handle_new_user()
      → public.profiles INSERT
          → on_profile_created → init_user_data()
              → public.user_settings INSERT (id)
              → public.user_onboarding INSERT (id)
              → public.user_streaks INSERT (user_id)
```

### Verified Trigger Source

```sql
-- handle_new_user
INSERT INTO public.profiles (id, display_name)
VALUES (NEW.id, COALESCE(
  NEW.raw_user_meta_data->>'display_name',
  NEW.raw_user_meta_data->>'full_name',
  NEW.raw_user_meta_data->>'name', ''
)) ON CONFLICT (id) DO NOTHING;

-- init_user_data
INSERT INTO public.user_settings   (id) VALUES (NEW.id) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_onboarding (id) VALUES (NEW.id) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_streaks    (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
```

**Confirmed gap:** Neither trigger inserts into `goals` or `hydration_goals`. This is the verified root cause of the Dashboard data gap for new users. Any fix must extend `init_user_data` (Yellow Light change) rather than create a parallel seeding path.

---

## 9. Critical System Data Flows

Agents must understand these dependency chains before touching related files:

```
USER SIGNUP
  auth.users → profiles → user_settings, user_onboarding, user_streaks

EXERCISE BREAK COMPLETION
  scheduled_sessions (status → 'completed')
    → trg_scheduled_sessions_complete
      → handle_session_completion()
        → xp_transactions INSERT
          → trg_xp_transaction_change
            → update_user_streak_xp() → user_streaks UPDATE

HYDRATION LOG
  hydration_logs INSERT
    → trg_hydration_log_change
      → update_hydration_daily_summary() → hydration_daily_summary UPSERT

BADGE UNLOCK
  XP/session thresholds crossed (server-side evaluation)
  → user_badges INSERT (trigger_ref = source_id)
  → notifications INSERT (type = 'badge_earned')

CHALLENGE PROGRESS (planned — backend routes exist, DB table not yet created)
  break_completed event → challenge_participants.progress UPDATE
  → check completion threshold → celebration overlay

DASHBOARD DATA FLOW
  GET /api/dashboard → dashboard/overview.ts
    → get_dashboard_data Postgres RPC (9 sections in one round-trip)
    → generateDailySchedule() from scheduler.ts
    → Returns: streak, today_schedule, recent_activity, health_score,
               badges, xp, hydration, missions, pain_trend

EXERCISE NAVIGATION
  ScheduleSlot.exercise_slug → navigate(`/exercise/${slug}/start`)
  → ExercisePlayer → GET /api/exercises/:slug
  → getById.ts (supports UUID or slug)
```

---

## 10. Testing & Validation Protocol

### Unit / Integration Level (Vitest for frontend, Jest for backend)

- Happy path
- Empty state (no data)
- Error state (API failure / network error)
- Loading state

### E2E (Playwright) — Required Pattern

```typescript
test('feature name', async ({ page }) => {
  // data-testid selectors ONLY — never CSS class selectors
  await page.goto('/route')
  await expect(page.getByTestId('component-name')).toBeVisible()

  // Dynamic dates — never hardcoded strings
  const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  await expect(page.getByTestId('date-label')).toContainText(today)
})
```

### Feature Complete Checklist

- [ ] Optimistic updates have cache rollback on error (`onMutate` → `onError`)
- [ ] `prefers-reduced-motion` is respected in all animations
- [ ] All interactive elements have `data-testid` attributes
- [ ] All API errors surface a user-visible error state (not a silent failure)
- [ ] `inv.allOnComplete()` or targeted `inv.xxx()` called after relevant mutations

### Test Commands

```bash
# Frontend unit tests (Vitest)
npm test                        # run once
npm run test:watch              # watch mode
npm run test:coverage           # with coverage

# Backend unit tests (Jest)
cd micromove-api && npm test

# E2E tests (Playwright)
npm run test:e2e
npm run test:e2e:headed         # with browser UI
npm run test:e2e:debug          # debug mode

# All tests
npm run test:all                # Vitest + Playwright
```

### Manual Verification Checklist

- [ ] Dashboard: NextBreak timer counts correctly
- [ ] Schedule page: statuses show COMPLETED / SKIPPED / NEXT UP / UPCOMING accurately
- [ ] Exercise page: Today's Schedule items are clickable and navigate to correct exercise
- [ ] Settings > Profile: shows real user email (not a placeholder)
- [ ] Exercise player: loads from slug URL (`/exercise/seated-cat-cow/start`)
- [ ] No console errors after any auth flow (login, signup, verify email)

### After Any Backend Change

```bash
cd micromove-api
npx tsc --noEmit          # TypeScript check
npm test                   # Jest unit tests
```

### After Any Frontend Change

```bash
npm run lint               # ESLint
npm test                   # Vitest
```

### Before Any PR / Major Push

```bash
npm run test:all           # Vitest + Playwright E2E
```

---

## 11. Security Checklist

Before any API endpoint is deployed:

- [ ] `requireAuth` applied to all user-scoped routes
- [ ] `optionalAuth` used for public routes that personalize (not `requireAuth`)
- [ ] Inputs validated with `express-validator` + `handleValidationErrors`
- [ ] Response uses `success()` / `error()` helpers — never raw `res.json()`
- [ ] Appropriate rate limiter applied (see CLAUDE.md §9 for limiter selection guide)
- [ ] No `supabaseAdmin` usage in `src/` (frontend) files
- [ ] No secrets or credentials in any committed file
- [ ] No user data returned that belongs to a different user
- [ ] No `user_id` read from `req.body` — only from `req.user!.id`

---

## 12. Known Architecture Gotchas (Bugs Fixed — Do Not Reintroduce)

### Gotcha 1: Synthetic Schedule IDs
**Problem:** `scheduler.ts` generated slot IDs like `gen-pos-8-826`. These are NOT real database IDs and cause 404 errors if used for navigation.
**Fix:** Always use `exercise_slug` and `exercise_db_id` fields from the `ScheduleSlot` interface.

### Gotcha 2: Paginated Exercise Matching
**Problem:** Code matched exercises by name against `allExercises` — but only the first 12 (one page) were in memory. Exercises on page 2+ were never found.
**Fix:** Never use paginated results for lookup. Use slug from the API response.

### Gotcha 3: Email Not in Profiles Table
**Problem:** Code read `local?.profile?.email` which was always `undefined` — the `profiles` table has no email column.
**Fix:** Email exists only in `auth.users`. Server-side: use `req.user!.email` (set by `requireAuth`). Frontend: use `useAuthStore().user?.email`.

### Gotcha 4: Cancelled Sessions Showing as UPCOMING
**Problem:** Schedule query included `cancelled` status sessions.
**Fix:** Always add `WHERE status != 'cancelled'` to all `scheduled_sessions` queries.

### Gotcha 5: UUID-Only Exercise Lookup
**Problem:** `getById.ts` only accepted UUIDs, rejecting slug-based navigation.
**Fix:** `getById.ts` now detects UUID vs slug pattern — both are supported.

### Gotcha 6: Circular Module Import (Supabase Client)
**Problem:** `supabase.js` re-export caused a circular module import loop in some bundler configurations.
**Fix:** Use explicit `.ts` extension in the re-export: `import { supabase } from './supabase.ts'`

### Gotcha 7: Auth Lock Contention
**Problem:** Multiple Supabase client instances caused auth token lock contention on concurrent requests.
**Fix:** Unified to a single Supabase client singleton with a custom lock handler (`lock: async (_name, _acquireTimeout, fn) => await fn()`).

---

## 13. Agent Skill Reference

### Available Agent Files

Located in `.agent/agents/`:

```
orchestrator.md          frontend-specialist.md    backend-specialist.md
database-architect.md    game-developer.md          qa-automation-engineer.md
security-auditor.md      performance-optimizer.md   product-manager.md
documentation-writer.md  debugger.md                devops-engineer.md
project-planner.md       mobile-developer.md        (and others)
```

### Available Skills

Located in `.agent/skills/`:

| Skill | Purpose | Typical Agent |
|--------|---------|---------------|
| `scheduler` | Exercise scheduling, reminders, recurring routines | backend-specialist |
| `frontend-design` | UI/UX components, layouts, responsive design, accessibility | frontend-specialist |
| `supabase-postgres-best-practices` | PostgreSQL optimization, Supabase schema, indexes, RLS | database-architect |
| `api-patterns` | REST API architecture, endpoint design, request/response conventions | backend-specialist |
| `testing-patterns` | Unit testing, integration testing, Playwright testing patterns | qa-automation-engineer |
| `systematic-debugging` | Root cause analysis, debugging workflows, issue isolation | debugger, backend-specialist |
| `clean-code` | Refactoring, maintainability, SOLID principles | All development agents |
| `ui-ux-pro-max` | Advanced UI/UX design intelligence | frontend-specialist |
| `react-best-practices` | React 19 + TanStack Query performance patterns | frontend-specialist |
| `vulnerability-scanner` | OWASP 2025, supply chain security | security-auditor |

### Agent Selection Guide

| Task | Primary Agent(s) |
|------|------------------|
| React UI / components / pages | frontend-specialist |
| Animations (Framer Motion, GSAP) | frontend-specialist |
| TanStack Query hooks | frontend-specialist |
| Express API routes | backend-specialist |
| Authentication flow | backend-specialist + security-auditor |
| Stripe / billing | backend-specialist + security-auditor |
| Database schema / migrations | database-architect + security-auditor |
| Supabase RLS policies | database-architect + security-auditor |
| SQL query optimization | database-architect + performance-optimizer |
| Bundle / caching performance | performance-optimizer |
| XP / badges / streaks / missions | game-developer |
| Bug investigation | debugger + appropriate specialist |
| Playwright E2E tests | qa-automation-engineer |
| Vitest / Jest unit tests | qa-automation-engineer |
| Feature planning | product-manager |
| Multi-step features | orchestrator → delegate to specialists |
| API documentation | documentation-writer |

### Agent Workflow Protocol

1. Select the appropriate **Agent(s)** for the task
2. Read the corresponding agent `.md` file in `.agent/agents/`
3. Read the relevant **SKILL.md** before making changes
4. Include **`security-auditor`** for any task involving auth, payments, user data, or DB schema
5. Obtain explicit approval before any destructive DB operations (`DROP`, `ALTER`, etc.)

---

## 14. Key Files Index

| File | Purpose | Risk Level |
|---|---|---|
| `micromove-api/src/services/scheduler.ts` | THE scheduling engine — single source of truth | 🔴 High |
| `micromove-api/src/routes/dashboard/overview.ts` | Dashboard RPC + schedule generation | 🔴 High |
| `micromove-api/src/routes/exercises/getById.ts` | UUID + slug lookup for exercises | 🟡 Medium |
| `micromove-api/src/routes/settings/getSettings.ts` | All settings including auth email injection | 🟡 Medium |
| `micromove-api/src/middleware/auth.ts` | JWT validation + `req.user` injection | 🔴 High |
| `micromove-api/src/middleware/rateLimiter.ts` | All rate limiter tiers | 🟡 Medium |
| `micromove-api/src/utils/response.ts` | `success()` / `error()` API response helpers | 🟢 Low |
| `micromove-api/src/app.ts` | Middleware order (critical for webhooks) | 🔴 High |
| `micromove-api/src/server.ts` | Port binding + background schedulers | 🟡 Medium |
| `micromove-api/src/config/supabase.ts` | supabaseAnon + supabaseAdmin clients | 🔴 High |
| `src/store/auth.store.ts` | Zustand auth — user, session, plan, email | 🔴 High |
| `src/lib/api.js` | Axios-style fetch wrapper + all ROUTES constants | 🟡 Medium |
| `src/lib/queryClient.js` | TanStack Query client + `inv` cache invalidation helpers | 🟡 Medium |
| `src/lib/supabase.ts` | Frontend Supabase client (anon key only) | 🔴 High |
| `src/App.tsx` | All route definitions + error boundaries | 🟡 Medium |
| `src/hooks/useDashboard.ts` | Dashboard data + session mutations | 🟡 Medium |

---

## 15. Current State Snapshot (Verified via Live Supabase MCP)

| Table | Rows | Notes |
|---|---|---|
| `profiles` | 25 | Email/password auth — no OAuth identities live yet |
| `exercises` | 50 | Seeded across 10 categories |
| `exercise_media` | 151 | Media files across exercises |
| `badges` | 58 | Full badge catalogue seeded (12 categories) |
| `user_badges` | 14 | Actively earned badges |
| `scheduled_sessions` | 339 | Sessions exist |
| `session_exercises` | 258 | **Orphaned** — not linked to active sessions |
| `progress_logs` | 300 | Append-only, active |
| `notifications` | 386 | Active |
| `xp_transactions` | 136 | Append-only, active |
| `hydration_logs` | 70 | Active |
| `goals` | 0 | **Not seeded at signup — blocker** |
| `hydration_goals` | 10 | Partially seeded — not in signup trigger |
| `teams` | 0 | B2B feature not yet used |
| `subscriptions` | 0 | Stripe integration built but not live |
| `payment_transactions` | 0 | Append-only, no transactions yet |
| Edge Functions | 0 | None deployed |

---

## 16. Known Blockers (Do Not Ignore)

| # | Blocker | Impact | Recommended Fix |
|---|---|---|---|
| 1 | `goals` not seeded at signup | Goals page empty for new users | Extend `init_user_data` trigger (Yellow Light) |
| 2 | `hydration_goals` not seeded at signup | Hydration page broken for new users | Extend `init_user_data` trigger (Yellow Light) |
| 3 | `session_exercises` rows orphaned from sessions | Exercise playback may break | Seed join records in migration |
| 4 | OAuth buttons present but providers not configured | Google/Apple sign-in fails silently | Configure in Supabase Auth Dashboard first |
| 5 | No email confirmation pending state in auth flow | Users stuck post-signup with no UX guidance | Add email confirmation pending state to auth flow |
| 6 | `challenges` frontend exists but no DB table | Challenge page shows empty state | Design schema with database-architect first |
| 7 | Stripe integration built but not live | Billing page non-functional | Configure STRIPE_WEBHOOK_SECRET + test mode |

---

## 17. Open Architecture Questions

1. **Goals + Hydration Goals seeding**: Should we draft a migration to extend `init_user_data` now, or wait until the Goals page is being actively developed?

2. **Challenges DB schema**: The frontend `Challenges` page exists. Should the `database-architect` design `challenge_participants` as the next step? The backend routes already exist in `micromove-api/src/routes/challenges/`.

3. **Session exercises orphan investigation**: Should we run a backfill investigation query before assuming a blanket migration fix? The 258 orphaned rows may be a real data quality issue (test data, deleted exercises) rather than a trigger bug.

4. **OAuth providers**: Which OAuth providers (Google, Apple, Microsoft) should be configured in Supabase Auth Dashboard before the OAuth buttons go live?

5. **Stripe live mode**: When is the intended go-live date for billing? STRIPE_WEBHOOK_SECRET needs to be configured in both Vercel and Netlify environments.

---

## 18. Memory Context (Auto-Updated)

<claude-mem-context>
# Memory Context

# [Test] recent context, 2026-07-24

Recent work:
- Deep-dive codebase analysis and CLAUDE.md + AGENTS.md rewrite (2026-07-24)
- Fixed circular module import in supabase.js re-export (2026-07-24)
- Fixed auth lock contention by unifying Supabase client singleton (2026-07-24)
- Fixed exercise navigation from Today's Schedule (slug-based routing via scheduler.ts) (2026-07-18)
- Fixed wrong email shown in Settings > Profile (fetch from auth.users, not profiles) (2026-07-18)
- Centralized scheduling engine in scheduler.ts (single source of truth) (2026-07-18)
- Both dev and dev-V2 branches are in sync as of 2026-07-24
</claude-mem-context>
