# Investigation Report: "First Step" Badge Unlock Failure

- **Target User ID**: `99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4` (Sumit Sisodia)
- **Target Badge**: "First Step" (`first-step` slug)
- **Reference Document**: [BADGES_UNLOCK_WORKFLOW.md](file:///Users/sumit/Documents/Posture/Test/BADGES_UNLOCK_WORKFLOW.md)
- **Status**: Completed (Investigation & Documentation Only)

---

## 1. User Activity

The user completed **5 exercise breaks** on the current day (`2026-06-20`). The activity log demonstrates that they successfully ran the exercise timers and triggered completion flows.

- **Total Exercises Attempted**: 5
- **Exercises Logged**:
  1. 20-20-20 Rule
  2. Near-Far Focus Drill
  3. Physiological Sigh
  4. Seated Ankle Pumps
  5. Micro Break — 90 Seconds

---

## 2. Session Records

Below are the exact database records retrieved from the `scheduled_sessions` table for the user `99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4`:

| Session ID | Exercise Name (Title) | Scheduled At | Completed At | Status | Duration (Min) |
|---|---|---|---|---|---|
| `96fd1e06-daa6-4f8d-86eb-1b68b846f777` | 20-20-20 Rule | `2026-06-20 11:44:52` | `2026-06-20 11:45:14` | `completed` | 1 |
| `3f9b707e-6a4d-4c48-8084-97c3fb28a84d` | Near-Far Focus Drill | `2026-06-20 11:47:31` | `2026-06-20 11:48:42` | `completed` | 1 |
| `769b0d89-9236-4062-b947-e5d2ef49676a` | Physiological Sigh | `2026-06-20 11:48:48` | `2026-06-20 11:49:42` | `completed` | 1 |
| `c77993f9-416a-446d-85fa-04dfd4216762` | Seated Ankle Pumps | `2026-06-20 11:50:01` | `2026-06-20 11:50:52` | `completed` | 1 |
| `f592609f-4c4a-4de7-a083-4c44ae9a3d91` | Micro Break — 90 Seconds | `2026-06-20 11:51:07` | `2026-06-20 11:52:39` | `completed` | 2 |
| `e01e04ad-3974-4c17-865a-41f25d7e1bc5` | Standing Lumbar Extension | `2026-06-19 21:16:30` | `2026-06-19 21:17:17` | `completed` | 1 |

> **Verification Questions**:
> 1. *Were all 5 exercises actually completed?* **Yes**, they are all successfully marked `completed`.
> 2. *Were completion records saved?* **Yes**, `completed_at` timestamps are logged.
> 3. *Which table contains them?* The master session records are in **`scheduled_sessions`**, and the corresponding event metrics are appended in **`progress_logs`**.

---

## 3. Session Count

The `user_streaks` table functions as the accumulator for daily streaks and completed session counts.

- **Current Streak**: `0`
- **Longest Streak**: `0`
- **Highest Streak**: `0`
- **Total Sessions**: `0`
- **Total Points (XP)**: `0`
- **Last Active Date**: `null`

> **Verification Questions**:
> 1. *What is the current session_count?* **`0`**.
> 2. *Is it 0?* **Yes**.
> 3. *Is it greater than 0?* **No**. Even though the user completed 6 total breaks, `total_sessions` remains stuck at `0`.

---

## 4. Badge Tables

The relevant badge tables and catalog parameters are verified as follows:

- **Badge Master Table**: `badges`
- **User Association Table**: `user_badges`
- **"First Step" Badge Catalog Parameters**:
  - `id`: `1804f329-873b-48ab-bfb9-eeea8a4746f3`
  - `slug`: `first-step`
  - `condition_type`: `session_count`
  - `condition_value`: `1`

- **Has `user_badges` record for this user and badge?** **NO**.
  - `SELECT * FROM user_badges WHERE user_id = '99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4';` returns `0 rows`.
  - **Reason**: The streak engine triggers responsible for inserting rows into `user_badges` are missing from the Postgres database.

---

## 5. Badge Progress

- **Dynamic Progress Calculation**: In `/api/badges/user`, the API tries to calculate progress for locked badges dynamically:
  ```ts
  if (badge.condition_type === 'session_count' && badge.condition_value) {
    progress_pct = Math.min(100, Math.round((total_sessions / badge.condition_value) * 100));
  }
  ```
- **Current Progress State**: Because `user_streaks.total_sessions` is `0`, the API computes `progress_pct = 0%` for the "First Step" badge. Consequently:
  - The badge is not returned in the `in_progress` array.
  - The badge card on the `/badges` page renders as **LOCKED** (with a progress indicator showing `0 / 1 completed`).

---

## 6. API Calls

The frontend communicates session events via the following REST lifecycle:

1. **`PATCH /api/dashboard/sessions/{id}/start`**: Called when the user clicks "Start" inside the exercise modal.
   - **Successful**: Returns `200 OK` and updates the session's status to `in_progress` in the database.
2. **`PATCH /api/dashboard/sessions/{id}/complete`**: Called when the exercise timer runs down to zero and completes.
   - **Successful**: Returns `200 OK`, updates the session's status to `completed` in the database, and creates append-only metrics in `progress_logs`.
   
Both API endpoints function correctly at the network level and successfully perform their direct database updates, confirming that frontend requests are successfully reaching the backend.

---

## 7. Frontend Flow

The frontend UI flow functions exactly as designed:
1. User clicks **Neck & Shoulders** or other filter chips.
2. User clicks an exercise card → starts break.
3. Timer completes → frontend dispatches `completeSession` mutation via [useDashboardRealtime.ts](file:///Users/sumit/Documents/Posture/Test/src/hooks/useDashboardRealtime.ts).
4. The database changes are saved.
5. The frontend subscribes to the user's `user_badges` channel:
   ```ts
   supabase
     .channel(`badges-${user_id}`)
     .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'user_badges', filter: `user_id=eq.${user_id}` }, ...)
   ```
6. **Where it breaks**: Because no row is ever inserted into `user_badges` by the backend or database triggers, the Realtime listener never fires, meaning the Confetti Celebration modal never triggers, and the Badges page continues to show the badge as locked.

---

## 8. Backend Flow

The backend handles session completions through [sessionComplete.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/dashboard/sessionComplete.ts):
1. Authenticates token and validates transition from `in_progress` → `completed`.
2. Updates `status = 'completed'` and `completed_at` in the `scheduled_sessions` table.
3. Inserts 2 metrics into `progress_logs`:
   - `metric: 'custom'`, `value: 1`
   - `metric: 'duration_sec'`, `value: duration_sec`
4. **Where it breaks**: The API endpoint explicitly assumes that the database trigger updates streaks and evaluates badges (`streak_update_via: 'realtime' // streak engine fires via DB trigger`). However, it performs no manual updates to `user_streaks` or `user_badges` in Node.js.

---

## 9. Supabase Data

The following JSON objects represent the actual states of the database tables for target user `99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4` in Supabase:

### `profiles`
```json
{
  "id": "99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4",
  "display_name": "Sumit Sisodia",
  "role": "user",
  "plan": "pro",
  "is_active": true
}
```

### `user_streaks`
```json
{
  "id": "dc8c0cba-1f33-4b98-b6a4-b2dc5db0cb7f",
  "user_id": "99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4",
  "current_streak": 0,
  "longest_streak": 0,
  "highest_streak": 0,
  "last_active_date": null,
  "total_sessions": 0,
  "total_points": 0
}
```

### `user_badges`
```json
[] // (Empty array - no records found)
```

### `scheduled_sessions` (Completed Today)
```json
[
  {
    "id": "f592609f-4c4a-4de7-a083-4c44ae9a3d91",
    "user_id": "99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4",
    "title": "Micro Break — 90 Seconds",
    "status": "completed",
    "completed_at": "2026-06-20T11:52:39.764Z"
  },
  {
    "id": "c77993f9-416a-446d-85fa-04dfd4216762",
    "user_id": "99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4",
    "title": "Seated Ankle Pumps",
    "status": "completed",
    "completed_at": "2026-06-20T11:50:52.939Z"
  },
  {
    "id": "769b0d89-9236-4062-b947-e5d2ef49676a",
    "user_id": "99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4",
    "title": "Physiological Sigh",
    "status": "completed",
    "completed_at": "2026-06-20T11:49:42.948Z"
  },
  {
    "id": "3f9b707e-6a4d-4c48-8084-97c3fb28a84d",
    "user_id": "99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4",
    "title": "Near-Far Focus Drill",
    "status": "completed",
    "completed_at": "2026-06-20T11:48:42.170Z"
  },
  {
    "id": "96fd1e06-daa6-4f8d-86eb-1b68b846f777",
    "user_id": "99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4",
    "title": "20-20-20 Rule",
    "status": "completed",
    "completed_at": "2026-06-20T11:45:14.884Z"
  }
]
```

### `progress_logs` (Today's Logs)
```json
[
  { "metric": "duration_sec", "value": "120", "notes": "Completed break: Micro Break — 90 Seconds" },
  { "metric": "custom", "value": "1", "notes": "Completed break: Micro Break — 90 Seconds" },
  { "metric": "custom", "value": "1", "notes": "Completed break: Seated Ankle Pumps" },
  { "metric": "duration_sec", "value": "60", "notes": "Completed break: Seated Ankle Pumps" },
  { "metric": "duration_sec", "value": "60", "notes": "Completed break: Physiological Sigh" },
  { "metric": "custom", "value": "1", "notes": "Completed break: Physiological Sigh" },
  { "metric": "duration_sec", "value": "60", "notes": "Completed break: Near-Far Focus Drill" },
  { "metric": "custom", "value": "1", "notes": "Completed break: Near-Far Focus Drill" },
  { "metric": "custom", "value": "1", "notes": "Completed break: 20-20-20 Rule" },
  { "metric": "duration_sec", "value": "60", "notes": "Completed break: 20-20-20 Rule" }
]
```

---

## 10. Expected Workflow

```
[ Session Completed ]
        │
        ▼
[ API updates scheduled_sessions.status = 'completed' ]
        │
        ▼
[ DB Trigger fires after update on scheduled_sessions ]
        │
        ├──> Increments user_streaks.total_sessions to 1
        ├──> Computes user_streaks.current_streak / longest_streak
        │
        ▼
[ Trigger checks condition_type = 'session_count' & condition_value = 1 ]
        │
        ▼
[ Trigger inserts row into user_badges for 'first-step' badge ]
        │
        ▼
[ WebSocket channel notifies client → Confetti Modal Celebration fires ]
```

---

## 11. Actual Workflow

```
[ Session Completed ]
        │
        ▼
[ API updates scheduled_sessions.status = 'completed' ]
        │
        ▼
[ API inserts progress logs ]
        │
        ▼
[ NO POSTGRES TRIGGER FIRES (Missing from Database) ]
        │
        ▼
[ user_streaks remains at 0 sessions, 0 streak ]
        │
        ▼
[ No badges are evaluated or awarded; user_badges remains empty ]
        │
        ▼
[ Realtime channel remains silent; UI displays 'First Step' as Locked ]
```

---

## 12. Root Cause

The primary root cause is **Missing Database Triggers/Workers**. 

While the backend code in `sessionComplete.ts` completes the session record and explicitly logs progress metrics, it performs no manual updates to `user_streaks` or `user_badges`. Instead, the system design assumes that the "streak engine" is handled entirely at the database level by a PostgreSQL trigger.

A complete audit of user-defined triggers in the database catalog shows that **no trigger is bound to `scheduled_sessions` or `progress_logs` updates to process streaks and award badges**. As a result, the completed sessions sit in `scheduled_sessions`, but the user streaks and badge progress remain completely untouched.

---

## 13. Recommended Fix Plan

To fix this issue without changing any Node.js logic or frontend code, a PostgreSQL trigger and accompanying trigger function must be created and deployed to the Supabase instance, along with a backfill script to award badges to users who have already completed sessions.

### Step 1: Deploy the Streak & Badge Awarding Trigger Function
Deploy the following SQL migration script to the database:

```sql
-- ── 1. STREAK ENGINE & BADGE EVALUATION TRIGGER FUNCTION ───────────────────
CREATE OR REPLACE FUNCTION public.handle_session_completion()
RETURNS TRIGGER SECURITY DEFINER AS $$
DECLARE
    v_user_id UUID;
    v_last_active DATE;
    v_current_streak INTEGER;
    v_longest_streak INTEGER;
    v_total_sessions INTEGER;
    v_badge RECORD;
    v_already_earned BOOLEAN;
BEGIN
    -- Only fire when status transitions to 'completed'
    IF (NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed')) THEN
        v_user_id := NEW.user_id;
        
        -- Fetch existing streak profile for this user
        SELECT last_active_date, current_streak, longest_streak, total_sessions
        INTO v_last_active, v_current_streak, v_longest_streak, v_total_sessions
        FROM public.user_streaks
        WHERE user_id = v_user_id;
        
        -- Create record if not found (fallback)
        IF NOT FOUND THEN
            INSERT INTO public.user_streaks (user_id, current_streak, longest_streak, total_sessions)
            VALUES (v_user_id, 0, 0, 0)
            RETURNING last_active_date, current_streak, longest_streak, total_sessions
            INTO v_last_active, v_current_streak, v_longest_streak, v_total_sessions;
        END IF;

        -- 1. Increment completed session count
        v_total_sessions := v_total_sessions + 1;
        
        -- 2. Calculate daily streak
        IF v_last_active IS NULL THEN
            v_current_streak := 1;
        ELSIF v_last_active = CURRENT_DATE THEN
            -- User already logged a session today; streak doesn't change
            NULL;
        ELSIF v_last_active = CURRENT_DATE - INTERVAL '1 day' THEN
            -- Completed yesterday; extend streak
            v_current_streak := v_current_streak + 1;
        ELSE
            -- Inactivity gap; reset streak to 1
            v_current_streak := 1;
        END IF;
        
        -- Update longest streaks
        IF v_current_streak > v_longest_streak THEN
            v_longest_streak := v_current_streak;
        END IF;
        
        -- Update the user's streak accumulator row
        UPDATE public.user_streaks
        SET current_streak = v_current_streak,
            longest_streak = v_longest_streak,
            highest_streak = v_longest_streak, -- Sync highest streak alias
            total_sessions = v_total_sessions,
            last_active_date = CURRENT_DATE,
            updated_at = NOW()
        WHERE user_id = v_user_id;
        
        -- 3. Evaluate Badges Catalog
        FOR v_badge IN 
            SELECT id, slug, condition_type, condition_value, points 
            FROM public.badges 
        LOOP
            -- Check if user already earned this specific badge
            SELECT EXISTS (
                SELECT 1 FROM public.user_badges 
                WHERE user_id = v_user_id AND badge_id = v_badge.id
            ) INTO v_already_earned;
            
            IF NOT v_already_earned THEN
                -- Match against session count milestones
                IF v_badge.condition_type = 'session_count' AND v_total_sessions >= v_badge.condition_value THEN
                    INSERT INTO public.user_badges (user_id, badge_id, trigger_ref, notified)
                    VALUES (v_user_id, v_badge.id, NEW.id, FALSE)
                    ON CONFLICT DO NOTHING;
                    
                    -- Award XP points
                    UPDATE public.user_streaks
                    SET total_points = total_points + v_badge.points
                    WHERE user_id = v_user_id;
                    
                -- Match against streak day milestones
                ELSIF v_badge.condition_type = 'streak_days' AND v_longest_streak >= v_badge.condition_value THEN
                    INSERT INTO public.user_badges (user_id, badge_id, trigger_ref, notified)
                    VALUES (v_user_id, v_badge.id, NEW.id, FALSE)
                    ON CONFLICT DO NOTHING;
                    
                    -- Award XP points
                    UPDATE public.user_streaks
                    SET total_points = total_points + v_badge.points
                    WHERE user_id = v_user_id;
                END IF;
            END IF;
        END LOOP;
        
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ── 2. MOUNT THE TRIGGER TO SCHEDULED_SESSIONS ──────────────────────────────
CREATE TRIGGER trg_scheduled_sessions_complete
    AFTER UPDATE ON public.scheduled_sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_session_completion();
```

### Step 2: Retroactive Data Backfill (Retro-award past sessions)
Since the user has already completed 5 exercise sessions today but has a session count of 0, the following backfill script should be run once to catch up and unlock the "First Step" badge immediately:

```sql
-- Backfill user_streaks totals from historical scheduled_sessions completions
UPDATE public.user_streaks us
SET total_sessions = sub.cnt
FROM (
  SELECT user_id, COUNT(*) as cnt
  FROM public.scheduled_sessions
  WHERE status = 'completed'
  GROUP BY user_id
) sub
WHERE us.user_id = sub.user_id;

-- Award the "First Step" badge retroactively to all users with >= 1 completed session
INSERT INTO public.user_badges (user_id, badge_id, trigger_ref, notified)
SELECT 
  ss.user_id, 
  b.id AS badge_id, 
  (SELECT id FROM public.scheduled_sessions WHERE user_id = ss.user_id AND status = 'completed' LIMIT 1) AS trigger_ref,
  FALSE AS notified
FROM (
  SELECT user_id
  FROM public.scheduled_sessions
  WHERE status = 'completed'
  GROUP BY user_id
) ss
CROSS JOIN (
  SELECT id FROM public.badges WHERE slug = 'first-step'
) b
ON CONFLICT (user_id, badge_id) DO NOTHING;

-- Add points for the unlocked first-step badge to the user's streaks
UPDATE public.user_streaks us
SET total_points = total_points + 10
WHERE EXISTS (
  SELECT 1 FROM public.user_badges ub
  JOIN public.badges b ON ub.badge_id = b.id
  WHERE ub.user_id = us.user_id AND b.slug = 'first-step'
);
```
