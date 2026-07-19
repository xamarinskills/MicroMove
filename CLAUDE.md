<!-- code-review-graph MCP tools -->
## MCP Tools: code-review-graph

**IMPORTANT: This project has a knowledge graph. ALWAYS use the
code-review-graph MCP tools BEFORE using Grep/Glob/Read to explore
the codebase.** The graph is faster, cheaper (fewer tokens), and gives
you structural context (callers, dependents, test coverage) that file
scanning cannot.

### When to use graph tools FIRST

- **Exploring code**: `semantic_search_nodes` or `query_graph` instead of Grep
- **Understanding impact**: `get_impact_radius` instead of manually tracing imports
- **Code review**: `detect_changes` + `get_review_context` instead of reading entire files
- **Finding relationships**: `query_graph` with callers_of/callees_of/imports_of/tests_for
- **Architecture questions**: `get_architecture_overview` + `list_communities`

Fall back to Grep/Glob/Read **only** when the graph doesn't cover what you need.

### Key Tools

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

### Workflow

1. The graph auto-updates on file changes (via hooks).
2. Use `detect_changes` for code review.
3. Use `get_affected_flows` to understand impact.
4. Use `query_graph` pattern="tests_for" to check coverage.

---

# MicroMove — Claude AI Rules & Architecture Conventions

> Read this file **before writing any code** for this project.
> These rules are non-negotiable and derived from the actual codebase.

---

## 1. Project Identity

MicroMove is a **desk-wellness SaaS** (not a demo, not an MVP) with:
- 49 Supabase tables
- 50+ REST API endpoints
- 15 page routes, 14+ React hooks
- MediaPipe Pose, Three.js WebGL, Framer Motion, GSAP, Web Audio API
- Supabase Realtime across 4 channels

Always treat this as a **production codebase** — no placeholder data, no lorem ipsum, no hardcoded fallbacks with fake user names.

---

## 2. The Scheduling Engine — SINGLE SOURCE OF TRUTH

> **THE MOST IMPORTANT RULE IN THIS CODEBASE**

```
micromove-api/src/services/scheduler.ts
```

This file is the **only** scheduling algorithm. It is used by:
- `GET /api/dashboard` (dashboard overview)
- `GET /api/schedule/today` (schedule page)
- `GET /api/exercises` → Today's Schedule section

**You MUST NOT:**
- Duplicate scheduling logic in any route, page, component, or hook
- Generate schedule slots in the frontend
- Use synthetic slot IDs (e.g., `gen-pos-8-826`) — they are not real database IDs

**When adding schedule features:** modify `scheduler.ts` first, then consume via API.

---

## 3. Supabase Rules

### 3.1 Which Client to Use

| Context | Client | Import |
|---|---|---|
| Server-side, privileged (writes, auth admin, bypassing RLS) | `supabaseAdmin` | `@/config/supabase` |
| Server-side, user-scoped (RLS-protected) | `supabaseAnon` + user JWT | `@/config/supabase` |
| Frontend queries | Supabase JS via `src/lib/supabase.ts` | — |

**Never import `supabaseAdmin` in frontend code.**

### 3.2 Email is in auth.users, NOT profiles

The `profiles` table has **no `email` column**. Email is stored in Supabase's internal `auth.users` table.

```typescript
// CORRECT — server-side only
const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId);
const email = authUser?.user?.email;

// WRONG
const { data: profile } = await supabase.from('profiles').select('email') // email doesn't exist
```

### 3.3 Exercise Lookup Accepts UUID or Slug

`GET /api/exercises/:id` accepts **both** a UUID and a slug:

```typescript
// Both of these are valid:
/api/exercises/3fa85f64-5717-4562-b3fc-2c963f66afa6
/api/exercises/seated-cat-cow
```

Do **not** assume the ID is always a UUID.

### 3.4 scheduled_sessions Status Enum

```sql
-- Valid values for scheduled_sessions.status:
'scheduled' | 'in_progress' | 'completed' | 'skipped' | 'cancelled'
```

The frontend maps these to UI labels:
- `completed` → **COMPLETED** (green)
- `skipped` → **SKIPPED** (amber)
- `in_progress` → **NEXT UP** (blue pulsing)
- `scheduled` → **UPCOMING** (grey)

**Never** use `'missed'` as a DB status — past unactioned sessions become `'skipped'` at query time.

### 3.5 RLS Awareness

All user-facing tables have Row Level Security. When writing backend queries that need to bypass RLS (e.g., admin actions, batch jobs, webhooks), use `supabaseAdmin`. When queries should be scoped to the authenticated user, use the user's JWT.

---

## 4. API Conventions

### 4.1 Response Format

All API responses use `src/utils/response.ts`:

```typescript
// Success
return success(res, data, 'Human-readable message');

// Error
return error(res, 'message', statusCode, ErrorCodes.SOME_CODE);
```

**Never** return raw `res.json()` or `res.status(xxx).send()` — always use the `success`/`error` helpers.

### 4.2 Rate Limiting

Apply the correct limiter per route:

```typescript
import { generalLimiter, strictLimiter, authLimiter } from '@/middleware/rateLimiter';

// Read endpoints
router.get('/', generalLimiter, requireAuth, handler);

// Auth endpoints (login, signup)
router.post('/login', authLimiter, handler);

// Destructive or expensive endpoints
router.delete('/:id', strictLimiter, requireAuth, handler);
```

### 4.3 Auth Middleware

All protected routes require:
```typescript
import { requireAuth } from '@/middleware/auth';

router.get('/protected', requireAuth, async (req, res) => {
  const userId = req.user!.id; // Always available after requireAuth
});
```

### 4.4 Input Validation

Use `express-validator` for all POST/PATCH routes:
```typescript
import { body, param, validationResult } from 'express-validator';
import { validate } from '@/middleware/validate';

router.patch('/:id',
  param('id').isUUID(),
  body('status').isIn(['completed', 'skipped']),
  validate,
  requireAuth,
  handler
);
```

---

## 5. Frontend Rules

### 5.1 State Management

| State Type | Tool |
|---|---|
| Auth (user, session, plan) | `useAuthStore` (Zustand) — `src/store/auth.store.ts` |
| Server data (API responses) | TanStack Query (`useQuery`, `useMutation`) |
| Local UI state | React `useState` |

**Never** store server data in Zustand. **Never** fetch API data outside of TanStack Query hooks.

### 5.2 API Calls — Always Use the API Layer

```typescript
// CORRECT
import { api, ROUTES } from '../lib/api';
const data = await api.get(ROUTES.DASHBOARD);

// WRONG — direct fetch without the API layer
const data = await fetch('/api/dashboard');
```

### 5.3 Exercise Navigation

When opening an exercise from a scheduled slot:

```typescript
// Use the slug from the API response
const slug = slot.exercise_slug;
navigate(`/exercise/${slug}/start`);

// NEVER use synthetic IDs
navigate(`/exercise/${slot.id}/start`); // slot.id is NOT a real exercise ID
```

### 5.4 No Hardcoded User Data

```typescript
// WRONG
value={local?.profile?.email || "alex.kim@company.com"}

// CORRECT
value={local?.profile?.email || user?.email || ''}
```

**Never** use fake names, placeholder emails, or dummy data anywhere in the app.

### 5.5 Query Keys

Use consistent query keys so cache invalidation works:

```typescript
// ✅ Correct pattern
useQuery({ queryKey: ['dashboard'], queryFn: () => api.get('/api/dashboard') })
useQuery({ queryKey: ['exercises', { page, category }], queryFn: ... })

// ❌ Wrong — unstable key causes cache misses
useQuery({ queryKey: [Math.random()], ... })
```

---

## 6. Naming Conventions

| Type | Convention | Example |
|---|---|---|
| React components | PascalCase | `ExerciseLibraryV2.tsx` |
| Hooks | `use` prefix, camelCase | `useExerciseSession.ts` |
| API route files | camelCase | `getById.ts`, `updateProfile.ts` |
| DB column names | snake_case | `scheduled_at`, `user_id` |
| CSS classes | kebab-case | `scard-head`, `form-grp` |
| Supabase tables | snake_case plural | `scheduled_sessions`, `user_badges` |
| Exercise slugs | kebab-case | `seated-cat-cow`, `physiological-sigh` |

---

## 7. File Organization Rules

### Backend
- One responsibility per file — `getById.ts` only handles GET by ID
- Route index files (`index.ts`) only mount sub-routers — no logic
- All business logic goes in `src/services/` (not in routes)
- All Supabase client config stays in `src/config/supabase.ts`

### Frontend
- Each page has its own folder: `src/pages/PageName/PageName.tsx`
- Page-scoped CSS: `PageName.css` in the same folder
- Hooks that are page-specific live in `src/pages/PageName/hooks/`
- Global hooks live in `src/hooks/`

---

## 8. Anti-Patterns to Avoid

| Anti-Pattern | Why It's Wrong | Correct Approach |
|---|---|---|
| Duplicate scheduling logic | Creates sync bugs across pages | Only `scheduler.ts` generates schedules |
| `supabaseAdmin` in frontend | Security vulnerability | Only use on server-side |
| Paginated data for name-matching | Only first 12 results available | Use slug from API, not name search |
| `res.json()` directly | Bypasses error format contract | Always use `success()`/`error()` helpers |
| UUID validation blocking slug lookup | Exercises can be fetched by slug | Check `isUuid(id)` vs `isSlug(id)` |
| Hardcoded placeholder emails | Shows wrong data to real users | Always source from auth store or API |
| Synthetic schedule IDs for navigation | Exercise not found error (404) | Use `exercise_slug` from schedule slot |

---

## 9. TypeScript Standards

- **Strict mode** is enabled — no implicit `any`
- Use `req.user!.id` (non-null assertion) only after `requireAuth` middleware
- Define interfaces for all API request/response bodies
- Use `supabaseAdmin.auth.admin.getUserById()` return type — check `data.user` not `data`
- `ScheduleSlot` interface lives in `scheduler.ts` — import from there, don't re-declare

---

## 10. Testing Rules

- Unit tests: Vitest (`src/test/`)
- E2E tests: Playwright (`e2e/`)
- Backend tests: Jest (`micromove-api/src/__tests__/`)
- After any route change, run: `npx tsc --noEmit` in `micromove-api/`
- After any frontend change, run: `npm run lint`

---

## 11. Commit Standards

```
type: short description (imperative mood)

Types: feat | fix | style | refactor | test | docs | chore
Max subject line: 72 characters

Examples:
fix: show correct user email in Settings Profile section
feat: add slug support to exercise getById endpoint
refactor: centralize scheduling logic in scheduler.ts
```

Always push to **both** `dev` and `dev-V2` after a fix:
```bash
git push origin dev-V2
git checkout dev && git merge dev-V2 --no-edit && git push origin dev
git checkout dev-V2
```
