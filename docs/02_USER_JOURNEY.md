# 02 — User Journey

## Complete Step-by-Step Flow: From Signup to Power User

---

## PHASE 1: Signup

### What Happens

1. User visits the app and clicks **Sign Up**
2. Frontend calls `POST /api/auth/signup` with `{ email, password, display_name }`
3. Backend creates a Supabase Auth user
4. A row is inserted into `public.profiles`
5. A **Postgres trigger** (`on_profile_created → init_user_data()`) fires automatically:
   - Creates a row in `user_settings` (blank preferences)
   - Creates a row in `user_onboarding` (status: `pending`, step_reached: 0)
   - Creates a row in `user_streaks` (all counters at 0)
6. User receives a verification email
7. After email verification, user is redirected to the dashboard

### Tables Written On Signup

| Table | Purpose |
|---|---|
| `profiles` | User identity, plan, display name |
| `user_settings` | Notification prefs, work schedule (defaults applied) |
| `user_onboarding` | Onboarding progress tracking |
| `user_streaks` | Streak counters (starts at 0) |

---

## PHASE 2: Onboarding

### What Happens

The dashboard shows a **"Complete Your Setup"** banner with a progress bar.

The user is directed to `/onboarding` where they complete a multi-step wizard.

### Onboarding Steps (stored in `user_onboarding`)

| Step | Field | Values |
|---|---|---|
| 1 | `fitness_level` | beginner / intermediate / advanced |
| 2 | `primary_goals` | Array: reduce_pain, improve_posture, increase_energy, build_habit |
| 3 | `work_setup` | desk / standing / hybrid |
| 4 | `hours_at_desk` | Number (e.g., 8) |
| 5 | `breaks_per_day` | Target (e.g., 5) |

API calls:
- `GET /api/progress/onboarding` — load current progress
- `PATCH /api/progress/onboarding` — save each step

When complete: `user_onboarding.status` = `'completed'`, banner disappears from dashboard.

---

## PHASE 3: Pain Conditions Setup

### What to Do

Navigate to **Pain Conditions** (`/pain-conditions`).

The page shows 30 conditions grouped by body zone (Neck, Back, Wrist, Eye, etc.).

For each condition the user has, they:
1. Click the condition card
2. Select severity (mild / moderate / severe)
3. Click **Track This Condition**

API called: `POST /api/conditions/user` → writes to `user_conditions`

**Immediate reward:** "Condition Tracker" badge awarded (20 pts)

---

## PHASE 4: Schedule Configuration

### What to Do

Navigate to **Schedule** (`/schedule`).

Set:
- Work start time (e.g., 9:00 AM)
- Work end time (e.g., 6:00 PM)
- Break interval (every 30 / 45 / 60 min)
- Break duration (5 / 10 / 15 min)
- Active days (Mon–Fri)

API called: `PATCH /api/schedule/settings` → updates `user_settings`

**Immediate reward:** "Schedule Master" badge awarded (50 pts)

---

## PHASE 5: First Exercise Break

### What to Do

1. A session must exist in `scheduled_sessions` for today
2. Dashboard shows session in **Today's Schedule** and **Next Session** card
3. User taps **Start Break** → `PATCH /api/dashboard/sessions/{id}/start`
4. User performs the exercise
5. User taps **Complete** → `PATCH /api/dashboard/sessions/{id}/complete`

### What Updates Immediately

| Widget / Table | Change |
|---|---|
| `scheduled_sessions.status` | `scheduled` → `in_progress` → `completed` |
| Dashboard: Breaks Today | +1 |
| Dashboard: Time Moved | + duration_min |
| Dashboard: Recent Activity | New entry appears |
| `user_streaks.total_sessions` | +1 |
| `user_streaks.current_streak` | +1 (if first session today) |
| `user_badges` | "First Step" badge inserted |

---

## PHASE 6: Building the Habit (Days 2–30)

### Daily Routine

| Time | Action | Outcome |
|---|---|---|
| Start of day | Open dashboard | See today's schedule and next break |
| Every 45 min | Complete a break | Streak maintained, badges progress |
| End of day | Check badges page | See new badges, progress bars |

### Streak Rules

- A streak day is counted when **at least 1 session is marked completed** on that calendar date
- The streak counter lives in `user_streaks.current_streak`
- Missing a day resets `current_streak` to 0 (but `longest_streak` is preserved)
- Streak update fires via **Supabase Realtime** after session completion

---

## PHASE 7: Exploring the Full App

### Week 1 Goals

| Action | Badge Earned |
|---|---|
| Complete 3 days in a row | "Getting Started" (25 pts) |
| Complete 7 days in a row | "On a Roll" (75 pts) |
| Complete 10 total sessions | "Desk Breaker" (50 pts) |

### Week 2–4 Goals

| Action | Badge Earned |
|---|---|
| Browse all exercise categories | "Full Body Fanatic" (250 pts) progress |
| Complete 14-day streak | "Two Week Warrior" (150 pts) |
| Complete a break before 9 AM × 5 | "Early Bird" (100 pts) |
| Complete 25 total sessions | "Movement Maker" (100 pts) |

---

## PHASE 8: Becoming a Power User (Month 2+)

### What to Do Every Day

1. Complete all scheduled breaks for the day (not just 1)
2. Try different exercise categories (neck, back, wrist, eye)
3. Log pain scores after breaks (via `/api/dashboard/pain-score`)
4. Set goals on the Progress page
5. Check the Progress page for charts

### What Should Improve

| Metric | Where Visible |
|---|---|
| Streak | Dashboard → Streak widget + Calendar |
| Total sessions | Badges page → Milestone badges progress bar |
| Pain score | Dashboard → Pain Tracker (Basic+) |
| Badge count | Badges page → Earned section |
| Total points | Badges page → top summary |
| Weekly completion | Progress page → bar chart |

---

## Summary: First 30 Days Roadmap

```
Day 1:   Sign up → Complete onboarding → Add pain condition → Complete 1 break
         Badges: First Step, Condition Tracker, Schedule Master

Day 3:   3-day streak
         Badge: Getting Started

Day 7:   7-day streak + 10 sessions
         Badges: On a Roll, Week Warrior, Desk Breaker

Day 14:  14-day streak
         Badge: Two Week Warrior, Fortnight Force

Day 25:  25 total sessions
         Badge: Movement Maker

Day 30:  30-day streak + 30 sessions
         Badges: Monthly Mover, Unstoppable
         Total points: ~1,500–2,000
```
