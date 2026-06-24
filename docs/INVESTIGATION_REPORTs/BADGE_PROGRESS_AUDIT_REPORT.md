# Badge Progress Audit Report: Gamification Engine & Timezone Verification

- **Target User ID**: `99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4` (Sumit Sisodia)
- **Investigation Date**: June 20, 2026
- **Status**: Completed (Investigation & Logic Audit Only — No Code or Database Changes Applied)

---

## 1. User Activity Summary

The target user has completed a total of **6 exercise breaks** logged in the database:
- **Yesterday (2026-06-19)**: 1 completed break session
- **Today (2026-06-20)**: 5 completed break sessions

### Complete Completed Sessions Log (from `public.scheduled_sessions`)

| Session ID | Exercise Name / Title | Status | Completed At (UTC) | Completed At (Local EDT / UTC-4) |
|---|---|---|---|---|
| `e01e04ad-3974-4c17-865a-41f25d7e1bc5` | Standing Lumbar Extension | `completed` | `2026-06-19 21:17:17.174+00` | `2026-06-19 17:17:17` (05:17 PM) |
| `96fd1e06-daa6-4f8d-86eb-1b68b846f777` | 20-20-20 Rule | `completed` | `2026-06-20 11:45:14.884+00` | `2026-06-20 07:45:14` (07:45 AM) |
| `3f9b707e-6a4d-4c48-8084-97c3fb28a84d` | Near-Far Focus Drill | `completed` | `2026-06-20 11:48:42.170+00` | `2026-06-20 07:48:42` (07:48 AM) |
| `769b0d89-9236-4062-b947-e5d2ef49676a` | Physiological Sigh | `completed` | `2026-06-20 11:49:42.948+00` | `2026-06-20 07:49:42` (07:49 AM) |
| `c77993f9-416a-446d-85fa-04dfd4216762` | Seated Ankle Pumps | `completed` | `2026-06-20 11:50:52.939+00` | `2026-06-20 07:50:52` (07:50 AM) |
| `f592609f-4c4a-4de7-a083-4c44ae9a3d91` | Micro Break — 90 Seconds | `completed` | `2026-06-20 11:52:39.764+00` | `2026-06-20 07:52:39` (07:52 AM) |

---

## 2. Badge Definitions

Below are the criteria catalogued for the badges currently under audit:

| Badge Name | Slug | Category | Condition Type | Condition Value | Description |
|---|---|---|---|---|---|
| **Getting Started** | `getting-started` | `streak` | `streak_days` | 3 | Complete breaks on 3 days in a row |
| **On a Roll** | `on-a-roll` | `streak` | `streak_days` | 7 | Maintain a 7-day streak |
| **Two Week Warrior** | `two-week-warrior` | `streak` | `streak_days` | 14 | Maintain a 14-day streak |
| **Monthly Mover** | `monthly-mover` | `streak` | `streak_days` | 30 | Maintain a 30-day streak |
| **Quarter Strong** | `quarter-strong` | `streak` | `streak_days` | 90 | Maintain a 90-day streak |
| **Half Year Hero** | `half-year-hero` | `streak` | `streak_days` | 180 | Maintain a 180-day streak |
| **Year of Movement** | `year-of-movement` | `streak` | `streak_days` | 365 | Maintain a 365-day streak |
| **Early Bird** | `early-bird` | `schedule` | `custom` | 5 | Complete a break before 9:00 AM on 5 different days |
| **Lunchtime Lifter** | `lunchtime-lifter` | `schedule` | `custom` | 5 | Complete a break between 11:30 AM and 1:30 PM on 5 days |

---

## 3. Current Database Values

Actual metrics fetched directly from `public.user_streaks` for the target user ID:

```json
{
  "id": "dc8c0cba-1f33-4b98-b6a4-b2dc5db0cb7f",
  "user_id": "99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4",
  "current_streak": 0,
  "longest_streak": 0,
  "highest_streak": 0,
  "total_sessions": 6,
  "total_points": 10,
  "last_active_date": null,
  "updated_at": "2026-06-20 12:23:33.962109+00"
}
```

> [!NOTE]
> - `total_sessions` is correctly synced to `6` (matching the 6 completed sessions).
> - `current_streak` and `longest_streak` remain at `0` in the database.
> - `last_active_date` is `null`.

---

## 4. API Responses

When calling `GET /api/badges/user`, the backend constructs and returns the following structure:

- **`earned`**: Contains the unlocked **First Step** badge.
- **`in_progress`**: Returns `[]` (an empty array).
- **`total_earned`**: `1`
- **`total_points`**: `10`

### Backend Route Logic Snippet (`micromove-api/src/routes/badges/userBadges.ts`):
```ts
const total_sessions = streakResult.data?.total_sessions ?? 0;
const longest_streak = streakResult.data?.longest_streak ?? 0;
const in_progress: any[] = [];

if (allBadgesResult.data) {
  for (const badge of allBadgesResult.data) {
    if (earnedIds.has(badge.id)) continue;

    let progress_pct = 0;
    if (badge.condition_type === 'session_count' && badge.condition_value) {
      progress_pct = Math.min(100, Math.round((total_sessions / badge.condition_value) * 100));
    } else if (badge.condition_type === 'streak_days' && badge.condition_value) {
      progress_pct = Math.min(100, Math.round((longest_streak / badge.condition_value) * 100));
    }

    if (progress_pct > 0) {
      in_progress.push({
        id: badge.id,
        badge_id: badge.id,
        progress_pct
      });
    }
  }
}
```

> [!WARNING]
> Because `progress_pct` evaluates to `0` for streak badges (since `longest_streak = 0`), they are excluded from the `in_progress` array. Furthermore, badges with `condition_type = 'custom'` (such as `early-bird` and `lunchtime-lifter`) have no evaluation statements, so they default to `progress_pct = 0` and are also excluded.

---

## 5. Expected Progress vs. Actual Progress

If streaks and custom categories were being calculated correctly, here is how the progress values should compare:

| Badge Name | Condition | Expected Count (EDT local) | Expected Progress (%) | Actual Progress in UI | Discrepancy |
|---|---|---|---|---|---|
| **Getting Started** | 3-day streak | 2 / 3 days | **67%** | `0/3` · **0%** | Stuck at 0% (DB streak is 0) |
| **On a Roll** | 7-day streak | 2 / 7 days | **29%** | `0/7` · **0%** | Stuck at 0% (DB streak is 0) |
| **Two Week Warrior** | 14-day streak | 2 / 14 days | **14%** | `0/14` · **0%** | Stuck at 0% (DB streak is 0) |
| **Monthly Mover** | 30-day streak | 2 / 30 days | **7%** | `0/30` · **0%** | Stuck at 0% (DB streak is 0) |
| **Early Bird** | 5 early days | 1 / 5 days | **20%** | `0/5` · **0%** | Stuck at 0% (API lacks custom logic) |
| **Lunchtime Lifter** | 5 lunch days | 0 / 5 days | **0%** | `0/5` · **0%** | Correctly 0% but for wrong reasons |

---

## 6. Frontend Rendering Analysis

Tracing frontend behavior in [Badges.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/Badges/Badges.tsx) and [useBadges.ts](file:///Users/sumit/Documents/Posture/Test/src/hooks/useBadges.ts):

1. **State Hook Check**: The React hook `useBadges` fetches the payload. The helper function `getProgress(badgeId)` parses `in_progress`:
   ```ts
   const getProgress = (badgeId: string): number =>
     userBadges.data?.in_progress?.find((b) => b.badge_id === badgeId || b.id === badgeId)?.progress_pct ?? 0;
   ```
2. **Badge Card Layout**: In `Badges.tsx`, the card determines its visual label and progress percentage:
   ```ts
   const progress = getProgress(badge.id);
   const requiredVal = badge.condition_value || 0;
   const currentVal = Math.round((progress / 100) * requiredVal);
   ```
3. **Conclusion**: The frontend is acting strictly as a display layer. It correctly maps and renders the exact progress integers it receives from the API. Because the API omits these badges from `in_progress`, the UI defaults to `0 / Required` and `0%`. **Frontend is NOT ignoring returned values; the API payload is empty.**

---

## 7. Backend Calculation Analysis

Tracing backend logic in [userBadges.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/badges/userBadges.ts):

- **Streak Badge Progress**: Calculated strictly as `(longest_streak / badge.condition_value) * 100`. Because `longest_streak` is `0` in `user_streaks`, the API computes `0%` progress.
- **Custom Badge Progress**: The API lacks any logic blocks checking `condition_type === 'custom'`. Therefore:
  - **Early Bird** (`early-bird`) is skipped.
  - **Lunchtime Lifter** (`lunchtime-lifter`) is skipped.

---

## 8. Timezone Analysis (Database vs. Backend vs. Frontend)

> [!IMPORTANT]
> The database runs strictly on **UTC** (as verified by `SHOW timezone;` yielding `UTC`). 

### How Streaks Handle Timezones
The daily streak engine is run inside the PostgreSQL database trigger function `handle_session_completion()`:
- It tracks consecutive dates using `last_active_date` of type `DATE`.
- When a session is completed, it compares the last active date with `CURRENT_DATE`.
- Because the database server runs in `UTC`, **`CURRENT_DATE` evaluates to the current UTC date**. 
- This means streaks are calculated using **consecutive UTC calendar days** rather than local user days.

#### The Streak Reset Bug Scenario (EDT vs UTC):
If a user in EDT (UTC-4) completes breaks on consecutive local calendar days:
- **Session 1**: Completed on Monday at **10:00 AM EDT** $\to$ `Monday 02:00 PM UTC` (UTC Date = Monday).
- **Session 2**: Completed on Tuesday at **09:00 PM EDT** $\to$ `Wednesday 01:00 AM UTC` (UTC Date = Wednesday).

*Streak Result*:
- Local User: Sessions completed on consecutive days (Monday, Tuesday).
- Database UTC: Sessions logged on Monday and Wednesday. **Tuesday is empty**.
- When Session 2 fires, `v_last_active` is Monday. The trigger evaluates `CURRENT_DATE - 1 day` (Wednesday - 1 day = Tuesday). Since Monday $\neq$ Tuesday, **the streak resets to 1**.

### How Schedule Badges (Early Bird / Lunchtime Lifter) Handle Timezones
- **Database Storage**: The `scheduled_sessions.completed_at` column is stored as `timestamptz` (standard UTC internally).
- **User timezone configuration**: A `timezone` column exists in the `profiles` table. However:
  1. For Sumit, it is currently `null`.
  2. The Settings page (`Settings.tsx`) saves non-standard timezone display strings (e.g. `'UTC-05:00 Eastern Time (ET)'`) rather than standard IANA timezone identifiers (e.g. `'America/New_York'`). This will fail database conversion queries like `AT TIME ZONE`.
  3. The trigger function `handle_session_completion()` does not reference or load the user's profile timezone.

#### The Time-of-Day Badge Miscalculation Scenario:
Sumit's today's sessions occurred between `11:45 AM UTC` and `11:52 AM UTC`.
- **In Local Time (EDT/UTC-4)**: `07:45 AM` to `07:52 AM` $\to$ **Qualifies for Early Bird** (before 09:00 AM).
- **In UTC Time**: `11:45 AM` to `11:52 AM` $\to$ **Qualifies for Lunchtime Lifter** (between 11:30 AM and 01:30 PM).

If the system calculates progress without timezone offset conversion:
- Sumit would receive progress for **Lunchtime Lifter** (incorrectly, since he took the break in the morning).
- Sumit would receive **no progress** for **Early Bird** (incorrectly, since he completed it before 9:00 AM local time).

---

## 9. Streak Logic Analysis (Grace Periods & Consecutiveness)

Checking the routine definition of `handle_session_completion()`:
- **Grace Periods / Streak Freezes**: There is **no logic** for grace periods, streak freezes, weekend skips, or recovery windows.
- **Consecutiveness**: Streaks are strictly evaluated as consecutive calendar days in UTC. If a gap of 1 UTC day is detected, the streak is reset to `1`.

---

## 10. Database Mapping

Here are the exact source mappings for gamification progress calculations:

- **Streak Badges** (`getting-started`, `on-a-roll`, etc.):
  - Table: `public.user_streaks`
  - Columns: `current_streak` (active consecutive days), `longest_streak` (all-time best).
- **Schedule Badges** (`early-bird`, `lunchtime-lifter`):
  - Table: `public.scheduled_sessions`
  - Condition: Count of distinct days in `scheduled_sessions` where `status = 'completed'` and the time component of `completed_at` adjusted to the user's timezone falls within target hours.
- **Exercise Category / Recovery Badges** (`neck-ninja`, `back-to-life`):
  - Tables: `public.scheduled_sessions` $\to$ joins with exercise details.
  - Columns: Count of unique categories/exercises completed.
- **Hydration Badges** (`hydration-hero`):
  - Table: `public.progress_logs` where `metric = 'hydration'`.

---

## 11. Root Cause Analysis

Two distinct issues explain why the remaining badges display `0%` progress:

### Cause 1: Missing Streak Backfill (Database Gap)
When solving the previous "First Step" unlock failure, the trigger `trg_scheduled_sessions_complete` was successfully deployed (Step 1) and `total_sessions` was backfilled to `6` (Step 2). However, **no streak backfill query was run**.
Because the user's historical completions occurred before the trigger was created, the trigger never calculated the streaks for those runs. Consequently, `user_streaks.longest_streak` remains `0` in the database, yielding `0%` progress in the API.

### Cause 2: Missing Custom Progress Evaluation in API (Backend Gap)
The API route `GET /api/badges/user` lacks evaluation statements for badges where `condition_type = 'custom'`. As a result, progress for `early-bird` and `lunchtime-lifter` is never calculated, defaulting to `0%` progress in the response payload.

---

## 13. Recommended Fix Plan

To address these bugs, the following corrections are recommended:

### Part A: Database Streak Synchronization (Retroactive Backfill)
Run the following SQL statement once to calculate and update historical streak columns (`current_streak`, `longest_streak`, `highest_streak`, `last_active_date`) based on the user's completed sessions:

```sql
WITH streak_calc AS (
  SELECT 
    user_id,
    MAX(completed_at::date) as last_active,
    CASE 
      -- If completed sessions exist yesterday and today, streak is 2
      WHEN EXISTS (SELECT 1 FROM public.scheduled_sessions WHERE user_id = s.user_id AND completed_at::date = CURRENT_DATE)
       AND EXISTS (SELECT 1 FROM public.scheduled_sessions WHERE user_id = s.user_id AND completed_at::date = CURRENT_DATE - 1)
      THEN 2
      -- If completed sessions only exist today, streak is 1
      WHEN EXISTS (SELECT 1 FROM public.scheduled_sessions WHERE user_id = s.user_id AND completed_at::date = CURRENT_DATE)
      THEN 1
      ELSE 0
    END as computed_streak
  FROM public.scheduled_sessions s
  WHERE status = 'completed'
  GROUP BY user_id
)
UPDATE public.user_streaks us
SET 
  current_streak = sc.computed_streak,
  longest_streak = GREATEST(us.longest_streak, sc.computed_streak),
  highest_streak = GREATEST(us.longest_streak, sc.computed_streak),
  last_active_date = sc.last_active
FROM streak_calc sc
WHERE us.user_id = sc.user_id;
```

### Part B: Support Dynamic Custom Badge Progress in Backend API
Modify the badge progress loop in [userBadges.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/badges/userBadges.ts) to calculate progress for time-of-day badges using the user's local timezone:

1. Retrieve user's configured timezone from `profiles` (mapping standard names).
2. Query the number of unique days where breaks were completed before 9:00 AM (local time) and between 11:30 AM – 1:30 PM (local time).
3. Append these computed counts into the `in_progress` array response.

### Part C: Standardize Timezones on Frontend
Update the dropdown options in `Settings.tsx` to save standard IANA timezone strings (e.g., `America/New_York`, `America/Chicago`, `America/Denver`, `America/Los_Angeles`) so standard conversion calculations can be performed reliably at the database and API level.
