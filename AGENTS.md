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

# MicroMove — AI Agent Standard Operating Procedures

> This document defines how AI agents (Claude, Gemini, Codex, Cursor, Windsurf, etc.)
> must behave when working in this repository. Read it fully before making any change.

---

## 1. Mandatory Pre-Work Checklist

Before writing a single line of code, complete all of these:

- [ ] Read `CLAUDE.md` for architectural rules and anti-patterns
- [ ] Read `README.md` for tech stack and project structure
- [ ] Use `semantic_search_nodes` or `query_graph` to understand impacted modules
- [ ] Use `get_impact_radius` if touching a shared service or hook
- [ ] Run `npx tsc --noEmit` in `micromove-api/` if changing backend TypeScript
- [ ] Identify which branch you are on (`git branch --show-current`)

---

## 2. Research Order

When exploring the codebase, always follow this order:

1. **Code Review Graph first** — `semantic_search_nodes`, `query_graph`, `get_architecture_overview`
2. **Grep second** — only if the graph doesn't cover it
3. **Read files third** — only specific files identified in steps 1–2

**Never blindly `cat` entire directories.** Be token-efficient.

---

## 3. Database Operations via Supabase MCP

When you need to inspect or modify the database:

### Read Operations (Allowed autonomously)
```
- Query table structures: information_schema.columns
- Query table data for debugging: SELECT with LIMIT
- Inspect RLS policies: pg_policies
- Check indexes: pg_indexes
```

### Write Operations (Require explicit user approval)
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

---

## 4. What Agents Are Allowed to Modify Autonomously

### ✅ SAFE — Can modify without asking

| Area | Scope |
|---|---|
| Frontend UI components | Styling, layout, JSX structure |
| Frontend hooks | Read-only queries, display logic |
| API route handlers | GET endpoints that only read data |
| CSS files | All `.css` files |
| Type definitions | Adding/extending types and interfaces |
| README / docs | Documentation updates |
| Test files | Adding tests (not removing) |

### ⚠️ REQUIRES CONFIRMATION — Ask before modifying

| Area | Risk |
|---|---|
| `scheduler.ts` | Breaks schedule for all users |
| `auth.ts` middleware | Breaks authentication |
| Any PATCH/POST/DELETE route | Mutates user data |
| `supabase.ts` config | Affects all DB connections |
| `app.ts` | Affects all API endpoints |
| Zustand `auth.store.ts` | Breaks login state globally |
| Environment variables | Affects all environments |
| Stripe webhook handler | Financial data integrity |

### ❌ FORBIDDEN — Never do these without explicit user instruction

| Action | Reason |
|---|---|
| Drop or truncate any table | Irreversible data loss |
| Delete production data | Irreversible |
| Modify RLS policies | Can expose user data |
| Change subscription/billing logic | Financial risk |
| Remove error boundaries | Breaks graceful failure |
| Remove rate limiters | Security exposure |
| Commit directly to `main` | Always use dev/dev-V2 |

---

## 5. Branch & Commit Protocol

### Branches
- `main` — production (never commit directly)
- `dev` — stable development
- `dev-V2` — active feature development

### Standard Commit Flow

```bash
# 1. Work on dev-V2
git checkout dev-V2

# 2. Make changes, verify
npx tsc --noEmit    # backend
npm run lint        # frontend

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
```

---

## 6. Testing & Validation Protocol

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

### Manual Verification Checklist
- [ ] Dashboard: NextBreak timer counts correctly
- [ ] Schedule page: statuses show COMPLETED/SKIPPED/NEXT UP/UPCOMING accurately
- [ ] Exercise page: Today's Schedule items are clickable and navigate to correct exercise
- [ ] Settings > Profile: shows real user email (not placeholder)
- [ ] Exercise player: loads from slug URL (`/exercise/seated-cat-cow/start`)

---

## 7. Database Change Protocol

### Adding a New Column

```sql
-- Always provide a sensible default so existing rows aren't broken
ALTER TABLE profiles ADD COLUMN profile_public boolean NOT NULL DEFAULT true;
```

Apply via Supabase MCP:
```
apply_migration(project_id, "add_profile_public_to_profiles", sql)
```

### Adding a New Table

```sql
CREATE TABLE new_table (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Always add RLS
ALTER TABLE new_table ENABLE ROW LEVEL SECURITY;

-- Always add user-scoped policy
CREATE POLICY "Users can only access their own data"
  ON new_table FOR ALL
  USING (auth.uid() = user_id);
```

### Query Best Practices

```sql
-- Always filter by user_id first (uses index)
SELECT * FROM scheduled_sessions
WHERE user_id = $1 AND status = 'scheduled'
ORDER BY scheduled_at ASC;

-- For schedule queries, always exclude 'cancelled' status
WHERE status != 'cancelled'

-- Use LIMIT on all paginated queries
LIMIT 12 OFFSET (page - 1) * 12
```

---

## 8. Known Architecture Gotchas

> These are real bugs that have been fixed. Don't reintroduce them.

### Gotcha 1: Synthetic Schedule IDs
**Problem:** `scheduler.ts` used to generate slot IDs like `gen-pos-8-826`. These are NOT real database IDs and will cause 404 errors if used for navigation.  
**Fix:** Use `exercise_slug` and `exercise_db_id` fields from the `ScheduleSlot` interface.

### Gotcha 2: Paginated Exercise Matching
**Problem:** Code that matched exercises by name against `allExercises` only searched the first 12 (one page). Exercises on page 2+ were never found.  
**Fix:** Never use paginated results for lookup. Use slug from the API.

### Gotcha 3: Email Not in Profiles Table
**Problem:** Code read `local?.profile?.email` which was always undefined because the `profiles` table has no `email` column.  
**Fix:** Fetch from `auth.users` via `supabaseAdmin.auth.admin.getUserById(userId)` on the server side.

### Gotcha 4: Cancelled Sessions Showing in Schedule
**Problem:** Schedule query included `cancelled` status sessions, causing old/cancelled items to appear as UPCOMING.  
**Fix:** Always add `WHERE status != 'cancelled'` to `scheduled_sessions` queries.

### Gotcha 5: UUID-Only Exercise Lookup
**Problem:** `getById.ts` only accepted UUIDs, rejecting slug-based navigation.  
**Fix:** Check `isUuid(id)` — if false, treat as slug and query by `slug` column.

---

## 9. Agent Skill Reference

This repo uses the `.agent/` framework with specialized skills:

| Skill | When to Use |
|---|---|
| `scheduler` | Anything touching exercise scheduling |
| `frontend-design` | UI/UX component work |
| `supabase-postgres-best-practices` | DB schema or query optimization |
| `api-patterns` | New API endpoint design |
| `testing-patterns` | Adding unit or integration tests |
| `systematic-debugging` | Diagnosing unexpected behavior |
| `clean-code` | Code review and refactoring |

Read the skill's `SKILL.md` before applying it.

---

## 10. Security Checklist

Before any API endpoint is deployed:

- [ ] `requireAuth` middleware is applied to all user-scoped routes
- [ ] Inputs are validated with `express-validator` + `validate` middleware
- [ ] Response uses `success()` / `error()` helpers (no raw JSON)
- [ ] Rate limiter is applied (`generalLimiter` or `strictLimiter`)
- [ ] No `supabaseAdmin` usage in frontend code
- [ ] No secrets or credentials in any committed file
- [ ] No user data returned that belongs to a different user

---

<claude-mem-context>
# Memory Context

# [Test] recent context, 2026-07-18

Recent work:
- Fixed exercise navigation from Today's Schedule (slug-based routing via scheduler.ts)
- Fixed wrong email shown in Settings > Profile (fetch from auth.users, not profiles)
- Centralized scheduling engine in scheduler.ts (single source of truth)
- Both dev and dev-V2 branches are in sync as of 2026-07-18
</claude-mem-context>
