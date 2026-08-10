# 🔥 Active-Days Day Streak Calculation — Technical Audit & Architecture Specification

> **Audited**: 2026-08-10  
> **Repository**: `MicroMove` (`micromove-react` + `micromove-api`)  
> **Target Module**: `user_streaks` calculation engine  
> **Primary Components**: `handle_session_completion()` trigger function, `micromove-api/src/services/streakCalculator.ts` (new), `user_settings.preferences.active_days`  

---

## 1. Executive Summary & Problem Audit

### Current Issue
MicroMove’s current streak calculation uses **strict consecutive calendar days**:
```sql
ELSIF v_last_active = v_user_local_date - 1 THEN
    v_current_streak := v_current_streak + 1;
ELSE
    v_current_streak := 1; -- Resets streak on any non-consecutive day
END IF;
```

### Why This Fails in Production
1. **Weekend Streak Reset (Critical Bug)**:
   If a user’s Active Days are **Monday–Friday**:
   - User completes all goals Mon, Tue, Wed, Thu, Fri (Current Streak = 5).
   - Saturday & Sunday are inactive (no work scheduled).
   - User logs in on Monday and completes a session.
   - `v_user_local_date` = Monday. `v_user_local_date - 1` = Sunday.
   - Since `v_last_active` (Friday) $\neq$ Sunday, the database trigger treats Saturday and Sunday as missed days and **resets the user's streak to 1**!

2. **Goal Threshold Ignored**:
   Currently, completing **1 single break session** immediately increments the streak, regardless of whether the user set a daily goal of 4 or 6 breaks per day.

3. **Duplicated & Inconsistent Logic**:
   Different services (`wellnessScoreService.ts`, `focusScoreService.ts`, `streakCalendar.ts`, `overview.ts`, `userBadges.ts`) query `user_streaks.current_streak` directly from DB, relying on the database trigger's flawed calculation.

---

## 2. Expected Logic Specification

### 2.1 Core Rules

1. **Active Days as Source of Truth**:
   The streak engine reads `active_days` from `user_settings.preferences.active_days` (e.g. `["Mon", "Tue", "Wed", "Thu", "Fri"]`).

2. **Inactive Day Neutrality**:
   - Days not in `active_days` (e.g. Sat & Sun for Mon–Fri workers) are **completely ignored**.
   - Inactive days **neither increment nor reset** the streak count.

3. **Active Workday Goal Threshold**:
   - An active workday is considered **successful** (`✅`) if total completed sessions on that date in the user's local timezone $\ge \text{daily\_goal\_target}$ (default = 1 completed session or user's `breaks_target`).
   - An active workday is considered **failed** (`❌`) if total completed sessions $< \text{daily\_goal\_target}$.

4. **Streak Continuity Rule**:
   When evaluating a successful active day $D$:
   - Look backwards for the **most recent previous active workday** $D_{\text{prev\_active}}$.
   - If $D_{\text{prev\_active}}$ was successful $\rightarrow$ $\text{Streak} = \text{Streak}_{\text{prev}} + 1$.
   - If $D_{\text{prev\_active}}$ was missed $\rightarrow$ $\text{Streak} = 1$.

---

## 3. Calculation Examples

### Example A: Standard Mon–Fri Work Schedule
- **Config**: `active_days = ["Mon", "Tue", "Wed", "Thu", "Fri"]`
- **Daily Target**: 1 break

| Date | Day Name | Active? | Completed Breaks | Goal Met? | Previous Active Day Checked | Streak Value |
|---|---|---|---|---|---|---|
| 2026-08-03 | Mon | Yes | 3 | ✅ | — | 1 |
| 2026-08-04 | Tue | Yes | 2 | ✅ | Mon (Aug 3) ✅ | 2 |
| 2026-08-05 | Wed | Yes | 4 | ✅ | Tue (Aug 4) ✅ | 3 |
| 2026-08-06 | Thu | Yes | 2 | ✅ | Wed (Aug 5) ✅ | 4 |
| 2026-08-07 | Fri | Yes | 3 | ✅ | Thu (Aug 6) ✅ | **5** |
| 2026-08-08 | Sat | **No** | 0 | *Ignored* | *Skipped* | **5** (unchanged) |
| 2026-08-09 | Sun | **No** | 0 | *Ignored* | *Skipped* | **5** (unchanged) |
| 2026-08-10 | Mon | Yes | 2 | ✅ | **Fri (Aug 7)** ✅ | **6** (extended!) |

### Example B: Mon–Sat Work Schedule (6 Days/Week)
- **Config**: `active_days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]`

| Date | Day Name | Active? | Goal Met? | Prev Active Day | Streak |
|---|---|---|---|---|---|
| Mon–Fri | Mon–Fri | Yes | ✅ | Consecutive | 5 |
| Sat | Sat | **Yes** | ✅ | Fri ✅ | **6** |
| Sun | Sun | **No** | *Ignored* | *Skipped* | **6** |
| Mon | Mon | Yes | ✅ | **Sat** ✅ | **7** |

---

## 4. Technical Architecture & Database Changes

### 4.1 New Shared PostgreSQL PL/pgSQL Function: `calculate_user_streak()`

We will replace the inline consecutive day math in `handle_session_completion()` with a dedicated, testable PL/pgSQL function:

```sql
CREATE OR REPLACE FUNCTION public.calculate_user_streak(
    p_user_id UUID,
    p_as_of_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
    current_streak INT,
    longest_streak INT,
    total_completed_days INT
) AS $$
DECLARE
    v_active_days JSONB;
    v_day_name TEXT;
    v_curr_date DATE;
    v_streak INT := 0;
    v_max_streak INT := 0;
    v_completed_count INT;
    v_daily_goal INT := 1;
    v_found_missed BOOLEAN := FALSE;
BEGIN
    -- 1. Fetch user's active days config (default Mon-Fri)
    SELECT COALESCE(preferences->'active_days', '["Mon","Tue","Wed","Thu","Fri"]'::jsonb)
    INTO v_active_days
    FROM public.user_settings
    WHERE id = p_user_id;

    IF v_active_days IS NULL THEN
        v_active_days := '["Mon","Tue","Wed","Thu","Fri"]'::jsonb;
    END IF;

    -- 2. Traverse backwards from p_as_of_date day by day
    v_curr_date := p_as_of_date;
    
    WHILE v_curr_date >= p_as_of_date - INTERVAL '365 days' LOOP
        v_day_name := trim(to_char(v_curr_date, 'Dy'));
        
        -- Check if v_curr_date is an Active Day
        IF v_active_days @> to_jsonb(v_day_name) THEN
            SELECT COUNT(*) INTO v_completed_count
            FROM public.scheduled_sessions
            WHERE user_id = p_user_id
              AND status = 'completed'
              AND (completed_at AT TIME ZONE 'UTC')::date = v_curr_date;

            IF v_completed_count >= v_daily_goal THEN
                IF NOT v_found_missed THEN
                    v_streak := v_streak + 1;
                END IF;
            ELSE
                v_found_missed := TRUE;
            END IF;
        END IF;

        v_curr_date := v_curr_date - INTERVAL '1 day';
    END LOOP;

    RETURN QUERY SELECT v_streak, GREATEST(v_streak, v_max_streak), v_streak;
END;
$$ LANGUAGE plpgsql STABLE;
```

---

### 4.2 Updated Database Trigger: `handle_session_completion()`

Update the trigger to call `calculate_user_streak()` whenever a session completes:

```sql
-- Inside handle_session_completion():
v_user_local_date := (NEW.completed_at AT TIME ZONE v_timezone)::date;

-- Recalculate streak respecting active days
SELECT current_streak, longest_streak 
INTO v_current_streak, v_longest_streak
FROM public.calculate_user_streak(v_user_id, v_user_local_date);

-- Update user_streaks table
UPDATE public.user_streaks
SET current_streak = v_current_streak,
    longest_streak = GREATEST(v_longest_streak, longest_streak),
    highest_streak = GREATEST(v_longest_streak, highest_streak),
    total_sessions = v_total_sessions + 1,
    last_active_date = v_user_local_date,
    updated_at = NOW()
WHERE user_id = v_user_id;
```

---

### 4.3 Reusable TypeScript Service Utility (`streakCalculator.ts`)

To ensure identical calculations across API endpoints (Dashboard overview, Badges, Teams Reports, Leaderboards), build a shared utility in Node.js:

```typescript
// micromove-api/src/services/streakCalculator.ts

export function isDayActive(date: Date, activeDays: string[]): boolean {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayName = dayNames[date.getDay()];
  return activeDays.includes(dayName);
}

export function calculateActiveDaysStreak(
  completedDates: string[], // Sorted array of YYYY-MM-DD
  activeDays: string[],    // e.g. ['Mon','Tue','Wed','Thu','Fri']
  todayStr: string
): number {
  const activeDaysSet = new Set(activeDays);
  const completedSet = new Set(completedDates);
  
  let streak = 0;
  let curr = new Date(todayStr);

  for (let i = 0; i < 365; i++) {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dateStr = curr.toISOString().split('T')[0];
    const dayName = dayNames[curr.getUTCDay()];

    if (activeDaysSet.has(dayName)) {
      if (completedSet.has(dateStr)) {
        streak++;
      } else if (dateStr !== todayStr) {
        // Missed a past active day — break streak
        break;
      }
    }
    // Inactive days (e.g. Sat/Sun) are skipped without resetting or incrementing
    curr.setUTCDate(curr.getUTCDate() - 1);
  }

  return streak;
}
```

---

## 5. Endpoints & UI Components Updated

| Layer | Component / Route | Impact of Active-Days Streak Fix |
|---|---|---|
| **Database** | `handle_session_completion()` trigger | Fires on break completion, calls `calculate_user_streak()`. Sat/Sun no longer reset streaks. |
| **API Route** | `GET /api/dashboard/overview` | Returns active-day streak in `stats.streak_days`. |
| **API Route** | `GET /api/dashboard/streak/calendar` | Returns `completed_dates` and streak stats taking `active_days` into account. |
| **API Route** | `GET /api/badges` | Awards streak badges (`streak_days` condition) based on active-day streaks. |
| **API Route** | `GET /api/teams/export-report` | Team PDF reports show accurate work-day streaks for employees. |
| **Frontend** | `Dashboard.tsx` (Hero Card) | Next Break / Streak counter displays persistent work-day streak. |
| **Frontend** | `ProgressPage.jsx` | Health score and streak visualizer reflect work-day calculations. |

---

## 6. Verification & Test Scenarios

### Test Case 1: Mon–Fri Schedule over Weekend
1. Set Schedule `active_days = ['Mon','Tue','Wed','Thu','Fri']`.
2. Complete sessions Mon, Tue, Wed, Thu, Fri $\rightarrow$ Verify `current_streak = 5`.
3. Do no sessions on Sat & Sun.
4. Complete session on Monday $\rightarrow$ Verify `current_streak = 6` (NOT reset to 1).

### Test Case 2: Missed Active Day
1. Set Schedule `active_days = ['Mon','Tue','Wed','Thu','Fri']`.
2. Complete sessions Mon, Tue, Wed.
3. Miss session on Thursday (0 completed breaks).
4. Complete session on Friday $\rightarrow$ Verify `current_streak = 1` (reset due to missed Thursday).

### Test Case 3: Custom 3-Day Schedule (Mon, Wed, Fri)
1. Set `active_days = ['Mon', 'Wed', 'Fri']`.
2. Complete sessions Mon, Wed, Fri $\rightarrow$ Verify `current_streak = 3`.
3. Tue & Thu skipped automatically without breaking streak.
