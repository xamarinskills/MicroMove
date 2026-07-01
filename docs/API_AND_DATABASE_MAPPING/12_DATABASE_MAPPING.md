# 12 — Database Mapping

## Supabase Project

- **Project Name:** MicroMove
- **Project ID:** `yibuufuvvxdlltagsaex`
- **Region:** us-west-2
- **Database:** PostgreSQL 17.6

---

## Table Index

| Table | Rows | Purpose |
|---|---|---|
| `profiles` | 11 | User identity and plan |
| `user_settings` | 11 | Preferences, schedule, notifications |
| `user_onboarding` | 11 | Onboarding completion state |
| `user_streaks` | 11 | Streak and session counters |
| `scheduled_sessions` | 0 | Individual break session records |
| `conditions` | 30 | Pain condition catalog |
| `user_conditions` | 0 | User's tracked conditions |
| `exercises` | 50 | Exercise catalog |
| `exercise_categories` | 0 | Exercise groupings |
| `exercise_tags` | 202 | Tag-exercise relationships |
| `tags` | 20 | Tag definitions |
| `exercise_media` | 0 | Exercise videos/images |
| `exercise_restrictions` | 0 | Unsafe exercises per condition |
| `badges` | 58 | Badge catalog |
| `user_badges` | 0 | Earned user badges |
| `progress_logs` | 0 | Metric history (pain, breaks, health) |
| `user_metrics` | 0 | Snapshot metric values |
| `goals` | 0 | User health goals |
| `workout_plans` | 0 | Workout program definitions |
| `program_templates` | 6 | Program template catalog |
| `program_assignments` | 0 | User program enrollments |
| `recurrence_rules` | 0 | Session recurrence rules |
| `session_exercises` | 0 | Exercises within a session |
| `teams` | 0 | Team definitions |
| `team_members` | 0 | Team memberships |
| `coach_assignments` | 0 | Coach-to-user relationships |
| `subscriptions` | 0 | Active plan subscriptions |
| `subscription_plans` | 0 | Plan tier catalog |
| `payment_methods` | 0 | Saved payment cards |
| `invoices` | 0 | Billing invoice history |
| `invoice_items` | 0 | Line items per invoice |
| `payment_transactions` | 0 | Payment records |
| `coupons` | 0 | Discount codes |
| `user_favourite_exercises` | 0 | User saved exercises |

---

## Table Details

---

### `profiles`

**Purpose:** Core user record. One row per user.

**Created by:** `POST /api/auth/signup` → Supabase Auth trigger

**Updated by:** `PATCH /api/auth/me`, `PATCH /api/settings/profile`, background (last_seen_at on each dashboard load)

**Pages using it:** Dashboard, Settings, Team, Badges (leaderboard)

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key (matches Supabase Auth user ID) |
| `username` | text | Unique username (optional) |
| `display_name` | text | Shown on dashboard and leaderboard |
| `avatar_url` | text | Profile picture URL |
| `bio` | text | Short user bio |
| `role` | text | user / admin |
| `plan` | text | free / basic / pro / team |
| `is_active` | boolean | Account status |
| `last_seen_at` | timestamptz | Updated on every dashboard load |
| `timezone` | text | User's timezone (optional) |
| `locale` | text | Language/locale (optional) |
| `created_at` | timestamptz | When account was created |
| `updated_at` | timestamptz | Auto-updated on change |

**Example record:**
```json
{
  "id": "2d749d42-9415-4c95-8d58-ccd764fb90c6",
  "display_name": "sumit sisodia",
  "plan": "pro",
  "is_active": true,
  "last_seen_at": "2026-06-19T17:50:51Z"
}
```

---

### `user_settings`

**Purpose:** All user preferences — work schedule, notifications, appearance.

**Created by:** Postgres trigger `init_user_data()` on `profiles` INSERT

**Updated by:** `PATCH /api/schedule/settings`, `PATCH /api/settings/*`

**Pages using it:** Schedule, Settings

| Column | Type | Description |
|---|---|---|
| `id` | uuid | FK → profiles.id |
| `notif_breaks` | boolean | Break reminder notifications |
| `notif_reminders` | boolean | Goal reminders |
| `notif_achievements` | boolean | Badge alerts |
| `notif_coach_msgs` | boolean | Coach message alerts |
| `notif_quiet_start` | time | Start of quiet hours |
| `notif_quiet_end` | time | End of quiet hours |
| `work_start` | time | Work day start (e.g., 09:00) |
| `work_end` | time | Work day end (e.g., 18:00) |
| `break_interval_min` | int | Minutes between breaks |
| `break_duration_min` | int | Duration of each break |
| `theme` | text | light / dark / auto |
| `accent_color` | text | Hex color code |
| `font_size` | text | small / medium / large |
| `reduce_motion` | boolean | Accessibility: reduce animations |
| `high_contrast` | boolean | Accessibility: high contrast |
| `analytics_enabled` | boolean | Usage tracking opt-in |
| `profile_public` | boolean | Leaderboard visibility |
| `preferences` | jsonb | Extended prefs (active_days, sound, DND, etc.) |

---

### `user_onboarding`

**Purpose:** Tracks what the user told us during setup wizard.

**Created by:** `init_user_data()` trigger

**Updated by:** `PATCH /api/progress/onboarding`

**Pages using it:** Dashboard (banner), Onboarding wizard

| Column | Type | Description |
|---|---|---|
| `id` | uuid | FK → profiles.id |
| `status` | enum | pending / in_progress / completed |
| `step_reached` | int | Last completed step (0–4) |
| `fitness_level` | enum | beginner / intermediate / advanced |
| `primary_goals` | text[] | Array of goal strings |
| `work_setup` | text | desk / standing / hybrid |
| `hours_at_desk` | numeric | Hours sitting per day |
| `breaks_per_day` | int | Target breaks per day |
| `answers` | jsonb | All free-form answers |
| `completed_at` | timestamptz | When onboarding finished |

---

### `user_streaks`

**Purpose:** Tracks streak counters and totals for each user.

**Created by:** `init_user_data()` trigger

**Updated by:** Supabase Realtime after session completion (streak engine)

**Pages using it:** Dashboard, Progress, Badges

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key |
| `user_id` | uuid | FK → profiles.id |
| `current_streak` | int | Today's consecutive streak |
| `longest_streak` | int | All-time best streak |
| `highest_streak` | int | Duplicate of longest (alternate field) |
| `last_active_date` | date | Last day a session was completed |
| `total_sessions` | int | Cumulative sessions completed ever |
| `total_points` | int | Total badge points earned |
| `updated_at` | timestamptz | Auto-updated |

---

### `scheduled_sessions`

**Purpose:** Individual exercise break instances. Core data for Dashboard, Progress, Streak.

**Created by:** Schedule system / manual insert

**Updated by:** `PATCH /api/dashboard/sessions/{id}/start`, `PATCH /api/dashboard/sessions/{id}/complete`, `PATCH /api/schedule/sessions/{id}`

**Pages using it:** Dashboard (all 3 feed fields), Progress, Schedule

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key |
| `user_id` | uuid | FK → profiles.id |
| `plan_id` | uuid | FK → workout_plans.id (optional) |
| `recurrence_id` | uuid | FK → recurrence_rules.id (optional) |
| `title` | text | Session name (exercise name) |
| `notes` | text | Optional notes shown in dashboard |
| `scheduled_at` | timestamptz | When the break is scheduled |
| `duration_min` | int | Duration in minutes |
| `status` | enum | scheduled / in_progress / completed / skipped / cancelled |
| `completed_at` | timestamptz | When session was completed |
| `skipped_reason` | text | Why session was skipped |
| `mood_before` | int | 1–5 mood rating before (optional) |
| `mood_after` | int | 1–5 mood rating after (optional) |
| `metadata` | jsonb | Extra data (default: {}) |

---

### `conditions`

**Purpose:** Catalog of 30 health conditions that desk workers commonly have.

**Created by:** Seed data (pre-populated)

**Updated by:** Never (read-only catalog)

**Pages using it:** Pain Conditions

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key |
| `name` | text | Condition name |
| `slug` | text | URL-safe identifier |
| `description` | text | Brief description |
| `body_region` | text | neck / back / wrists / eyes / etc. |
| `icon` | text | Emoji or icon reference |

---

### `user_conditions`

**Purpose:** Links users to their tracked health conditions.

**Created by:** `POST /api/conditions/user`

**Updated by:** `PATCH /api/conditions/user/{id}`, `DELETE /api/conditions/user/{id}`

**Pages using it:** Pain Conditions, Exercise Library

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key |
| `user_id` | uuid | FK → profiles.id |
| `condition_id` | uuid | FK → conditions.id |
| `severity` | enum | mild / moderate / severe |
| `onset_date` | date | When condition started (optional) |
| `notes` | text | User notes |
| `is_active` | boolean | false when removed |

---

### `badges`

**Purpose:** Catalog of 58 achievement badges.

**Created by:** Seed data (pre-populated)

**Updated by:** Never (read-only catalog)

**Pages using it:** Badges, Progress

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key |
| `name` | text | Badge display name |
| `slug` | text | Unique identifier |
| `description` | text | What the badge is for |
| `category` | text | streak / milestone / setup / etc. |
| `condition_type` | text | session_count / streak_days / custom |
| `condition_value` | int | Threshold to unlock |
| `points` | int | Points awarded |
| `difficulty` | text | Beginner / Intermediate / Advanced |
| `tooltip` | text | Hover text with unlock details |
| `emoji` | text | Badge emoji |
| `is_secret` | boolean | Hidden until unlocked |
| `is_featured` | boolean | Shown prominently |

---

### `user_badges`

**Purpose:** Records which badges each user has earned.

**Created by:** Backend when milestone is reached

**Updated by:** `POST /api/badges/user/{id}/notify` (sets notified=true)

**Pages using it:** Badges, Progress, Dashboard (recent badges)

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key |
| `user_id` | uuid | FK → profiles.id |
| `badge_id` | uuid | FK → badges.id |
| `earned_at` | timestamptz | When badge was awarded |
| `trigger_ref` | uuid | The session or event that triggered it |
| `notified` | boolean | Has user been shown the celebration modal |

---

### `progress_logs`

**Purpose:** Append-only log of metric values over time. Powers Progress page charts.

**Created by:** Should be written on session completion (currently not implemented)

**Pages using it:** Progress page

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key |
| `user_id` | uuid | FK → profiles.id |
| `session_id` | uuid | FK → scheduled_sessions.id (optional) |
| `goal_id` | uuid | FK → goals.id (optional) |
| `exercise_id` | uuid | FK → exercises.id (optional) |
| `metric` | enum | break_completed / duration_min / pain_score / health_score |
| `value` | numeric | Metric value |
| `unit` | text | Unit label (min, score, count) |
| `notes` | text | Optional notes |
| `recorded_at` | timestamptz | When metric was recorded |

**⚠️ Currently 0 rows** — session completion does not auto-write here.

---

### `user_metrics`

**Purpose:** Snapshot of a user's current metric values.

**Created by:** Not yet automated

**Pages using it:** Progress page (health score, pain score current values)

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key |
| `user_id` | uuid | FK → profiles.id |
| `metric_name` | text | health_score / pain_score |
| `value` | numeric | Current value |

**⚠️ Currently 0 rows** — no write pipeline exists for this table.

---

### `goals`

**Purpose:** User-defined health goals with progress tracking.

**Created by:** `POST /api/progress/goals`

**Updated by:** `PATCH /api/progress/goals/{id}`

**Pages using it:** Progress page

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key |
| `user_id` | uuid | FK → profiles.id |
| `title` | text | Goal name |
| `metric` | enum | breaks / streak_days / pain_score |
| `target_value` | numeric | Numeric goal |
| `current_value` | numeric | Current progress |
| `unit` | text | sessions / days / score |
| `target_date` | date | Goal deadline |
| `status` | enum | active / completed / paused |

---

## Database Triggers

| Trigger | Table | Event | Function | Effect |
|---|---|---|---|---|
| `on_profile_created` | `profiles` | INSERT | `init_user_data()` | Creates `user_settings`, `user_onboarding`, `user_streaks` rows |
| `trg_sessions_updated_at` | `scheduled_sessions` | UPDATE | `set_updated_at()` | Auto-updates `updated_at` timestamp |
| `trg_profiles_updated_at` | `profiles` | UPDATE | `set_updated_at()` | Auto-updates `updated_at` |
| `trg_streaks_updated_at` | `user_streaks` | UPDATE | `set_updated_at()` | Auto-updates `updated_at` |
| `trg_settings_updated_at` | `user_settings` | UPDATE | `set_updated_at()` | Auto-updates `updated_at` |
| `trg_onboarding_updated_at` | `user_onboarding` | UPDATE | `set_updated_at()` | Auto-updates `updated_at` |
| *(all other tables)* | Various | UPDATE | `set_updated_at()` | Auto-updates `updated_at` |

**`init_user_data()` function:**
```sql
BEGIN
  INSERT INTO user_settings   (id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  INSERT INTO user_onboarding (id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  INSERT INTO user_streaks    (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
```

---

## Row-Level Security (RLS)

All tables have **RLS enabled**. Users can only read/write their own rows. The service role (admin client) bypasses RLS for backend operations.

---

## Known Data Gaps

| Gap | Impact |
|---|---|
| `scheduled_sessions` = 0 rows | Dashboard shows empty next_session, today_schedule, recent_activity |
| `progress_logs` = 0 rows | Progress page shows 0 for all chart metrics |
| `user_metrics` = 0 rows | Progress page shows null pain_score and health_score |
| `goals` = 0 rows | Progress page goals section is empty |
| `teams` = 0 rows | Team page shows "No Team" state |
| `exercise_categories` = 0 rows | Exercise library may have no category filters |
| `exercise_media` = 0 rows | Exercise cards show no images or videos |
