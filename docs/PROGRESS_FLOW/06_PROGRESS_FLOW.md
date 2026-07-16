# 06 — Progress Flow

## Purpose

The Progress page (`/progress`) shows the user's health journey over time. It provides:
- KPI summary strip (total breaks, streak, pain score, health score, movement time)
- Weekly bar chart (breaks per day for the last 7 days)
- Pain trend line chart (90 days)
- Health score trend chart (90 days)
- Activity heatmap (16 weeks)
- Recent session log
- Badge milestones
- Goals management

---

## How Data Loads

The `useProgress` hook fires **7 parallel queries** on page load:

| Query | Endpoint | What it returns |
|---|---|---|
| 1. Overview | `GET /api/progress/overview?period=month` | KPI summary strip |
| 2. Weekly bars | `GET /api/progress/sessions?group_by=day&from=7d` | Last 7 days bar chart |
| 3. Pain trend | `GET /api/progress/metrics?metric=pain_score&from=90d` | 90-day pain chart |
| 4. Health trend | `GET /api/progress/metrics?metric=health_score&from=90d` | 90-day health chart |
| 5. Heatmap | `GET /api/progress/sessions?group_by=date&from=16w` | 16-week activity grid |
| 6. Sessions | `GET /api/progress/sessions?status=completed&limit=20` | Recent 20 sessions |
| 7. Badges | `GET /api/badges/user` | Earned + in-progress badges |

---

## Period Selector

The user can switch between time periods:
- `week` — last 7 days
- `month` — last 30 days (default)
- `3m` — last 90 days
- `year` — last 365 days

Changing period re-fetches the overview with `?period={period}`.

---

## Overview KPI Strip

**Endpoint:** `GET /api/progress/overview`

**Source tables:** `user_metrics`, `user_streaks`, `progress_logs`

| KPI | Source | Calculation |
|---|---|---|
| Total Breaks | `progress_logs` | Count rows where `metric = 'break_completed'` this month |
| Current Streak | `user_streaks.current_streak` | Current consecutive-day streak |
| Longest Streak | `user_streaks.highest_streak` | Best streak ever |
| Pain Score (current) | `user_metrics` (metric_name='pain_score') | Latest value |
| Pain Score (30d ago) | `progress_logs` (metric='pain_score') | Latest entry before 30 days ago |
| Health Score | `user_metrics` (metric_name='health_score') | Latest value |
| Movement Time | `progress_logs` | Sum of `value` where `metric = 'duration_min'` this month |

> **⚠️ Current State:** `progress_logs` has 0 rows. `user_metrics` has 0 rows.  
> All numeric values will show as **0** until these tables are populated.

---

## Weekly Bar Chart

**Endpoint:** `GET /api/progress/sessions?group_by=day&from=7d`

**Source table:** `scheduled_sessions`

**What it shows:** Number of completed sessions per day for the last 7 days.

**Each bar:** One day. Height = session count. Target line shown at configured `breaks_per_day`.

---

## Pain Trend Chart

**Endpoint:** `GET /api/progress/metrics?metric=pain_score&from=90d`

**Source table:** `progress_logs` (metric = 'pain_score')

**What it shows:** A line chart of self-reported pain score (0–10) over the last 90 days. Lower is better.

**Why it's empty:** No pain score entries in `progress_logs`.

**How to populate:** Pain scores must be logged via `POST /api/dashboard/pain-score`.

---

## Health Score Trend Chart

**Endpoint:** `GET /api/progress/metrics?metric=health_score&from=90d`

**Source table:** `progress_logs` (metric = 'health_score') or `user_metrics`

**What it shows:** Health score trend over time (0–100).

---

## Activity Heatmap

**Endpoint:** `GET /api/progress/sessions?group_by=date&from=16w`

**Source table:** `scheduled_sessions`

**What it shows:** A GitHub-style contribution grid. Each cell = one day. Color intensity = session count (0=empty, 4=highest).

---

## Recent Sessions Log

**Endpoint:** `GET /api/progress/sessions?status=completed&limit=20`

**Source table:** `scheduled_sessions`

**Shows:** Last 20 completed breaks with exercise name, category, duration, completion time.

---

## Goals Section

### View Goals
**Endpoint:** `GET /api/progress/goals`  
**Table read:** `goals`

### Create Goal
**Button:** "Add Goal"  
**API:** `POST /api/progress/goals`  
**Table written:** `goals`  
**Badge unlocked:** "Goal Setter" (20 pts) on first goal creation

### Goal Fields
| Field | Description |
|---|---|
| `title` | Name of the goal (e.g., "Complete 50 breaks this month") |
| `metric` | What to track (breaks, streak_days, pain_score) |
| `target_value` | Numeric target |
| `current_value` | Current progress |
| `unit` | Unit label (e.g., "sessions", "days") |
| `target_date` | Deadline |
| `status` | active / completed / paused |

### Update Goal Progress
**API:** `PATCH /api/progress/goals/{id}`  
**Table updated:** `goals.current_value`, `goals.status`

---

## Badge Milestones Section

The Progress page shows a subset of user badges sourced from `GET /api/badges/user`.

**What's shown:**
- Earned badges (with date)
- In-progress badges (with % progress bar)

Progress bars for `session_count` badges use `user_streaks.total_sessions`.  
Progress bars for `streak_days` badges use `user_streaks.longest_streak`.

---

## Data Impact Summary

| User Action | Tables Written | Progress Page Update |
|---|---|---|
| Complete a break session | `scheduled_sessions` | Weekly chart, heatmap, recent sessions |
| Log pain score | `progress_logs` | Pain trend chart |
| Create a goal | `goals` | Goals section |
| Update goal | `goals` | Goals section |

---

## Example Scenario: Checking Monthly Progress

```
User opens /progress
  → 7 parallel API calls fire
  → Overview returns streak, total_breaks (0 if progress_logs empty), health_score
  → Weekly bars show last 7 days from scheduled_sessions
  → Pain/Health charts are empty (no progress_logs entries)
  → Recent sessions show last 20 completed breaks
  → Badges show earned count and in-progress progress bars

User wants to improve pain chart:
  → Log a pain score via dashboard pain-score API
  → Pain trend chart will show a data point the next day

User wants to improve weekly chart:
  → Complete scheduled breaks each day
  → Chart shows real session data from scheduled_sessions
```

---

## Tables Used

| Table | Role |
|---|---|
| `scheduled_sessions` | Session history for charts and heatmap |
| `progress_logs` | Pain score, health score, break_completed metric history |
| `user_metrics` | Snapshot values for health_score, pain_score |
| `user_streaks` | Current streak, longest streak, total sessions |
| `goals` | User-set health goals |
| `user_badges` | Earned + in-progress badge data |
| `badges` | Badge catalog for names, points |
