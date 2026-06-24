# MicroMove Badges & Gamification Workflow

This document provides a comprehensive analysis of the MicroMove gamification engine, illustrating how badges are unlocked, how user progress is tracked, and how data propagates from a user action to the database, APIs, and the user interface. It contains both a non-technical guide and a detailed technical specification for developers.

---

## 1. Executive Summary

MicroMove features a premium gamification system designed to encourage consistent physical wellness breaks. The system consists of **58 distinct badges** categorized into **8 core themes** (Consistency, Hydration, Eye Care, Exercises, Streaks, Milestones, Setup, and Special). 

The system relies on two main pillars:
1. **Dynamic Progress Tracking**: The system calculates in-progress badge percentages on the fly by combining the global badges catalog with the user's current statistics (streaks, total completed breaks) retrieved from the database.
2. **Permanent Unlocking & Celebration**: Once a badge's requirements are met (e.g., logging a first water intake or completing a milestone of 10 breaks), a permanent record is written to the database. This triggers a real-time celebration modal overlay on the frontend using WebSockets.

---

## 2. User Workflow (Non-Technical Guide)

As a MicroMove user, here is how you interact with and unlock badges on your journey:

### How Do I Actually Unlock Badges?
You unlock badges simply by using the application. Every positive action—completing a stretch break, logging a glass of water, completing your profile, or keeping a daily streak alive—accumulates progress toward specific badges.

### What Actions Do I Perform?
- **Complete Breaks**: Tapping "Complete Break" on an active exercise session.
- **Log Water**: Clicking on a hydration reminder notification and logging that you drank water.
- **Set Up Profile**: Completing onboarding questions, adding active health goals, tracking pain conditions, and setting up your weekly schedule.
- **Stay Consistent**: Logging exercise sessions daily to increase your streak count.

### Where Do I See My Progress and Badges?
- **Badges Page** (`/badges`): The central achievement hub.
  - **Summary Hero**: Displays your total badge count, an overall progress bar, and a dial showing your current active streak.
  - **Recently Unlocked**: A dedicated row at the top showcasing your 5 latest unlocked badges with the exact date they were earned.
  - **Category Tabs**: Filter badges by category (Consistency, Hydration, Eye Care, Exercises, Streaks, Milestones) to see what you have completed and what is in progress.
  - **Progress Bars**: Every locked badge card shows a visual indicator (e.g., `3 / 10 sessions`) and a percentage complete.
- **Dashboard** (`/`): Features a mini summary showing your current streak, active goals, and your 3 most recently earned badges.
- **Celebration Modals**: The moment you earn a badge, a celebratory confetti modal pops up automatically on your screen to congratulate you.

```
+-----------------------------------------------------------+
| 🎉 Badge Unlocked!                                        |
|                                                           |
|                        🌱                                 |
|                                                           |
|                    First Step                             |
|       Complete your very first exercise break             |
|                                                           |
|                  +10 XP earned                            |
|                                                           |
|               [ Awesome! Keep Going → ]                  |
+-----------------------------------------------------------+
```

---

## 3. Developer Workflow (Technical Architecture)

Developers working on the gamification system should understand the interaction between PostgreSQL tables, API endpoints, and the React frontend.

### Component-Level Responsibilities

```mermaid
graph TD
    UserAction[User Completes Session / Logs Metric] -->|Supabase Client SDK| DB_Tables[(Database Tables: scheduled_sessions, progress_logs)]
    DB_Tables -->|Postgres triggers / Edge Functions| DB_Earned[(user_badges Table Insert)]
    DB_Earned -->|Supabase Realtime Channel| FE_Realtime[useDashboardRealtime.ts]
    FE_Realtime -->|Query Invalidation| FE_State[useBadges.ts Hook]
    FE_State -->|Re-fetch| API_User[GET /api/badges/user]
    API_User -->|Calculates Progress / Streaks| FE_UI[Badges.tsx UI Render]
    FE_Realtime -->|Trigger Confetti| FE_Celebrate[Unlock Overlay Modal]
    FE_Celebrate -->|Acknowledge Close| API_Notify[POST /api/badges/user/:id/notify]
```

1. **Database Layer (Supabase)**: Maintains state. Tracks raw session completions in `scheduled_sessions`, progress metrics in `progress_logs`, and aggregates streak/point data in `user_streaks`. Permanently earned badges are logged in `user_badges`.
2. **Backend API Layer (Express)**: Exposes endpoints for retrieving the badges catalog, fetching user earned/in-progress badges, and acknowledging celebration popups.
3. **Frontend Hook (`useBadges.ts`)**: Manages the React Query cache for badges. Invalidates queries to trigger re-fetches when a new badge is unlocked.
4. **Realtime Hook (`useDashboardRealtime.ts`)**: Establishes a WebSocket subscription to `user_badges` for the authenticated user, listening for `INSERT` events to trigger celebration overlays immediately.
5. **UI Layer (`Badges.tsx`)**: Renders CSS grid cards with spring-based micro-animations (Framer Motion), interactive tooltips, and category filter states.

---

## 4. Badge Unlock Rules

Here is the complete catalog of all 58 badges defined in the database seed [migration_badges.sql](file:///Users/sumit/Documents/Posture/Test/micromoveDB/migration_badges.sql):

### Consistency / Streak Badges
| Badge Slug | Name | Category | Condition Type | Condition Value | Meaning / How to Earn | Points (XP) | Difficulty |
|---|---|---|---|---|---|---|---|
| `first-step` | First Step | streak | `session_count` | 1 | Complete 1 exercise break | 10 | Beginner |
| `getting-started` | Getting Started | streak | `streak_days` | 3 | Complete breaks on 3 days in a row | 25 | Beginner |
| `on-a-roll` | On a Roll | streak | `streak_days` | 7 | Maintain a 7-day streak | 75 | Intermediate |
| `two-week-warrior` | Two Week Warrior | streak | `streak_days` | 14 | Maintain a 14-day streak | 150 | Intermediate |
| `monthly-mover` | Monthly Mover | streak | `streak_days` | 30 | Maintain a 30-day streak | 300 | Advanced |
| `quarter-strong` | Quarter Strong | streak | `streak_days` | 90 | Maintain a 90-day streak | 750 | Advanced |
| `half-year-hero` | Half Year Hero | streak | `streak_days` | 180 | Maintain a 180-day streak | 1500 | Advanced |
| `year-of-movement` | Year of Movement | streak | `streak_days` | 365 | Maintain a 365-day streak | 5000 | Advanced |
| `early-bird` | Early Bird | schedule | `custom` | 5 | Complete an exercise break before 9am on 5 different days | 100 | Beginner |
| `lunchtime-lifter` | Lunchtime Lifter | schedule | `custom` | 5 | Complete a break between 11:30 AM and 1:30 PM on 5 days | 75 | Beginner |
| `perfectly-timed` | Perfectly Timed | schedule | `no_skip_days` | 5 | Never miss a scheduled break for 5 days straight | 150 | Intermediate |
| `habit-locked` | Habit Locked | schedule | `custom` | 7 | Complete breaks at the same time every day for 7 days | 200 | Advanced |

### Hydration Badges
| Badge Slug | Name | Category | Condition Type | Condition Value | Meaning / How to Earn | Points (XP) | Difficulty |
|---|---|---|---|---|---|---|---|
| `hydrated` | Hydrated | hydration | `custom` | 1 | Log your first glass of water | 10 | Beginner |
| `hydration-pro` | Hydration Pro | hydration | `custom` | 5 | Drink water 5 times in a single workday | 50 | Intermediate |
| `hydration-hero` | Hydration Hero | hydration | `custom` | 10 | Log water intake every day for 10 consecutive days | 150 | Intermediate |
| `water-master` | Water Master | hydration | `custom` | 50 | Complete 50 total hydration check-ins | 300 | Advanced |

### Eye Care Badges
| Badge Slug | Name | Category | Condition Type | Condition Value | Meaning / How to Earn | Points (XP) | Difficulty |
|---|---|---|---|---|---|---|---|
| `eyes-relaxed` | Eyes Relaxed | eyecare | `custom` | 1 | Perform the 20-20-20 rule once | 10 | Beginner |
| `blink-master` | Blink Master | eyecare | `custom` | 20 | Complete 20 eye breaks | 50 | Intermediate |
| `eye-guardian` | Eye Guardian | eyecare | `custom` | 50 | Complete 50 eye breaks across your journey | 150 | Advanced |
| `eye-soother` | Eye Soother | explorer | `custom` | 10 | Complete 10 eye exercises | 75 | Beginner |
| `breath-master` | Breath Master | explorer | `custom` | 20 | Complete 20 deep breathing exercises | 75 | Advanced |

### Exercises Badges
| Badge Slug | Name | Category | Condition Type | Condition Value | Meaning / How to Earn | Points (XP) | Difficulty |
|---|---|---|---|---|---|---|---|
| `stretch-master` | Stretch Master | exercises | `custom` | 10 | Complete 10 stretch exercises | 100 | Intermediate |
| `neck-ninja` | Neck Ninja | explorer | `category_count` | 30 | Complete 30 Neck & Shoulder exercises | 75 | Intermediate |
| `back-defender` | Back Defender | exercises | `custom` | 25 | Complete 25 Back & Core exercises | 100 | Intermediate |
| `centurion` | Centurion | exercises | `custom` | 100 | Complete 100 total exercise sessions | 500 | Advanced |
| `wrist-whisperer` | Wrist Whisperer | explorer | `category_count` | 10 | Complete 10 wrist and hand exercises | 75 | Beginner |
| `core-crusher` | Core Crusher | explorer | `category_count` | 20 | Complete 20 Lower Back & Core exercises | 75 | Intermediate |
| `shoulder-opener` | Shoulder Opener | explorer | `category_count` | 10 | Complete 10 shoulder mobility exercises | 75 | Beginner |
| `hip-liberator` | Hip Liberator | explorer | `category_count` | 15 | Complete 15 hip opening exercises | 75 | Intermediate |
| `full-body-fanatic` | Full Body Fanatic | explorer | `all_categories` | 10 | Complete exercises from all 10 categories at least once | 250 | Advanced |
| `neck-relief` | Neck Relief | recovery | `custom` | 30 | Log 30 neck-targeted sessions with active Tech Neck | 150 | Intermediate |
| `back-to-life` | Back to Life | recovery | `custom` | 30 | Complete 30 lower back exercises with active back pain | 150 | Intermediate |
| `wrist-relief` | Wrist Relief | recovery | `custom` | 30 | Complete 30 wrist sessions with active carpal tunnel | 150 | Intermediate |

### Streaks Badges
| Badge Slug | Name | Category | Condition Type | Condition Value | Meaning / How to Earn | Points (XP) | Difficulty |
|---|---|---|---|---|---|---|---|
| `week-warrior` | Week Warrior | streaks | `custom` | 7 | Maintain a 7-day streak of consistent movement | 100 | Beginner |
| `fortnight` | Fortnight Force | streaks | `custom` | 14 | Maintain a 14-day unbroken streak | 150 | Intermediate |
| `unstoppable` | Unstoppable | streaks | `custom` | 30 | Achieve a 30-day streak of daily movement breaks | 300 | Advanced |
| `weekend-warrior` | Weekend Warrior | special | `custom` | 2 | Complete breaks on Saturday and Sunday | 200 | Intermediate |
| `comeback-kid` | Comeback Kid | special | `custom` | 3 | Resume breaks after being inactive for 3+ days | 150 | Intermediate |
| `micromove-og` | MicroMove OG | special | `custom` | 1 | Core posture community members | 1000 | Advanced |

### Milestones Badges
| Badge Slug | Name | Category | Condition Type | Condition Value | Meaning / How to Earn | Points (XP) | Difficulty |
|---|---|---|---|---|---|---|---|
| `pain-crusher` | Pain Crusher | milestone | `custom` | 2 | Achieve a pain score of 2.0 or below | 250 | Advanced |
| `health-champion` | Health Champion | milestone | `custom` | 90 | Reach a health score of 90 or above | 500 | Advanced |
| `pain-warrior` | Pain Warrior | recovery | `custom` | 14 | Maintain 14-day streak with active condition | 400 | Intermediate |
| `team-player` | Team Player | team | `custom` | 1 | Join a team and support corporate health | 50 | Beginner |
| `team-motivator` | Team Motivator | team | `custom` | 1 | Finish in top 3 on team leaderboard for a week | 200 | Intermediate |
| `team-champion` | Team Champion | team | `custom` | 1 | Lead your team leaderboard for a full month | 500 | Advanced |
| `desk-breaker` | Desk Breaker | milestone | `session_count` | 10 | Complete 10 exercise breaks | 50 | Beginner |
| `movement-maker` | Movement Maker | milestone | `session_count` | 25 | Complete 25 exercise sessions | 100 | Intermediate |
| `fifty-sessions` | Fifty Sessions | milestone | `session_count` | 50 | Hit the 50-session mark | 200 | Intermediate |
| `century-club` | Century Club | milestone | `session_count` | 100 | Hit the 100-session mark | 400 | Advanced |
| `unstoppable-250` | Unstoppable 250 | milestone | `session_count` | 250 | Hit the 250-session mark | 750 | Advanced |
| `elite-500` | Elite 500 | milestone | `session_count` | 500 | Hit the 500-session mark | 1500 | Advanced |
| `legend-1000` | Legend 1000 | milestone | `session_count` | 1000 | Hit the 1,000-session mark | 5000 | Advanced |

### Setup Badges
| Badge Slug | Name | Category | Condition Type | Condition Value | Meaning / How to Earn | Points (XP) | Difficulty |
|---|---|---|---|---|---|---|---|
| `profile-complete` | Profile Complete | setup | `custom` | 1 | Complete your profile setup | 30 | Beginner |
| `goal-setter` | Goal Setter | setup | `custom` | 1 | Set your first active health goal | 20 | Beginner |
| `condition-tracker` | Condition Tracker | setup | `custom` | 1 | Track your pain conditions | 20 | Beginner |
| `schedule-master` | Schedule Master | setup | `custom` | 1 | Configure your weekly movement schedule | 50 | Beginner |

### Special Badges
| Badge Slug | Name | Category | Condition Type | Condition Value | Meaning / How to Earn | Points (XP) | Difficulty |
|---|---|---|---|---|---|---|---|
| `night-owl` | Night Owl | special | `custom` | 1 | Complete a break after 8:00 PM | 100 | Beginner |
| `speed-demon` | Speed Demon | special | `custom` | 1 | Complete a break in record time | 50 | Beginner |

---

## 5. Database Mapping

The gamification system is built upon three primary tables. They live under the `public` schema in the Postgres database.

```mermaid
erDiagram
    profiles ||--o| user_streaks : has
    profiles ||--o{ user_badges : earns
    badges ||--o{ user_badges : categorizes
    scheduled_sessions }o--|| profiles : logs
    progress_logs }o--|| profiles : logs
```

### Table: `badges` (Master Catalog)
Contains all system badges, their rules, and styling variables.
- **Columns**:
  - `id` (UUID, PRIMARY KEY, Default: `uuid_generate_v4()`)
  - `name` (TEXT, UNIQUE, NOT NULL): The user-facing badge name.
  - `slug` (TEXT, UNIQUE, NOT NULL): URL-safe identifier (e.g. `first-step`).
  - `description` (TEXT): Badge description.
  - `icon_url` (TEXT): URL to asset icon (optional).
  - `category` (TEXT): Logical category ('streak', 'milestone', 'special', etc.).
  - `condition_type` (TEXT, NOT NULL): Condition keyword ('session_count', 'streak_days', 'custom', 'category_count', 'all_categories').
  - `condition_value` (INTEGER): Value required to unlock (e.g. `10` sessions).
  - `condition_json` (JSONB, Default: `'{}'`): Detailed rule configurations.
  - `points` (INTEGER, Default: `0`): XP awarded to the user upon unlock.
  - `is_secret` (BOOLEAN, Default: `false`): Secret badges show as locked and `???` in UI.
  - `created_at` (TIMESTAMPTZ, Default: `NOW()`)
  - `emoji` (TEXT): Emoji representation (e.g. `🌱`).
  - `difficulty` (TEXT): 'Beginner' | 'Intermediate' | 'Advanced'.
  - `tooltip` (TEXT): Tooltip description on hover.
  - `visual_theme` (TEXT): Visual category theme (e.g. `consistency`, `hydration`, `eyecare`).
  - `accent_color` (TEXT): Theme accent color in Hex (e.g. `#C8F135`).
  - `progress_color` (TEXT): Progress bar fill color.
  - `card_border_color` (TEXT): Card hover border color.
  - `status_type` (TEXT, Default: `'earned'`)
  - `display_order` (INTEGER): Card sort ordering index.
  - `is_featured` (BOOLEAN, Default: `false`): Feature prominently on summaries.
  - `gradient_start` (TEXT): Header gradient start Hex (e.g. `#C8F135`).
  - `gradient_end` (TEXT): Header gradient end Hex.
  - `category_label` (TEXT): Display label of the category (e.g. "Consistency").

### Table: `user_badges` (User Earned Association)
Tracks which user has unlocked which badge.
- **Columns**:
  - `id` (UUID, PRIMARY KEY, Default: `uuid_generate_v4()`)
  - `user_id` (UUID, NOT NULL, FK to `profiles.id` ON DELETE CASCADE)
  - `badge_id` (UUID, NOT NULL, FK to `badges.id`)
  - `earned_at` (TIMESTAMPTZ, NOT NULL, Default: `NOW()`)
  - `trigger_ref` (UUID): Reference ID of the completing session/log that unlocked it.
  - `notified` (BOOLEAN, NOT NULL, Default: `false`): False if the user has not dismissed the celebration popup yet.
- **Constraints**:
  - `UNIQUE (user_id, badge_id)`: Prevents duplicate badge earnings.
- **Indexes**:
  - `idx_user_badges_user` ON `user_badges(user_id)`
  - `idx_user_badges_earned` ON `user_badges(user_id, earned_at DESC)`
  - `idx_user_badges_notify` ON `user_badges(user_id, notified) WHERE notified = FALSE`

### Table: `user_streaks` (User Metrics Accumulator)
Aggregates user participation metrics, utilized by the API to dynamically calculate locked badge progress percentages.
- **Columns**:
  - `id` (UUID, PRIMARY KEY, Default: `uuid_generate_v4()`)
  - `user_id` (UUID, UNIQUE, NOT NULL, FK to `profiles.id` ON DELETE CASCADE)
  - `current_streak` (INTEGER, Default: `0`): Current consecutive active days.
  - `longest_streak` (INTEGER, Default: `0`): Highest streak ever recorded.
  - `highest_streak` (INTEGER, Default: `0`): Alternate field mapping for highest streak.
  - `last_active_date` (DATE): Date of last completed session.
  - `total_sessions` (INTEGER, Default: `0`): Lifetime completed exercise breaks.
  - `total_points` (INTEGER, Default: `0`): Total XP points accumulated.
  - `updated_at` (TIMESTAMPTZ, Default: `NOW()`)

---

## 6. API Mapping

The backend API coordinates auth, retrieves public badge configurations, computes user achievements, and marks celebrations as dismissed.

### 1. `GET /api/badges`
- **Method / Endpoint**: `GET` `/api/badges`
- **Purpose**: Retrieve the master list of all public (non-secret) badges. Heavily cached.
- **Parameters**: `category` (optional query string to filter by category slug).
- **Example Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Badges retrieved successfully",
  "data": {
    "badges": [
      {
        "id": "1804f329-873b-48ab-bfb9-eeea8a4746f3",
        "name": "First Step",
        "slug": "first-step",
        "description": "Complete your very first exercise break",
        "points": 10,
        "category": "streak",
        "condition_type": "session_count",
        "condition_value": 1,
        "emoji": "🌱",
        "difficulty": "Beginner",
        "tooltip": "Awarded the moment you finish your first 90-second break session.",
        "visual_theme": "consistency",
        "accent_color": "#C8F135",
        "progress_color": "#C8F135",
        "card_border_color": "rgba(200,241,53,.3)",
        "gradient_start": "#C8F135",
        "gradient_end": "#35F1C8",
        "category_label": "Consistency"
      }
    ]
  }
}
```
- **Used by Page**: `/badges` (populates the grid catalog).

### 2. `GET /api/badges/user`
- **Method / Endpoint**: `GET` `/api/badges/user` (Requires bearer authentication token)
- **Purpose**: Get current user's earned badges (`user_badges` table) and points total, and calculate progress percentages for locked badges.
- **Example Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "User badges retrieved successfully",
  "data": {
    "earned": [
      {
        "id": "1804f329-873b-48ab-bfb9-eeea8a4746f3",
        "name": "First Step",
        "slug": "first-step",
        "earned_at": "2026-06-19T23:45:00Z",
        "notified": true,
        "points": 10,
        "emoji": "🌱",
        "category_label": "Consistency"
      }
    ],
    "in_progress": [
      {
        "id": "2d7b4fa5-2e6f-42a9-a9a3-aef9b20b22a0",
        "badge_id": "2d7b4fa5-2e6f-42a9-a9a3-aef9b20b22a0",
        "progress_pct": 33
      }
    ],
    "total_earned": 1,
    "total_points": 10,
    "unnotified_count": 0
  }
}
```
- **Used by Pages**: `/badges`, `/` (Dashboard).

### 3. `GET /api/badges/user/unnotified`
- **Method / Endpoint**: `GET` `/api/badges/user/unnotified` (Requires auth)
- **Purpose**: Retrieve earned user badges where `notified = false`.
- **Example Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Unnotified badges retrieved successfully",
  "data": {
    "badges": [
      {
        "id": "2d7b4fa5-2e6f-42a9-a9a3-aef9b20b22a0",
        "name": "Getting Started",
        "slug": "getting-started",
        "description": "Complete 3 days of exercise breaks in a row",
        "points": 25,
        "emoji": "🌅",
        "earned_at": "2026-06-20T03:00:00Z"
      }
    ],
    "count": 1
  }
}
```
- **Used by Hook**: `useBadges.ts` (checks at startup to open celebration popup).

### 4. `POST /api/badges/user/:badge_id/notify`
- **Method / Endpoint**: `POST` `/api/badges/user/:badge_id/notify` (Requires auth)
- **Purpose**: Mark a badge as notified (set `notified = true`). Triggered when the user clicks the dismiss button on the celebration modal.
- **Example Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Badge marked as notified",
  "data": {
    "notified": true,
    "badge_id": "2d7b4fa5-2e6f-42a9-a9a3-aef9b20b22a0"
  }
}
```
- **Used by Page**: `/badges` (dismiss button click handler).

---

## 7. UI Mapping

Badge cards dynamically adapt their CSS variables based on fields returned by the `/api/badges` catalog endpoint.

```
+-----------------------------------------------------------+  <-- Card gradient border
|  ==================== BANNER ===========================  |  <-- gradient_start -> gradient_end
|  [ 🌱 ]                                       ( EARNED )  |  <-- emoji / status_type
|                                                           |
|  CONSISTENCY                                              |  <-- category_label / accent_color
|  First Step                                               |  <-- name
|  Complete your very first exercise break                  |  <-- description
|  ⬡ Beginner                                               |  <-- difficulty
|                                                           |
|  Completed  [===================================] 100%   |  <-- progress_color / progress_pct
|                                                           |
|  ✓ Earned Jun 19                        1 break completed |  <-- earned_at / condition_value
+-----------------------------------------------------------+
```

- **`emoji`**: 
  - *Database Source*: `badges.emoji`
  - *Frontend Target*: Renders inside `badge-emo`. If the badge is secret and locked, it displays `🔒` instead.
- **`difficulty`**:
  - *Database Source*: `badges.difficulty`
  - *Frontend Target*: Renders as a difficulty tag at the bottom (`bd-beginner`, `bd-intermediate`, `bd-advanced`).
- **`tooltip`**:
  - *Database Source*: `badges.tooltip`
  - *Frontend Target*: Renders inside a `<motion.div className="tooltip">` element that appears on hover or tap.
- **`accent_color`**:
  - *Database Source*: `badges.accent_color`
  - *Frontend Target*: Bound to the CSS custom property `--accent-color`. It styles text headers, category pill borders, and the visual highlight of completed states.
- **`progress_color`**:
  - *Database Source*: `badges.progress_color`
  - *Frontend Target*: Bound to the CSS custom property `--progress-color`. It fills the inner bar of the visual progress component.
- **`card_border_color`**:
  - *Database Source*: `badges.card_border_color`
  - *Frontend Target*: Bound to the CSS custom property `--hover-border-color`. It tints the surrounding card border on hover.
- **`status_type`**:
  - *Database Source*: Calculated on frontend: `earned` | `in-progress` | `locked`
  - *Frontend Target*: Determines card class names (`earned`, `in-progress`, `locked`) and colors the status indicator dot (e.g. green for earned, yellow for in-progress, gray for locked).
- **`gradient_start` / `gradient_end`**:
  - *Database Source*: `badges.gradient_start` and `badges.gradient_end`
  - *Frontend Target*: Styles the `bc-top-bar` banner at the top of the card as a linear gradient.
- **`category_label`**:
  - *Database Source*: `badges.category_label`
  - *Frontend Target*: Renders as uppercase category text above the badge name.

---

## 8. Complete Data Flow Diagrams

The diagrams below demonstrate how data propagates through the system from an action.

### Scenario: Completing an Exercise Session (Milestone/Consistency Badge)

```
[ User clicks "Complete" on Exercise Page ]
             │
             ▼
[ React: calls completeSession() in progressService.js ]
             │
             ▼
[ Axios: PATCH request to /api/dashboard/sessions/:id/complete ]
             │
             ▼
[ Node API: sets scheduled_sessions.status = 'completed' ]
             │
             ▼
[ Node API: inserts progress_logs entries (custom/duration) ]
             │
             ▼
[ Postgres DB: triggers or async engine updates user_streaks table ]
             │ (Increments total_sessions and current_streak)
             ▼
[ Postgres DB: trigger evaluates condition rules against all badges ]
             │ (Inserts row into user_badges if condition reached)
             ▼
[ Supabase: publishes 'INSERT' event on 'user_badges' table ]
             │
             ▼
[ React: WebSocket channel listener 'badges-userId' triggers ]
             │
             ├─────────────────────────────────────────────────┐
             ▼                                                 ▼
[ call showBadgeCelebration() ]                    [ call inv.badges() to clear cache ]
             │                                                 │
             ▼                                                 ▼
[ HTML: celebration modal opens (confetti) ]       [ Axios: GET /api/badges/user refetch ]
             │                                                 │
             ▼                                                 ▼
[ User clicks "Awesome! Keep Going →" ]            [ React: Badges Page UI updates ]
             │                                       (Card transitions from Locked -> Earned)
             ▼
[ Axios: POST /api/badges/user/:id/notify ]
             │
             ▼
[ Postgres DB: user_badges.notified set to true ]
```

---

## 9. Examples of Unlocking Badges

Here are step-by-step developer traces of three common badges:

### Example #1: Unlocking "First Step" (Consistency Category)
- **User Action**: User goes to `/exercises`, starts a 90-second neck stretch, and completes the timer.
- **Frontend Action**: 
  - Hits `PATCH /api/dashboard/sessions/session-uuid-123/complete` with `completed_at` timestamp.
- **Backend API**:
  - Transitions `status` of `session-uuid-123` in `scheduled_sessions` to `completed`.
  - Inserts 2 metrics into `progress_logs` (completed count and duration).
- **Database updates**:
  - `scheduled_sessions` `status` = `'completed'`, `completed_at` = `'2026-06-20 03:00:00'`.
  - `progress_logs` `metric` = `'custom'`, `value` = `1`.
  - `user_streaks` `total_sessions` = `1`, `current_streak` = `1`, `longest_streak` = `1`.
  - `user_badges` row is created:
    ```sql
    INSERT INTO user_badges (user_id, badge_id, trigger_ref) 
    VALUES ('user-uuid-888', 'first-step-badge-uuid', 'session-uuid-123');
    ```
- **Realtime Trigger**:
  - Supabase Realtime notifies the websocket channel.
- **UI Changes**:
  - Toast overlay pops up: "New Badge Earned! 🌱 First Step".
  - The badge card on `/badges` shifts from `Locked` to `Earned` with a green checkmark and "Earned Today" label.

### Example #2: Unlocking "Getting Started" (3-Day Streak Badge)
- **User Action**: User logs and completes a session on Monday, Tuesday, and Wednesday.
- **Database updates**:
  - As Wednesday's session is logged, the streak engine calculates `current_streak = 3`.
  - `user_streaks` `current_streak` = `3`, `longest_streak` = `3`.
  - Trigger runs: Checks `badges` table for `condition_type = 'streak_days'` and `condition_value = 3`. Finds `getting-started` badge.
  - Inserts row to `user_badges`: `{user_id: 'user-uuid-888', badge_id: 'getting-started-uuid'}`.
- **UI Changes**:
  - Celebratory popup triggers on next page navigation or immediately on the dashboard.
  - Progress indicator on `/badges` for "Getting Started" transitions from `66%` (`2/3 days`) to `100%` and unlocks.

### Example #3: Unlocking "Hydrated" (First Water Intake Badge)
- **User Action**: User clicks the water glass icon on the Dashboard widget.
- **Frontend Action**:
  - Hits `POST /api/progress/metrics` with `{ metric: 'hydration', value: 1, unit: 'glass' }` or logs progress.
- **Backend API**:
  - Inserts row to `progress_logs` with metric `'hydration'`.
- **Database updates**:
  - `progress_logs` `metric` = `'hydration'`, `value` = `1`.
  - The achievement engine processes the insertion, checks hydration counts, and finds `hydrated` badge requirements met.
  - Inserts row to `user_badges` mapping `hydrated` badge UUID to this user.
- **UI Changes**:
  - WebSocket pushes update → Toast celebrator fires.
  - Dashboard widget counter increments.
  - Badges tab shows "Hydrated" unlocked.

---

## 10. Troubleshooting Section

If badges are not unlocking or UI is not displaying progress correctly, check the following debug points:

### 1. The Badge celebration pop-up does not show up
- **Root Cause**: The WebSocket connection to the Realtime database channel is blocked or failed to initialize, or the badge was already marked as notified.
- **Diagnosis**:
  - Check the browser console for Supabase Realtime connection errors.
  - Check if the API endpoint `GET /api/badges/user/unnotified` returns any badges. If it returns empty, it means `user_badges.notified` is already `true` for all badges.
  - Run the following query to reset the notification status for testing:
    ```sql
    UPDATE user_badges SET notified = FALSE WHERE user_id = 'target-user-id';
    ```

### 2. Badge Progress stays at 0%
- **Root Cause**: The user's stats in the `user_streaks` table are out of sync or have not been updated.
- **Diagnosis**:
  - Check `GET /api/badges/user` API response. Inspect the `in_progress` array values.
  - Check if `total_sessions` and `longest_streak` columns in `user_streaks` for the authenticated user contain non-zero values. If they are zero, the streak trigger or background worker is failing to process completed sessions.

### 3. Category Count badges (e.g. "Neck Ninja") are not incrementing
- **Root Cause**: Exercises completed are not mapped to the correct category slug or exercises are marked as system exercises instead of user-targeted.
- **Diagnosis**:
  - Verify that the completed session has associated exercise rows in `session_exercises` joined with `exercises`.
  - Ensure the category of the completed exercises matches the condition category (e.g., category must equal `upper` for the "Neck & Shoulders" category count to increment).
