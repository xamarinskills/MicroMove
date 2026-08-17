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

# MicroMove — Gemini / Antigravity Agent Rules

> This file governs AI-assisted development for MicroMove using the Antigravity IDE
> (Gemini Deep Mind). All rules here are binding in addition to GEMINI.md agent rules.

---

## Project Quick Reference

```
App:      MicroMove — desk-wellness SaaS
Tagline:  "Move More. Hurt Less."
Stack:    React 19 + Vite 8 · Express 4 · Supabase · TypeScript · TanStack Query · Zustand
DB:       Supabase project yibuufuvvxdlltagsaex (49 tables)
API URL:  http://localhost:5001 (dev) · https://micromove-api.vercel.app (prod)
App URL:  http://localhost:5173 (dev) · https://micro-move.netlify.app (prod)
Branches: dev (stable) · dev-V2 (active feature)
```

---

## Critical Architecture Rules

### Rule 1: ONE Scheduling Engine

`micromove-api/src/services/scheduler.ts` is the **only** place that generates the daily exercise schedule. Every page (Dashboard, Schedule, Exercise Library) consumes it via API — none of them compute schedules independently.

**If you need to change schedule behavior → edit `scheduler.ts` only.**

### Rule 2: Exercise Navigation = Slug, Not Slot ID

Schedule slots have a `exercise_slug` field. **Always** use it for navigation:

```typescript
// ✅ Correct
navigate(`/exercise/${slot.exercise_slug}/start`);

// ❌ Wrong — slot.id is a synthetic ID, not an exercise ID
navigate(`/exercise/${slot.id}/start`);
```

### Rule 3: Email is in auth.users

The `profiles` table has no email column. Email **only** exists in Supabase's `auth.users` table:

```typescript
// ✅ Server-side only
const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
const email = data?.user?.email;

// ✅ Frontend fallback
const { user } = useAuthStore();
const email = local?.profile?.email || user?.email || '';
```

### Rule 4: Session Status Values

```typescript
type SessionStatus = 'scheduled' | 'in_progress' | 'completed' | 'skipped' | 'cancelled';

// UI labels:
// completed  → COMPLETED (green)
// skipped    → SKIPPED (amber)
// in_progress → NEXT UP (blue, pulsing)
// scheduled  → UPCOMING (grey)
// cancelled  → hidden from UI
```

### Rule 5: supabaseAdmin is Server-Only

`supabaseAdmin` (service role key) must **never** appear in frontend code under `src/`. It belongs only in `micromove-api/src/`.

---

## Supabase MCP Usage

Available MCP: `supabase-mcp-server`  
Project ID: `yibuufuvvxdlltagsaex`

### When Inspecting DB

```
1. list_tables           → find what tables exist
2. execute_sql           → inspect schema, debug queries
3. get_advisors          → performance + security recommendations
4. get_logs              → runtime error investigation
```

### When Modifying DB (Require User Approval)

```
apply_migration          → tracked schema changes (preferred over raw execute_sql for DDL)
```

---

## Development Workflow

### Start a Session

1. Read `CLAUDE.md` for architectural rules
2. Use graph tools to understand the affected area before reading files
3. Run `git status` to verify clean working tree and correct branch

### Make Changes

1. Frontend changes → `src/pages/`, `src/components/`, `src/hooks/`
2. Backend changes → `micromove-api/src/routes/`, `micromove-api/src/services/`
3. After backend: `cd micromove-api && npx tsc --noEmit`
4. After frontend: `npm run lint`

### Commit & Push

```bash
git add -A
git commit -m "type: description"
git push origin dev-V2
git checkout dev && git merge dev-V2 --no-edit && git push origin dev
git checkout dev-V2
```

---

## Frontend Page Map

| Route | Page Component | Data Source |
|---|---|---|
| `/dashboard` | `Dashboard.tsx` | `GET /api/dashboard` |
| `/exercises` | `ExerciseLibraryV2.tsx` | `GET /api/exercises` + schedule from dashboard |
| `/schedule` | `Schedule.tsx` | `GET /api/schedule/today` |
| `/exercise/:id/start` | `ExercisePlayer.tsx` | `GET /api/exercises/:id` (UUID or slug) |
| `/pain-conditions` | `PainConditions.tsx` | `GET /api/conditions` + user conditions |
| `/progress` | `ProgressPage.tsx` | `GET /api/progress` |
| `/badges` | `Badges.tsx` | `GET /api/badges` |
| `/settings` | `Settings.tsx` | `GET /api/settings` (8 sections) |
| `/team` | `TeamAdmin.tsx` | `GET /api/teams` |

---

## Key Files Index

| File | Purpose |
|---|---|
| `micromove-api/src/services/scheduler.ts` | THE scheduling engine — single source of truth |
| `micromove-api/src/routes/exercises/getById.ts` | UUID + slug lookup for exercises |
| `micromove-api/src/routes/settings/getSettings.ts` | All settings including auth email injection |
| `micromove-api/src/middleware/auth.ts` | JWT validation + `req.user` injection |
| `micromove-api/src/utils/response.ts` | `success()` / `error()` API response helpers |
| `src/store/auth.store.ts` | Zustand auth — user, session, plan, email |
| `src/lib/api.ts` | Axios-based API client with auth header |
| `src/hooks/useSettings.ts` | Settings state management (local + server sync) |
| `src/App.tsx` | All route definitions + error boundaries |

---

## Known Good Patterns

### Backend Route
```typescript
import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { success, error, ErrorCodes } from '@/utils/response';
import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

const router = Router();

router.get('/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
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

### Frontend TanStack Query Hook
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function useSomeData() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['some-data'],
    queryFn: () => api.get('/api/some-endpoint'),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: any) => api.patch('/api/some-endpoint', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['some-data'] });
    },
  });

  return { data, isLoading, error, update: updateMutation.mutate };
}
```

---

## Anti-Patterns Hall of Shame

> These bugs have all been encountered and fixed in this project. Do not reintroduce them.

| Bug | Root Cause | Status |
|---|---|---|
| Exercise nav → 404 error | Used synthetic slot ID (`gen-pos-8-826`) instead of `exercise_slug` | ✅ Fixed 2026-07-17 |
| Wrong email in Settings | `profiles` table has no email — fell back to hardcoded `alex.kim@company.com` | ✅ Fixed 2026-07-18 |
| Cancelled sessions shown as UPCOMING | `scheduled_sessions` query didn't exclude `cancelled` status | ✅ Fixed earlier |
| Schedule status not updating (SKIPPED) | Missed sessions not being marked skipped by scheduler | ✅ Fixed earlier |
| Exercises not found by name match | Name-match used paginated data (only first 12 results) | ✅ Fixed 2026-07-17 |
