# Plan - Dashboard Telemetry & Badge Timezone Synchronization

## Overview
This development plan outlines the modifications needed to eliminate duplicate API requests, fix timezone alignment bugs in database triggers and API progress calculators, wire up static frontend widgets to live Supabase backend data, and mount the realtime update hook.

---

## Project Type
- **Project Type**: WEB
- **Primary Agent**: `frontend-specialist` (React UI) & `backend-specialist` (Node/Express API & Supabase DB)

---

## Success Criteria
1. Single dashboard network query fetched on mount (Query deduplication).
2. Timezones saved as IANA strings (e.g., `'America/New_York'`) in profiles and processed correctly in UTC triggers.
3. All dashboard KPI cards (Pain Score, Breaks Today, Streak, Time Moved) populated with real telemetry instead of static stubs.
4. Pain Tracker successfully logs pain values (value matches backend body requirements).
5. Weekly chart, Pain Trend, and Health Score Ring reflect actual user session statistics.
6. Realtime subscription active and responsive to database updates (mounted without TypeErrors).

---

## Critical Risks, Failures, & UI/UX Impact

| Risk / Failure Point | Component | Technical Impact | UI/UX Impact & Mitigation |
| :--- | :--- | :--- | :--- |
| **Invalid Timezone Formats** | Database & Express API | Non-IANA timezone strings from old profiles will cause SQL `AT TIME ZONE` queries to fail. | **UI Crash**: Sidebar/stats fail to load.<br>**Mitigation**: Default to `'America/New_York'` on both server and DB if timezone validation fails. |
| **Silent Data Loss on Pain Log** | `PainTracker.tsx` | Mismatch of `{score}` vs `{value}` meant API discarded payload silently. | **Broken Trust**: User submits score but it never updates.<br>**Mitigation**: Add error toast notifications and local optimistic updates to immediately show status. |
| **Empty Chart Layout Collapse** | `WeeklyChart`, `PainChart` | Transitioning from 100% mocked data to real telemetry will result in empty data arrays for new users. | **Visual Breakdown**: Collapsed SVG lines and blank bars.<br>**Mitigation**: Implement smooth gradient-tinted default skeleton bars and clear placeholder messages ("Schedule your first break!"). |
| **DOM Pollution & Memory Leaks** | `useDashboardRealtime.ts` | The hook inserts celebration elements directly into the HTML body using `document.createElement`. | **Frozen Screens**: Web page leaks memory and slows down on consecutive badge achievements.<br>**Mitigation**: Re-engineer badge celebrations as React portals or self-cleaning component overlays. |
| **Duplicate Render Flickering** | `AppLayout` Query Unification | If query keys are unified without proper `staleTime`, both components refetch concurrently. | **Visual Shimmering**: Sidebar and page contents flicker on navigation.<br>**Mitigation**: Set a uniform `staleTime: 60000` and use React Context to share data downward. |
| **Transaction Timeouts on Sync Triggers** | Supabase Postgres DB | Triggers evaluate 58 badges synchronously on session completion, blocking the UI response. | **Spinning Spinners**: Session completion button takes seconds to respond.<br>**Mitigation**: Keep transactions short; log only the base progress and decouple badge evaluation asynchronously in Phase 4. |

---

## Tech Stack
- **Frontend**: React (Vite, TypeScript, TanStack Query)
- **Backend API**: Express, Node.js (TypeScript)
- **Database**: PostgreSQL (Supabase RLS/triggers)

---

## File Structure
Modified files will be organized under their respective projects:
```
/Users/sumit/Documents/Posture/Test/
├── micromoveDB/
│   └── migration_badges.sql             # SQL trigger rewrite and backfill migration
├── micromove-api/src/routes/
│   ├── dashboard/
│   │   └── overview.ts                  # GET /api/dashboard logic (real SQL aggregations)
│   └── badges/
│       └── userBadges.ts                # Timezone-aware badge progress calculations
├── src/
│   ├── components/
│   │   ├── AppLayout.tsx                # Mount realtime hook, unify query keys
│   │   └── dashboard/
│   │       ├── PainTracker.tsx          # Fix POST payload (score -> value)
│   │       └── RecentActivity.tsx       # Fix relativeTime parsing to use ISO
│   ├── hooks/
│   │   └── useDashboardRealtime.ts      # Fix config route import
│   ├── lib/
│   │   └── api.js                       # Fix production console.log, add realtime config route
│   └── pages/
│       └── Settings/
│           └── Settings.tsx             # Standardize timezone selection values to IANA
```

---

## Task Breakdown

### Phase 1: Database Trigger & Timezone Alignment (P0)

#### Task 1: Timezone-Aware SQL Trigger Function Rewrite
- **Agent**: `backend-specialist`
- **Skills**: `database-design`, `supabase-postgres-best-practices`
- **Dependencies**: None
- **INPUT**: Current `handle_session_completion` trigger code in Supabase
- **OUTPUT**: Updated timezone-aware `handle_session_completion` function in `micromoveDB/migration_badges.sql`
- **VERIFY**: Executing migration via Supabase SQL tool succeeds. Trigger converts session completion timestamps to the profile's timezone correctly before updating `user_streaks`.

#### Task 2: Retroactive Streak & Badge Backfill
- **Agent**: `backend-specialist`
- **Skills**: `database-design`
- **Dependencies**: Task 1
- **INPUT**: Target user ID `99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4` completed sessions history
- **OUTPUT**: Backfill execution query in `micromoveDB/migration_badges.sql`
- **VERIFY**: `user_streaks` for the target user has a timezone-normalized `current_streak` of `2` and `longest_streak` of `2`.

---

### Phase 2: API Enhancements (P1)

#### Task 3: Timezone-Aware userBadges API
- **Agent**: `backend-specialist`
- **Skills**: `api-patterns`
- **Dependencies**: Task 1
- **INPUT**: `micromove-api/src/routes/badges/userBadges.ts`
- **OUTPUT**: Modified `userBadges.ts` querying timezone and calculating dynamic counts for "Early Bird" and "Lunchtime Lifter" using IANA string conversions.
- **VERIFY**: `GET /api/badges/user` returns accurate in-progress percentage indicators for timezone-bound badges.

#### Task 4: Real Statistics Calculation in Dashboard Overview
- **Agent**: `backend-specialist`
- **Skills**: `api-patterns`, `database-design`
- **Dependencies**: Task 2
- **INPUT**: `micromove-api/src/routes/dashboard/overview.ts`
- **OUTPUT**: Modified `overview.ts` with real SQL queries aggregating:
  - `breaks_target` & `time_goal_minutes` from the `goals` table.
  - `breaks_delta` (completed count difference today vs yesterday).
  - `pain_score` from `user_metrics`.
  - `pain_from` (pain score from 30 days prior).
  - `weekly_progress` (completed breaks per day of the current week).
  - `health_score` (consistency, pain average, streak formula).
  - `pain_trend` (last 30/90 days pain history).
  - `pain_tracker` (condition area pain reductions and trend).
  - `time_iso` timestamps added to session objects.
- **VERIFY**: `GET /api/dashboard` contains real statistics instead of hardcoded numbers and stub arrays.

---

### Phase 3: Frontend Alignment & Bug Fixes (P2)

#### Task 5: Timezone Input Standardization
- **Agent**: `frontend-specialist`
- **Skills**: `frontend-design`
- **Dependencies**: None
- **INPUT**: `src/pages/Settings/Settings.tsx`
- **OUTPUT**: Modified dropdown mapping in `Settings.tsx` saving IANA identifiers to the user profile instead of display-only offsets.
- **VERIFY**: Setting updates save values like `'America/New_York'` to the `profiles.timezone` column.

#### Task 6: Pain Tracker POST Mismatch Fix
- **Agent**: `frontend-specialist`
- **Skills**: `clean-code`
- **Dependencies**: None
- **INPUT**: `src/components/dashboard/PainTracker.tsx`
- **OUTPUT**: Payload in API post mutation updated: `{ value: sliderVal }` instead of `{ score: sliderVal }`.
- **VERIFY**: Submitting a pain score no longer returns validation errors; updates `user_metrics` in the database.

#### Task 7: Query Key Unification (De-duplication)
- **Agent**: `frontend-specialist`
- **Skills**: `react-best-practices`
- **Dependencies**: Task 4
- **INPUT**: `src/components/AppLayout.tsx` and `src/pages/Dashboard/Dashboard.tsx`
- **OUTPUT**: AppLayout queries unified with the `['dashboard']` key. AppLayout sidebar and header read data from the main query cache.
- **VERIFY**: Network inspection shows exactly one `GET /api/dashboard` call on dashboard mount.

#### Task 8: Realtime Subscription Mounting
- **Agent**: `frontend-specialist`
- **Skills**: `clean-code`
- **Dependencies**: None
- **INPUT**: `src/components/AppLayout.tsx`, `src/lib/api.js`, and `src/hooks/useDashboardRealtime.ts`
- **OUTPUT**:
  - `api.js` updated to include the `/api/dashboard/realtime-config` route.
  - `AppLayout.tsx` imports and calls `useDashboardRealtime()`.
- **VERIFY**: Realtime listeners subscribe without runtime config TypeErrors.

#### Task 9: Relative Time Parsing Fix
- **Agent**: `frontend-specialist`
- **Skills**: `clean-code`
- **Dependencies**: Task 4
- **INPUT**: `src/components/dashboard/RecentActivity.tsx`
- **OUTPUT**: `RecentActivity.tsx` relativeTime call updated to parse the new `time_iso` parameter.
- **VERIFY**: Timestamps display as "X minutes ago" instead of "NaN ago".

---

## Phase X: Verification Checklist

### 1. Run Automated Checks
```bash
# Check syntax, lint, and types
npm run lint && npx tsc --noEmit

# Run project audit suite
python .agent/scripts/checklist.py .
```

### 2. Manual Test List
- [x] Timezone selection in settings successfully persists to database as IANA key.
- [x] Logging pain score inserts row to `progress_logs` and updates `user_metrics`.
- [x] Next break countdown timers match local timezone hours.
- [x] No duplicate `GET /api/dashboard` queries fired.
- [x] Badges show real percentage bars representing timezone-normalized sessions.

---

## ✅ PHASE X COMPLETE
- Lint: ✅ Pass
- Security: ✅ No critical issues
- Build: ✅ Success
- Date: 2026-06-22
