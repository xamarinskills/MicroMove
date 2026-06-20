# 13 — Complete Test Scenarios

## Overview

This document provides step-by-step test scenarios covering every feature in MicroMove. Scenarios are ordered from basic to advanced. Each scenario includes the exact actions, API calls, database changes, and expected UI results.

---

## SCENARIO 1: New User Signup and Onboarding

### Goal: Verify account creation and auto-initialization

**Steps:**
```
1. Open https://dev-micromove.vercel.app
2. Click "Sign Up"
3. Enter email: test@example.com
4. Enter password: Test1234!
5. Enter display name: Test User
6. Click "Create Account"
```

**API called:** `POST /api/auth/signup`

**Expected database changes:**
- [ ] `profiles` — new row with `plan='free'`
- [ ] `user_settings` — new row (auto-created by trigger)
- [ ] `user_onboarding` — new row with `status='pending'`
- [ ] `user_streaks` — new row with all counters at 0

**Expected UI:**
- [ ] Redirected to dashboard
- [ ] "Complete Your Setup" banner visible
- [ ] All KPI stats show 0
- [ ] next_session = null, today_schedule = []

---

## SCENARIO 2: Complete Onboarding

### Goal: Verify onboarding saves correctly

**Steps:**
```
1. Click "Start Setup →" on dashboard banner
2. Select fitness level: Beginner
3. Select goals: Reduce Pain, Improve Posture
4. Select work setup: Desk
5. Set hours at desk: 8
6. Set target breaks/day: 5
7. Click "Complete Setup"
```

**API called:** `PATCH /api/progress/onboarding`

**Expected database changes:**
- [ ] `user_onboarding.status` = 'completed'
- [ ] `user_onboarding.fitness_level` = 'beginner'
- [ ] `user_onboarding.primary_goals` = ['reduce_pain', 'improve_posture']
- [ ] `user_onboarding.hours_at_desk` = 8
- [ ] `user_onboarding.breaks_per_day` = 5
- [ ] `user_onboarding.completed_at` = timestamp

**Expected UI:**
- [ ] Onboarding banner disappears from dashboard
- [ ] Dashboard loads without the setup card

---

## SCENARIO 3: Track a Pain Condition

### Goal: Verify condition tracking and badge award

**Steps:**
```
1. Navigate to Pain Conditions (/pain-conditions)
2. Find "Tech Neck" condition
3. Click the condition card
4. Select severity: Moderate
5. Click "Track This Condition"
```

**API called:** `POST /api/conditions/user`

**Expected database changes:**
- [ ] `user_conditions` — new row with condition_id for Tech Neck, severity='moderate', is_active=true
- [ ] `user_badges` — "Condition Tracker" badge inserted

**Expected UI:**
- [ ] "Tech Neck" card shows "Tracked" / active state
- [ ] Badge celebration modal appears (if Badges page is visited)
- [ ] Exercise library now shows safe exercises for Tech Neck

**Verification SQL:**
```sql
SELECT * FROM user_conditions WHERE user_id = 'YOUR_USER_ID';
SELECT * FROM user_badges WHERE user_id = 'YOUR_USER_ID';
```

---

## SCENARIO 4: Configure Schedule

### Goal: Verify schedule settings save

**Steps:**
```
1. Navigate to Schedule (/schedule)
2. Set work start: 9:00 AM
3. Set work end: 6:00 PM
4. Set break interval: 45 minutes
5. Set break duration: 10 minutes
6. Toggle all notifications ON
7. Click Save
```

**API called:** `PATCH /api/schedule/settings`

**Expected database changes:**
- [ ] `user_settings.work_start` = '09:00'
- [ ] `user_settings.work_end` = '18:00'
- [ ] `user_settings.break_interval_min` = 45
- [ ] `user_settings.break_duration_min` = 10
- [ ] `user_settings.preferences.notif_ex` = true
- [ ] `user_settings.preferences.active_days` = ['Mon','Tue','Wed','Thu','Fri']

**Expected UI:**
- [ ] Success toast / confirmation message
- [ ] Settings form shows saved values

---

## SCENARIO 5: Create and Complete a Session (Core Flow)

### Goal: Verify the full session lifecycle and dashboard updates

**Pre-condition:** Insert a test session into Supabase:
```sql
INSERT INTO public.scheduled_sessions
  (id, user_id, title, scheduled_at, duration_min, status)
VALUES
  (gen_random_uuid(), 'YOUR_USER_ID',
   'Neck Tilt Stretch', CURRENT_DATE + TIME '14:00:00',
   10, 'scheduled');
```

**Steps:**
```
1. Navigate to Dashboard (/dashboard)
2. Verify "Next Break" card shows "Neck Tilt Stretch"
3. Verify "Today's Schedule" shows 1 item
4. Click "Start Break"
5. Wait 30 seconds (or immediately proceed)
6. Click "Complete"
7. Optional: Select mood_after = 4
```

**APIs called:**
- `GET /api/dashboard` (on load)
- `PATCH /api/dashboard/sessions/{id}/start`
- `PATCH /api/dashboard/sessions/{id}/complete`

**Expected database changes:**
- [ ] `scheduled_sessions.status` = 'completed'
- [ ] `scheduled_sessions.completed_at` = timestamp
- [ ] `user_streaks.total_sessions` = (previous + 1)
- [ ] `user_streaks.current_streak` = 1 (if first session today)
- [ ] `user_streaks.last_active_date` = today
- [ ] `user_badges` — "First Step" badge inserted

**Expected UI after completion:**
- [ ] "Next Break" card: session disappears or shows next one
- [ ] Breaks Today KPI: 1
- [ ] Time Moved KPI: 10 (minutes)
- [ ] Recent Activity: shows "Neck Tilt Stretch" with checkmark
- [ ] Streak widget: 1

---

## SCENARIO 6: Verify Streak Calendar

### Goal: Confirm completed dates appear on calendar

**Steps:**
```
1. Complete at least 1 session today (Scenario 5)
2. Navigate to Dashboard
3. Look at Streak Calendar (right side)
4. Verify today's date cell is highlighted green
```

**API called:** `GET /api/dashboard/streak/calendar`

**Expected:**
- [ ] Today's date shows as completed (green tile)
- [ ] `current_month` matches current month name
- [ ] `completed_dates` array includes today's date

---

## SCENARIO 7: Browse Exercise Library

### Goal: Test exercise filtering and favourites

**Steps:**
```
1. Navigate to Exercises (/exercises)
2. Click category filter: "Neck & Shoulders"
3. Verify exercises filter to neck category
4. Click difficulty: "Beginner"
5. Verify only beginner exercises show
6. Type "stretch" in search bar
7. Click on any exercise card
8. Verify detail drawer/page opens with description
9. Click the heart/favourite icon
10. Navigate to Favourites tab
11. Verify the exercise appears in favourites
```

**APIs called:**
- `GET /api/exercises/categories`
- `GET /api/exercises?categorySlug=neck-shoulders&difficulty=beginner&search=stretch`
- `GET /api/exercises/{id}`
- `POST /api/exercises/{id}/favourite`
- `GET /api/exercises/favourites`

**Expected database changes:**
- [ ] `user_favourite_exercises` — new row on favourite
- [ ] No changes on browse/view actions (read-only)

---

## SCENARIO 8: Check Badges Page

### Goal: Verify earned badges and progress bars

**Pre-condition:** Scenario 5 must be completed (at least 1 session)

**Steps:**
```
1. Navigate to Badges (/badges)
2. Verify "Earned" section shows "First Step" badge
3. Verify "In Progress" section shows progress bars for session milestones
4. Click on "Desk Breaker" badge (requires 10 sessions)
5. Verify progress bar shows X/10 sessions
6. Click "Leaderboard" tab
7. Verify global leaderboard loads with rankings
```

**APIs called:**
- `GET /api/badges` (catalogue)
- `GET /api/badges/user` (earned + progress)
- `GET /api/badges/user/unnotified` (celebration check)
- `GET /api/badges/leaderboard?scope=global`

**Expected UI:**
- [ ] "First Step" appears in Earned section with date
- [ ] Progress bar for "Desk Breaker" shows 1/10 (10%)
- [ ] Celebration modal fires for any unnotified badges
- [ ] Total points counter shows 10+ (First Step = 10 pts)

---

## SCENARIO 9: Check Progress Page

### Goal: Verify progress charts load

**Steps:**
```
1. Navigate to Progress (/progress)
2. Check KPI strip — note values
3. Switch period from Month → Week
4. Verify chart re-fetches with new period
5. Check weekly bar chart
6. Check pain trend chart (expect empty if no pain logs)
7. Check recent sessions list
8. Create a goal: "Complete 10 breaks this month"
```

**APIs called:**
- `GET /api/progress/overview?period=month`
- `GET /api/progress/sessions?group_by=day&from=7d`
- `GET /api/progress/metrics?metric=pain_score&from=90d`
- `GET /api/progress/metrics?metric=health_score&from=90d`
- `GET /api/progress/sessions?group_by=date&from=16w`
- `GET /api/progress/sessions?status=completed&limit=20`
- `GET /api/badges/user`
- `POST /api/progress/goals` (when adding goal)

**Expected:**
- [ ] Streak shows current streak value
- [ ] Total breaks: 0 (until progress_logs is populated)
- [ ] Recent sessions shows completed sessions from today
- [ ] Goal appears in goals section after creation
- [ ] "Goal Setter" badge awarded on first goal

---

## SCENARIO 10: Settings Update

### Goal: Verify settings save and affect app

**Steps:**
```
1. Navigate to Settings (/settings)
2. Change display name to "John Smith"
3. Click Save Profile
4. Change theme to Dark
5. Save appearance
6. Toggle Posture Notifications OFF
7. Save notifications
```

**APIs called:**
- `PATCH /api/settings/profile`
- `PATCH /api/settings/appearance`
- `PATCH /api/settings/notifications`

**Expected database changes:**
- [ ] `profiles.display_name` = 'John Smith'
- [ ] `user_settings.theme` = 'dark'
- [ ] `user_settings.notif_reminders` = false

**Expected UI:**
- [ ] Dashboard header shows "Good afternoon, John Smith"
- [ ] App switches to dark theme
- [ ] Settings form reflects saved values

---

## SCENARIO 11: Multi-Day Streak Test

### Goal: Verify streak builds over consecutive days

**Pre-condition:** Complete 1 session today

**Steps (performed over 3 days):**
```
Day 1: Complete 1 session
  → Verify: current_streak = 1, "First Step" badge

Day 2: Complete 1 session
  → Verify: current_streak = 2

Day 3: Complete 1 session
  → Verify: current_streak = 3, "Getting Started" badge awarded
  → Verify: Streak calendar shows 3 consecutive green tiles
```

**Verification SQL:**
```sql
SELECT current_streak, longest_streak, total_sessions, total_points
FROM user_streaks WHERE user_id = 'YOUR_USER_ID';

SELECT b.name, ub.earned_at
FROM user_badges ub JOIN badges b ON b.id = ub.badge_id
WHERE ub.user_id = 'YOUR_USER_ID'
ORDER BY ub.earned_at DESC;
```

---

## SCENARIO 12: Premium Feature Visibility Test

### Goal: Verify plan gating works correctly

**Steps (as Free user):**
```
1. Set profiles.plan = 'free' (via Supabase)
2. Open Dashboard
3. Verify Weekly Chart is blurred with upgrade banner
4. Verify Health Score is hidden
5. Verify Pain Chart is blurred
6. Verify Pain Tracker is blurred
```

**Steps (as Pro user):**
```
1. Set profiles.plan = 'pro'
2. Refresh Dashboard
3. Verify all 4 widgets are now visible and unblurred
4. Verify Health Score ring shows score of 85
5. Verify Weekly Chart shows Mon/Tue data
6. Verify Pain Chart shows 3 data points
```

---

## SCENARIO 13: Pain Score Logging Test

### Goal: Verify pain score flow

**Steps:**
```
1. Call POST /api/dashboard/pain-score with:
   { "score": 7, "body_zone": "neck", "notes": "Stiff after long meeting" }
2. Navigate to Dashboard
3. Check Pain Score KPI
4. Navigate to Progress
5. Check Pain Trend chart
```

**Expected database changes:**
- [ ] A new row in `progress_logs` (metric='pain_score', value=7)
- [ ] OR a row in `user_metrics` (metric_name='pain_score', value=7)

---

## SCENARIO 14: Full Day Simulation

### Goal: Simulate a complete working day

**SQL to insert a full day of sessions:**
```sql
INSERT INTO public.scheduled_sessions
  (id, user_id, title, scheduled_at, duration_min, status, completed_at)
VALUES
  (gen_random_uuid(), 'YOUR_USER_ID', 'Neck Tilt', CURRENT_DATE + '09:45'::time, 5, 'completed', CURRENT_DATE + '09:50'::time),
  (gen_random_uuid(), 'YOUR_USER_ID', 'Shoulder Roll', CURRENT_DATE + '11:00'::time, 10, 'completed', CURRENT_DATE + '11:10'::time),
  (gen_random_uuid(), 'YOUR_USER_ID', 'Wrist Stretch', CURRENT_DATE + '13:00'::time, 5, 'completed', CURRENT_DATE + '13:05'::time),
  (gen_random_uuid(), 'YOUR_USER_ID', 'Hip Flexor', CURRENT_DATE + '15:00'::time, 10, 'scheduled', NULL),
  (gen_random_uuid(), 'YOUR_USER_ID', 'Eye Break 20-20-20', CURRENT_DATE + '17:00'::time, 3, 'scheduled', NULL);
```

**Expected Dashboard after insert:**
- [ ] Breaks Today = 3
- [ ] Time Moved = 20 minutes (5+10+5)
- [ ] Today's Schedule = 5 items
- [ ] Next Session = "Hip Flexor" at 15:00
- [ ] Recent Activity = 3 items (Neck Tilt, Shoulder Roll, Wrist Stretch)

---

## QA Checklist Summary

```
AUTHENTICATION
[ ] Signup creates all 4 tables via trigger
[ ] Login returns valid JWT token
[ ] All API calls fail with 401 without token
[ ] Token expiry handled gracefully

DASHBOARD
[ ] next_session is null when no sessions today
[ ] next_session shows first scheduled session
[ ] today_schedule lists all today's sessions
[ ] recent_activity lists completed sessions
[ ] Breaks Today = count of completed sessions
[ ] Streak correct from user_streaks
[ ] Premium widgets blurred for free plan
[ ] Premium widgets visible for pro plan

SESSION FLOW
[ ] Start session: status = in_progress
[ ] Complete session: status = completed, completed_at set
[ ] Cannot start already completed session (409)
[ ] Cannot complete from scheduled directly (unless allowed)
[ ] completed_at within ±5 min of server time

EXERCISES
[ ] 50 exercises load in library
[ ] Category filter works
[ ] Difficulty filter works
[ ] Search works with partial names
[ ] Add to favourite saves to user_favourite_exercises
[ ] Remove from favourite deletes row
[ ] Viewing exercise doesn't write any data

SCHEDULE
[ ] Settings save to user_settings
[ ] work_end > work_start validation works
[ ] break_interval_min 10–120 validation works

PAIN CONDITIONS
[ ] 30 conditions load from catalog
[ ] Tracking condition creates user_conditions row
[ ] Removing condition sets is_active = false
[ ] First condition triggers badge award

BADGES
[ ] Catalogue shows 58 badges
[ ] Earned badges show with date
[ ] In-progress shows % for session_count badges
[ ] Celebration modal fires for unnotified badges
[ ] Notify mutation sets notified = true
[ ] Leaderboard loads when tab clicked

PROGRESS
[ ] Overview loads (may show 0s if no progress_logs)
[ ] Weekly chart reads from scheduled_sessions
[ ] Goal creation writes to goals table
[ ] "Goal Setter" badge on first goal
[ ] Period switcher re-fetches with new param

SETTINGS
[ ] Profile name update reflects in dashboard header
[ ] Theme change applies to UI
[ ] Notification toggles save to user_settings
[ ] All PATCH endpoints return updated values

TEAM (requires team setup)
[ ] Team page shows "no team" without membership
[ ] Creating team inserts into teams table
[ ] Joining team inserts into team_members
[ ] "Team Player" badge on join
[ ] Team stats aggregate member sessions correctly
[ ] Export downloads JSON file
```
