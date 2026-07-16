# 03 — Dashboard Flow

## Purpose

The Dashboard (`/dashboard`) is the main home screen. It shows:
- The next scheduled break
- Today's stats (breaks, streak, pain score, time moved)
- Weekly completion chart
- Health score ring
- Pain reduction chart
- Streak calendar
- Today's schedule
- Recent activity
- Pain tracker

---

## How Data Loads

The dashboard makes **2 API calls** on page load (via the `useDashboard` hook):

```
GET /api/dashboard              → Main data (all 9 sections, one call)
GET /api/dashboard/streak/calendar  → Streak calendar data
```

Both are cached with TanStack Query:
- Dashboard data: stale after **30 seconds**
- Calendar data: stale after **60 seconds**

---

## Plan Gating (Blur / Upgrade Banners)

| Widget | Free Plan | Basic+ Plan |
|---|---|---|
| Weekly Chart | Blurred + Upgrade banner | ✅ Visible |
| Pain Chart | Blurred + Upgrade banner | ✅ Visible |
| Health Score Ring | Blurred + Upgrade banner | ✅ Visible |
| Pain Tracker | Blurred + Upgrade banner | ✅ Visible |
| Next Break, KPIs, Schedule, Activity | ✅ Always visible | ✅ Visible |

> In development mode (`VITE_ENV=development`), all premium widgets are automatically unblurred.

---

## Widget-by-Widget Reference

---

### 1. Next Break Card (`NextBreakCard`)

**What it shows:** The earliest session today with `status = 'scheduled'`.

**Source:** `data.next_session` from `GET /api/dashboard`

**Logic:**
```
SELECT * FROM scheduled_sessions
WHERE user_id = :userId
  AND scheduled_at >= TODAY 00:00:00
  AND scheduled_at <= TODAY 23:59:59
  AND status = 'scheduled'
ORDER BY scheduled_at ASC
LIMIT 1
```

**Why it's null:** No rows in `scheduled_sessions` for today with `status = 'scheduled'`

**Buttons:**
| Button | Action | API Called | Table Updated |
|---|---|---|---|
| **Start Break** | Starts the session | `PATCH /api/dashboard/sessions/{id}/start` | `scheduled_sessions.status` → `in_progress` |
| **Complete** | Completes the session | `PATCH /api/dashboard/sessions/{id}/complete` | `scheduled_sessions.status` → `completed`, `completed_at` set |

**If I complete the session, where do I see it?**
- Next Break Card → disappears (or shows the next scheduled session)
- Breaks Today → +1
- Time Moved → increases
- Recent Activity → new entry added
- Streak calendar → today's tile turns green

---

### 2. KPI Cards (`KpiCards`)

**Source:** `data.stats` from `GET /api/dashboard`

| KPI Card | Field | Calculation |
|---|---|---|
| Breaks Today | `stats.breaks_today` | Count of sessions with `status='completed'` for today |
| Streak | `stats.streak_days` | `user_streaks.current_streak` |
| Pain Score | `stats.pain_score` | Currently hardcoded `0` (requires pain log implementation) |
| Time Moved | `stats.time_moved_minutes` | Sum of `duration_min` for completed sessions today |

**Sub-text shown below each KPI:**
- Breaks Today: "X more than yesterday" (currently hardcoded delta of 0)
- Streak: "Keep it up!" / "Personal best!" (based on `streak_is_best` flag)
- Pain Score: "From 0.0 last month"
- Time Moved: "On track for 60min goal"

---

### 3. Weekly Chart (`WeeklyChart`) — Basic+ Only

**Source:** `data.weekly_progress` from `GET /api/dashboard`

**Current status:** **Hardcoded demo data** (not live queries). Returns 7 data points Mon–Sun with Mon=100%, Tue=80%, remaining days at 0%.

**What it should show:** Percentage of daily break target achieved each day of the week.

**Visible only if:** User is on Basic, Pro, or Team plan.

---

### 4. Health Score Ring (`HealthScoreRing`) — Basic+ Only

**Source:** `data.health_score` from `GET /api/dashboard`

**Current status:** **Hardcoded 85** for Basic+ users; `null` for Free.

**What it shows:**
- A donut ring showing a score out of 100
- Consistency %, Pain Average, Avg Breaks/Day, Streak
- "+5 this week" change indicator

**Visible only if:** User is on Basic, Pro, or Team plan.

---

### 5. Pain Reduction Chart (`PainChart`) — Basic+ Only

**Source:** `data.pain_trend` from `GET /api/dashboard`

**Current status:** **Hardcoded 3 data points** (dates -2d, -1d, today with scores 4, 3, 2). Not live.

**What it should show:** User's self-reported pain score over the trailing period.

---

### 6. Streak Calendar (`StreakCalendar`)

**Source:** `GET /api/dashboard/streak/calendar`

**What it shows:** A monthly calendar where each day the user completed at least one break is highlighted green.

**Data:** Returns `completed_dates` array (ISO date strings) and `current_month`.

**Tables read:** `scheduled_sessions` (grouped by date, filtered to `status='completed'`)

---

### 7. Today's Schedule (`TodaySchedule`)

**Source:** `data.today_schedule` from `GET /api/dashboard`

**What it shows:** All sessions scheduled for today (regardless of status).

**Columns shown per session:**
- Time (formatted HH:MM from `scheduled_at`)
- Exercise title
- Status badge (Scheduled / In Progress / Completed)
- Duration

**Why it's empty:** No rows in `scheduled_sessions` for today.

**Action to populate:** Insert at least one row into `scheduled_sessions` with `scheduled_at` = today.

---

### 8. Recent Activity (`RecentActivity`)

**Source:** `data.recent_activity` from `GET /api/dashboard`

**What it shows:** All sessions completed today.

**Logic:** Filters today's sessions where `status = 'completed'`

**Each entry shows:**
- A green checkmark icon
- Session title
- Duration (e.g., "5 min")
- Completion time

**Why it's empty:** No sessions have been completed today.

---

### 9. Pain Tracker (`PainTracker`) — Basic+ Only

**Source:** `data.pain_tracker` from `GET /api/dashboard`

**Current status:** **Hardcoded** — always returns a single entry for "Neck" with `score_before=5`, `score_now=2`, `reduction=60%`, `trend=improving`.

**What it should show:** User's actual pain condition scores before and after exercise.

---

## Onboarding Checklist Banner

**Source:** `localStorage.getItem('onboarding_complete')`

**Logic:** If `onboarding_complete` is not `'true'` in localStorage, the banner appears at the top of the dashboard above the KPI cards.

**Button:** "Start Setup →" links to `/onboarding`

**Disappears when:** `localStorage.setItem('onboarding_complete', 'true')` is set after onboarding completion.

---

## Complete Dashboard Data Flow Example

```
User opens /dashboard
  → useDashboard hook fires
  → GET /api/dashboard (with Bearer JWT)
  → Backend reads:
      profiles (plan check)
      user_streaks (streak data)
      scheduled_sessions (today's date range)
  → Returns DashboardData object
  → React renders all widgets from data

User clicks "Start Break"
  → PATCH /api/dashboard/sessions/{id}/start
  → scheduled_sessions.status = 'in_progress'
  → UI: Next Break Card shows "In Progress" state

User clicks "Complete"
  → PATCH /api/dashboard/sessions/{id}/complete
  → scheduled_sessions.status = 'completed'
  → scheduled_sessions.completed_at = NOW
  → Supabase Realtime fires → streak may update
  → TanStack Query invalidates ['dashboard']
  → GET /api/dashboard fires again
  → All widgets refresh with new data
```
