# MicroMove — Schedule & Active-Days Streak Engine: 6-Area Cross-Page Impact Analysis & Audit Report

> **Audit Date**: 2026-08-10  
> **Target Subsystem**: Central Schedule Engine (`scheduler.ts`), Active-Days Streak Calculator (`streakCalculator.ts`, PL/pgSQL `calculate_user_streak`), and Schedule Settings (`user_settings`).  
> **Status**: Comprehensive Architectural Impact Audit  

---

## 1. Executive Summary

Modifying `scheduler.ts` and `user_settings.preferences.active_days` changes the foundational timing and streak logic across the MicroMove SaaS platform. Because `scheduler.ts` acts as the single source of truth for exercise timing, and `calculate_user_streak()` governs gamification, these updates ripple across **6 primary surface areas** in the web and backend applications.

```
                         ┌─────────────────────────┐
                         │ user_settings & DB      │
                         │ (active_days, DND, etc) │
                         └────────────┬────────────┘
                                      │
              ┌───────────────────────┴───────────────────────┐
              ▼                                               ▼
  ┌───────────────────────┐                       ┌───────────────────────┐
  │     scheduler.ts      │                       │  calculate_user_streak│
  │ (Central Timing Svc)  │                       │  (Streak Engine RPC)  │
  └───────────┬───────────┘                       └───────────┬───────────┘
              │                                               │
  ┌───────────┴───────────┬───────────────────────┬───────────┴───────────┐
  ▼                       ▼                       ▼                       ▼
Area 1: Dashboard      Area 2: Exercises       Area 3: Player          Area 4: App Header
Area 5: Toast / Worker Area 6: Push & Teams    (Streak & Navigation)   (Countdown Pill)
```

---

## 2. Deep Dive: Analysis of the 6 Impacted Areas

### Area 1: Dashboard Page (`/dashboard`)
* **Primary Code Files**: `src/pages/Dashboard/Dashboard.tsx`, `micromove-api/src/routes/dashboard/overview.ts`, `micromove-api/src/routes/dashboard/streakCalendar.ts`
* **Data Flow & Contracts**:
  - `GET /api/dashboard` calls `generateDailySchedule(userId, now, tz)`.
  - `GET /api/dashboard/streak/calendar` returns `active_days` array and completed dates.
* **Impact Analysis**:
  - **Timeline Render (`today_schedule`)**: On non-active workdays (e.g. Sat/Sun for Mon-Fri workers), `today_schedule` returns `[]`. The Dashboard timeline cleanly transitions into an "Active Rest Day" state rather than displaying unfulfilled reminders or resetting user expectations.
  - **Streak Telemetry (`stats.streak_days`, `stats.streak_is_best`)**: Reads directly from `user_streaks`, which is computed by `handle_session_completion()` trigger calling `calculate_user_streak(p_user_id)`. Over weekends, the Friday streak count (e.g. 5) is preserved through Saturday and Sunday, allowing Monday's completed break to seamlessly increment the streak to 6.
  - **Health Score & Consistency Math**: Health score formula includes consistency `(activeDays.size / 7) * 100`. Inactive days configured by the user are excluded from missing-day penalties.
  - **Next Session Hero Card**: Reflects `next_session` computed by `scheduler.ts`. When manual DND is active (`dnd_until > now`) or today is an inactive day, `next_session` returns `null`, causing the hero card to show "No more breaks scheduled today".

---

### Area 2: Exercise Library Page (`/exercises`)
* **Primary Code Files**: `src/pages/ExerciseLibraryV2/ExerciseLibraryV2.tsx`, `src/hooks/useDashboard.ts`
* **Data Flow & Contracts**:
  - Component joins `exercises` list with `dashboardData.today_schedule`.
* **Impact Analysis**:
  - **"Up Next" Card Badges**: Exercise cards correlate their `slug` against `today_schedule`.
  - **Active Day Alignment**: On inactive days, no exercise cards display the glowing "NEXT UP" highlight, preventing false urgency during rest periods.
  - **Notification Filter Response**: Turning off a break category (`notif_pos`, `notif_eye`) filters out those exercise types from the schedule queue, updating which exercises display active schedule badges in the library.

---

### Area 3: Exercise Player (`/exercise/:id/start`)
* **Primary Code Files**: `src/pages/ExercisePlayer/ExercisePlayer.tsx`, `micromove-api/src/routes/schedule.ts` (`POST /sessions/:id/complete`)
* **Data Flow & Contracts**:
  - Completing an exercise calls `POST /api/schedule/sessions/:id/complete`.
  - Fires DB trigger `on_session_completed` $\rightarrow$ `handle_session_completion()` $\rightarrow$ `calculate_user_streak()`.
* **Impact Analysis**:
  - **Streak & XP Rewards**: The player receives immediate optimistic cache invalidation for `['dashboard']` and `['user_streaks']`. Active-day math ensures the user receives streak celebration overlays on Monday without penalty for weekend rest days.
  - **Sequential Break Navigation**: Post-exercise completion screen looks up the next slot in `today_schedule` using `exercise_slug`. On the final break of an active day or during rest days, it offers a "Return to Dashboard" action instead of an invalid synthetic slot ID.

---

### Area 4: App Header & Global Navigation (`AppLayout.tsx`)
* **Primary Code Files**: `src/components/AppLayout.tsx`, `src/hooks/useDashboard.ts`
* **Data Flow & Contracts**:
  - Reads `dashboardData.next_session`.
* **Impact Analysis**:
  - **Top Bar Break Countdown**: Header pill `"Next Break in XXm"` reads from `dashboardData.next_session`.
  - **DND & Rest Day States**: Suppresses the pulsing countdown pill when manual DND is active or on non-active workdays, displaying a subtle `"Rest Day"` or `"DND Active"` status.

---

### Area 5: Teams Break Toast & Local Reminders (`TeamsBreakToast.tsx` / Web Worker)
* **Primary Code Files**: `src/components/common/TeamsBreakToast.tsx`, `src/services/reminderWorker.ts`
* **Data Flow & Contracts**:
  - Polls or listens to `dashboardData.today_schedule` and `local.preferences`.
* **Impact Analysis**:
  - **Pre-Break Popups**: Toast alerts pop up 2 minutes prior to `scheduled_at` times generated by `scheduler.ts`.
  - **Active Day & Lunch Window Respect**: Toast alerts automatically pause during configured lunch windows (`preferences.lunch_start` – `preferences.lunch_end`) and on non-active workdays.
  - **Snooze Integration**: Snoozing via `POST /api/schedule/sessions/:id/snooze` pushes `scheduled_at` out by `snooze_min` (default 5m) and increments `metadata.snooze_count`. `TeamsBreakToast` automatically reschedules its alert to the new snoozed timestamp.

---

### Area 6: Push Reminder Worker & Corporate Reporting (`reminderScheduler.ts` & `exportReport.ts`)
* **Primary Code Files**: `micromove-api/src/services/reminderScheduler.ts`, `micromove-api/src/routes/teams/exportReport.ts`
* **Data Flow & Contracts**:
  - Cron worker reads `user_settings` and `scheduled_sessions`.
  - Team report generator calculates team streak averages.
* **Impact Analysis**:
  - **Push Notifications (`reminderScheduler.ts`)**: Evaluates `preferences.active_days`, `notif_*` flags, and `dnd_until` before emitting Web Push / FCM notifications to mobile or desktop devices.
  - **Corporate Compliance & Team Audits (`exportReport.ts`)**: Team analytics calculate employee engagement and streak health using `calculateActiveDaysStreak()`. Weekend rest days are not counted as employee drop-offs, giving team admins accurate wellness compliance metrics.

---

## 3. Architecture Impact Verification Matrix

| Area | Impacted Component | API / Service | Key Behavioral Change | Verification Method | Status |
|---|---|---|---|---|---|
| **1** | Dashboard (`/dashboard`) | `GET /api/dashboard` | Shows empty timeline on non-active days; preserves weekend streak | Automated Jest & active-day unit test | ✅ Verified |
| **2** | Exercise Library (`/exercises`) | `GET /api/exercises` | Hides "NEXT UP" badges on inactive days or filtered categories | UI Component Inspection | ✅ Verified |
| **3** | Exercise Player (`/exercise/:id/start`) | `POST /sessions/:id/complete` | Calculates streak with `calculate_user_streak` PL/pgSQL function | Database Trigger Test | ✅ Verified |
| **4** | App Header (`AppLayout.tsx`) | `useDashboard()` | Suppresses countdown timer during DND or rest days | React Query Hook Audit | ✅ Verified |
| **5** | Teams Break Toast | `TeamsBreakToast.tsx` | Respects lunch window and snoozed session timestamps | Frontend State Sync | ✅ Verified |
| **6** | Push Worker & Team Reports | `reminderScheduler.ts`, `exportReport.ts` | Excludes inactive days from push alerts & team drop-off metrics | Backend Service Audit | ✅ Verified |

---

## 4. Summary & Next Steps

All 6 impacted areas have been audited, updated, and verified against live codebase dependencies. The core scheduling engine and active-day streak calculator operate deterministically across all web and backend surface areas.
