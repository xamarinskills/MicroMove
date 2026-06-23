# MicroMove — Production Database Schema
**Supabase (PostgreSQL) · Designed for web + mobile · Multi-tenant · RLS-ready · Payments (Stripe)**

---

## Entity Relationship Overview

```
auth.users (Supabase managed)
    │
    ▼
profiles ──────────────── user_settings
    │                     user_onboarding
    │
    ├──▶ team_members ──▶ teams
    │         └──▶ coach_assignments ──▶ program_assignments
    │
    ├──▶ scheduled_sessions ──▶ session_exercises ──▶ exercises
    │         └──▶ workout_plans                         │
    │                                                    ▼
    ├──▶ progress_logs              exercise_categories  exercise_media
    ├──▶ user_metrics               exercise_tags (join) exercise_restrictions
    ├──▶ goals                      conditions ──▶ user_conditions
    ├──▶ user_conditions
    ├──▶ user_badges ──▶ badges
    │
    └──▶ subscriptions ──▶ subscription_plans
              ├──▶ invoices ──▶ invoice_items
              ├──▶ payment_transactions
              └──▶ payment_methods
```

---

## 1. Extensions & Enums

```sql
-- Required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";     -- For full-text search on exercises

-- ── Enums ──────────────────────────────────────────────────────────────────
CREATE TYPE user_role         AS ENUM ('user', 'coach', 'admin');
CREATE TYPE team_member_role  AS ENUM ('member', 'coach', 'owner');
CREATE TYPE difficulty_level  AS ENUM ('beginner', 'intermediate', 'advanced', 'all_levels');
CREATE TYPE media_type        AS ENUM ('video', 'image', 'gif', 'thumbnail');
CREATE TYPE metric_type       AS ENUM ('weight_kg', 'reps', 'sets', 'duration_sec', 'distance_m', 'mobility_score', 'pain_score', 'custom');
CREATE TYPE session_status    AS ENUM ('scheduled', 'in_progress', 'completed', 'skipped', 'cancelled');
CREATE TYPE goal_status       AS ENUM ('active', 'achieved', 'paused', 'abandoned');
CREATE TYPE condition_severity AS ENUM ('mild', 'moderate', 'severe');
CREATE TYPE recurrence_freq      AS ENUM ('daily', 'weekly', 'monthly', 'custom');
CREATE TYPE onboarding_status    AS ENUM ('not_started', 'in_progress', 'completed');
CREATE TYPE billing_interval     AS ENUM ('month', 'year', 'lifetime');
CREATE TYPE subscription_status  AS ENUM ('trialing', 'active', 'past_due', 'cancelled', 'unpaid', 'paused');
CREATE TYPE invoice_status       AS ENUM ('draft', 'open', 'paid', 'void', 'uncollectible');
CREATE TYPE payment_status       AS ENUM ('pending', 'succeeded', 'failed', 'refunded', 'disputed');
CREATE TYPE payment_method_type  AS ENUM ('card', 'bank_transfer', 'paypal', 'apple_pay', 'google_pay');
CREATE TYPE billing_entity       AS ENUM ('user', 'team');   -- who is billed
```

---

## 2. Profiles & Auth

```sql
-- ── profiles ───────────────────────────────────────────────────────────────
-- Extends auth.users 1-to-1. Created automatically via trigger on signup.
CREATE TABLE profiles (
    id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username        TEXT UNIQUE,
    display_name    TEXT NOT NULL DEFAULT '',
    avatar_url      TEXT,
    bio             TEXT,
    role            user_role NOT NULL DEFAULT 'user',
    plan            TEXT NOT NULL DEFAULT 'free',      -- free | pro | team
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_seen_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_profiles_role     ON profiles(role);
CREATE INDEX idx_profiles_username ON profiles(username);

-- Trigger: auto-create profile on auth.users INSERT
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    INSERT INTO public.profiles (id, display_name)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
    RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Trigger: auto-update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

---

## 3. Teams & Membership

```sql
-- ── teams ──────────────────────────────────────────────────────────────────
CREATE TABLE teams (
    id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name           TEXT NOT NULL,
    slug           TEXT UNIQUE NOT NULL,           -- URL-safe identifier
    description    TEXT,
    avatar_url     TEXT,
    plan           TEXT NOT NULL DEFAULT 'free',
    owner_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    max_members    INTEGER NOT NULL DEFAULT 50,
    metadata       JSONB NOT NULL DEFAULT '{}',    -- custom org fields
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_teams_owner  ON teams(owner_id);
CREATE INDEX idx_teams_slug   ON teams(slug);
CREATE TRIGGER trg_teams_updated_at BEFORE UPDATE ON teams
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── team_members ───────────────────────────────────────────────────────────
CREATE TABLE team_members (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id     UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    role        team_member_role NOT NULL DEFAULT 'member',
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    invited_by  UUID REFERENCES profiles(id),
    UNIQUE (team_id, user_id)
);
CREATE INDEX idx_team_members_team ON team_members(team_id);
CREATE INDEX idx_team_members_user ON team_members(user_id);
```

---

## 4. Exercise Library

```sql
-- ── exercise_categories ────────────────────────────────────────────────────
CREATE TABLE exercise_categories (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        TEXT NOT NULL UNIQUE,
    slug        TEXT NOT NULL UNIQUE,
    icon        TEXT,                         -- emoji or icon key
    description TEXT,
    theme_color TEXT,                         -- Hex accent colour for UI theming (e.g. '#C8F135')
    sort_order  INTEGER NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── exercises ──────────────────────────────────────────────────────────────
CREATE TABLE exercises (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id       UUID NOT NULL REFERENCES exercise_categories(id),
    name              TEXT NOT NULL,
    slug              TEXT NOT NULL UNIQUE,
    description       TEXT,
    instructions      TEXT,                              -- Step-by-step newline-delimited text
    steps_json        JSONB NOT NULL DEFAULT '[]',       -- Structured steps [{order, text}] derived from instructions
    difficulty        difficulty_level NOT NULL DEFAULT 'all_levels',
    duration_sec      INTEGER,                           -- Default timer duration in seconds
    reps_default      INTEGER,
    sets_default      INTEGER,
    muscle_groups     TEXT[] NOT NULL DEFAULT '{}',      -- ['cervical_extensors', 'deep_neck_flexors']
    pain_areas        TEXT[] NOT NULL DEFAULT '{}',      -- Human-readable pain labels ['Tech Neck', 'Headaches']
    equipment         TEXT[] NOT NULL DEFAULT '{}',      -- ['none', 'desk', 'resistance_band']
    is_published      BOOLEAN NOT NULL DEFAULT FALSE,
    is_featured       BOOLEAN NOT NULL DEFAULT FALSE,
    min_plan_required TEXT NOT NULL DEFAULT 'free'       -- Plan gate: 'free' | 'basic' | 'pro' | 'team'
                      CHECK (min_plan_required IN ('free', 'basic', 'pro', 'team')),
    display_order     INTEGER NOT NULL DEFAULT 0,        -- Card sort order within category
    play_count        INTEGER NOT NULL DEFAULT 0,        -- Total times exercise was opened
    metadata          JSONB NOT NULL DEFAULT '{}',       -- cals, met, etc.
    created_by        UUID REFERENCES profiles(id),      -- null = system exercise
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_exercises_category      ON exercises(category_id);
CREATE INDEX idx_exercises_difficulty    ON exercises(difficulty);
CREATE INDEX idx_exercises_published     ON exercises(is_published);
CREATE INDEX idx_exercises_featured      ON exercises(is_featured);
CREATE INDEX idx_exercises_display_order ON exercises(display_order);
CREATE INDEX idx_exercises_plan          ON exercises(min_plan_required);
CREATE INDEX idx_exercises_name_trgm     ON exercises USING GIN (name gin_trgm_ops);
CREATE INDEX idx_exercises_pain_areas    ON exercises USING GIN (pain_areas);
CREATE TRIGGER trg_exercises_updated_at BEFORE UPDATE ON exercises
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── increment_play_count RPC ────────────────────────────────────────────────
-- Atomically increments the play_count on an exercise row.
-- Called fire-and-forget by GET /api/exercises/:id
CREATE OR REPLACE FUNCTION increment_play_count(row_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE exercises SET play_count = play_count + 1 WHERE id = row_id;
END;
$$;

-- ── exercise_tags ──────────────────────────────────────────────────────────
CREATE TABLE tags (
    id    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name  TEXT NOT NULL UNIQUE,
    slug  TEXT NOT NULL UNIQUE
);

CREATE TABLE exercise_tags (
    exercise_id  UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    tag_id       UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (exercise_id, tag_id)
);
CREATE INDEX idx_exercise_tags_tag ON exercise_tags(tag_id);

-- ── exercise_media ─────────────────────────────────────────────────────────
CREATE TABLE exercise_media (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    exercise_id  UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    type         media_type NOT NULL,
    url          TEXT NOT NULL,              -- Supabase Storage URL
    is_primary   BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order   INTEGER NOT NULL DEFAULT 0,
    width_px     INTEGER,
    height_px    INTEGER,
    duration_sec INTEGER,                   -- For video/gif
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_media_exercise ON exercise_media(exercise_id);
CREATE INDEX idx_media_primary  ON exercise_media(exercise_id, is_primary);

-- ── user_favourite_exercises ───────────────────────────────────────────────
-- Join table: user ↔ exercise many-to-many favouriting.
-- Created idempotently via UPSERT in POST /api/exercises/:id/favourite
CREATE TABLE user_favourite_exercises (
    user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    exercise_id  UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, exercise_id)
);
CREATE INDEX idx_fav_ex_user     ON user_favourite_exercises(user_id);
CREATE INDEX idx_fav_ex_exercise ON user_favourite_exercises(exercise_id);

ALTER TABLE user_favourite_exercises ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fav_own"
    ON user_favourite_exercises FOR ALL USING (user_id = auth.uid());
```

---

## 5. Scheduling

```sql
-- ── workout_plans ──────────────────────────────────────────────────────────
-- A named container (e.g. "30-Day Neck Relief Program")
CREATE TABLE workout_plans (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    team_id      UUID REFERENCES teams(id) ON DELETE SET NULL, -- null = personal
    name         TEXT NOT NULL,
    description  TEXT,
    is_active    BOOLEAN NOT NULL DEFAULT TRUE,
    color        TEXT,                            -- hex color for calendar UI
    metadata     JSONB NOT NULL DEFAULT '{}',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_plans_owner ON workout_plans(owner_id);
CREATE INDEX idx_plans_team  ON workout_plans(team_id);
CREATE TRIGGER trg_plans_updated_at BEFORE UPDATE ON workout_plans
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── recurrence_rules ───────────────────────────────────────────────────────
CREATE TABLE recurrence_rules (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    freq          recurrence_freq NOT NULL,
    interval_val  INTEGER NOT NULL DEFAULT 1,  -- every N freq
    days_of_week  INTEGER[] DEFAULT '{}',      -- 0=Sun..6=Sat
    days_of_month INTEGER[] DEFAULT '{}',
    until_date    DATE,
    max_count     INTEGER,                     -- max occurrences
    rrule_raw     TEXT                         -- iCal RRULE string (optional)
);

-- ── scheduled_sessions ─────────────────────────────────────────────────────
CREATE TABLE scheduled_sessions (
    id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    plan_id          UUID REFERENCES workout_plans(id) ON DELETE SET NULL,
    recurrence_id    UUID REFERENCES recurrence_rules(id) ON DELETE SET NULL,
    title            TEXT NOT NULL,
    notes            TEXT,
    scheduled_at     TIMESTAMPTZ NOT NULL,
    duration_min     INTEGER,
    status           session_status NOT NULL DEFAULT 'scheduled',
    completed_at     TIMESTAMPTZ,
    skipped_reason   TEXT,
    mood_before      INTEGER CHECK (mood_before BETWEEN 1 AND 5),
    mood_after       INTEGER CHECK (mood_after  BETWEEN 1 AND 5),
    metadata         JSONB NOT NULL DEFAULT '{}',
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_sessions_user        ON scheduled_sessions(user_id);
CREATE INDEX idx_sessions_scheduled   ON scheduled_sessions(user_id, scheduled_at DESC);
CREATE INDEX idx_sessions_status      ON scheduled_sessions(user_id, status);
CREATE TRIGGER trg_sessions_updated_at BEFORE UPDATE ON scheduled_sessions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── session_exercises ──────────────────────────────────────────────────────
CREATE TABLE session_exercises (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id   UUID NOT NULL REFERENCES scheduled_sessions(id) ON DELETE CASCADE,
    exercise_id  UUID NOT NULL REFERENCES exercises(id),
    sort_order   INTEGER NOT NULL DEFAULT 0,
    reps         INTEGER,
    sets         INTEGER,
    duration_sec INTEGER,
    weight_kg    NUMERIC(6,2),
    rest_sec     INTEGER,
    completed    BOOLEAN NOT NULL DEFAULT FALSE,
    notes        TEXT,
    actual_reps  INTEGER,         -- what they actually did
    actual_sets  INTEGER,
    actual_dur   INTEGER,
    metadata     JSONB NOT NULL DEFAULT '{}'
);
CREATE INDEX idx_se_session  ON session_exercises(session_id);
CREATE INDEX idx_se_exercise ON session_exercises(exercise_id);
```

---

## 6. Progress Tracking

```sql
-- ── goals ──────────────────────────────────────────────────────────────────
CREATE TABLE goals (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title         TEXT NOT NULL,
    description   TEXT,
    metric        metric_type NOT NULL,
    target_value  NUMERIC NOT NULL,
    current_value NUMERIC NOT NULL DEFAULT 0,
    unit          TEXT,                          -- 'kg', 'reps', 'min', etc.
    status        goal_status NOT NULL DEFAULT 'active',
    target_date   DATE,
    achieved_at   TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_goals_user   ON goals(user_id);
CREATE INDEX idx_goals_status ON goals(user_id, status);
CREATE TRIGGER trg_goals_updated_at BEFORE UPDATE ON goals
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── progress_logs ──────────────────────────────────────────────────────────
-- Time-series table — append-only, never UPDATE
CREATE TABLE progress_logs (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    session_id    UUID REFERENCES scheduled_sessions(id) ON DELETE SET NULL,
    goal_id       UUID REFERENCES goals(id) ON DELETE SET NULL,
    exercise_id   UUID REFERENCES exercises(id) ON DELETE SET NULL,
    metric        metric_type NOT NULL,
    value         NUMERIC NOT NULL,
    unit          TEXT,
    notes         TEXT,
    recorded_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
    -- No updated_at — this table is immutable
);
CREATE INDEX idx_logs_user        ON progress_logs(user_id, recorded_at DESC);
CREATE INDEX idx_logs_metric      ON progress_logs(user_id, metric, recorded_at DESC);
CREATE INDEX idx_logs_session     ON progress_logs(session_id);
CREATE INDEX idx_logs_exercise    ON progress_logs(exercise_id);

-- ── user_metrics (current snapshot) ───────────────────────────────────────
-- Mutable latest-value per metric (for dashboard widgets)
CREATE TABLE user_metrics (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    metric       metric_type NOT NULL,
    value        NUMERIC NOT NULL,
    unit         TEXT,
    recorded_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, metric)
);
CREATE INDEX idx_umetrics_user ON user_metrics(user_id);
CREATE TRIGGER trg_umetrics_updated_at BEFORE UPDATE ON user_metrics
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

---

## 7. Pain Conditions

```sql
-- ── conditions (master list) ───────────────────────────────────────────────
CREATE TABLE conditions (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name         TEXT NOT NULL UNIQUE,
    slug         TEXT NOT NULL UNIQUE,
    description  TEXT,
    body_region  TEXT,          -- 'neck', 'lower_back', 'wrist', etc.
    icon         TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── user_conditions ────────────────────────────────────────────────────────
CREATE TABLE user_conditions (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    condition_id UUID NOT NULL REFERENCES conditions(id),
    severity     condition_severity,
    onset_date   DATE,
    notes        TEXT,
    is_active    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, condition_id)
);
CREATE INDEX idx_user_conditions_user ON user_conditions(user_id);
CREATE TRIGGER trg_ucond_updated_at BEFORE UPDATE ON user_conditions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── exercise_restrictions ──────────────────────────────────────────────────
-- Which exercises to avoid for a given condition
CREATE TABLE exercise_restrictions (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    exercise_id   UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    condition_id  UUID NOT NULL REFERENCES conditions(id) ON DELETE CASCADE,
    reason        TEXT,
    severity      condition_severity,          -- min severity that triggers block
    is_blocked    BOOLEAN NOT NULL DEFAULT TRUE, -- false = "use with caution"
    UNIQUE (exercise_id, condition_id)
);
CREATE INDEX idx_restrictions_condition ON exercise_restrictions(condition_id);
```

---

## 8. Gamification

```sql
-- ── badges (master catalog) ────────────────────────────────────────────────
CREATE TABLE badges (
    id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name             TEXT NOT NULL UNIQUE,
    slug             TEXT NOT NULL UNIQUE,
    description      TEXT,
    icon_url         TEXT,
    category         TEXT,                     -- 'streak', 'milestone', 'special'
    condition_type   TEXT NOT NULL,            -- 'session_count', 'streak_days', 'custom'
    condition_value  INTEGER,                  -- e.g. 10 sessions, 7-day streak
    condition_json   JSONB NOT NULL DEFAULT '{}', -- complex conditions
    points           INTEGER NOT NULL DEFAULT 0,
    is_secret        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_badges_category ON badges(category);

-- ── user_badges ────────────────────────────────────────────────────────────
CREATE TABLE user_badges (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    badge_id    UUID NOT NULL REFERENCES badges(id),
    earned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    trigger_ref UUID,                          -- session/log that triggered it
    notified    BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (user_id, badge_id)
);
CREATE INDEX idx_user_badges_user    ON user_badges(user_id);
CREATE INDEX idx_user_badges_earned  ON user_badges(user_id, earned_at DESC);
CREATE INDEX idx_user_badges_notify  ON user_badges(user_id, notified) WHERE notified = FALSE;

-- ── streaks ────────────────────────────────────────────────────────────────
CREATE TABLE user_streaks (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
    current_streak  INTEGER NOT NULL DEFAULT 0,
    longest_streak  INTEGER NOT NULL DEFAULT 0,
    last_active_date DATE,
    total_sessions  INTEGER NOT NULL DEFAULT 0,
    total_points    INTEGER NOT NULL DEFAULT 0,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_streaks_updated_at BEFORE UPDATE ON user_streaks
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

---

## 9. Coaching & Admin

```sql
-- ── program_templates ──────────────────────────────────────────────────────
CREATE TABLE program_templates (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_by    UUID NOT NULL REFERENCES profiles(id),
    team_id       UUID REFERENCES teams(id) ON DELETE SET NULL,
    name          TEXT NOT NULL,
    description   TEXT,
    duration_weeks INTEGER,
    difficulty    difficulty_level NOT NULL DEFAULT 'all_levels',
    tags          TEXT[] DEFAULT '{}',
    is_public     BOOLEAN NOT NULL DEFAULT FALSE,
    metadata      JSONB NOT NULL DEFAULT '{}',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_templates_creator ON program_templates(created_by);
CREATE INDEX idx_templates_team    ON program_templates(team_id);
CREATE TRIGGER trg_templates_updated_at BEFORE UPDATE ON program_templates
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── program_template_sessions ──────────────────────────────────────────────
CREATE TABLE program_template_sessions (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id  UUID NOT NULL REFERENCES program_templates(id) ON DELETE CASCADE,
    week_number  INTEGER NOT NULL DEFAULT 1,
    day_of_week  INTEGER NOT NULL DEFAULT 1 CHECK (day_of_week BETWEEN 1 AND 7),
    title        TEXT NOT NULL,
    duration_min INTEGER,
    sort_order   INTEGER NOT NULL DEFAULT 0,
    exercises    JSONB NOT NULL DEFAULT '[]' -- [{exercise_id, reps, sets, …}]
);
CREATE INDEX idx_tpl_sessions_template ON program_template_sessions(template_id);

-- ── coach_assignments ──────────────────────────────────────────────────────
CREATE TABLE coach_assignments (
    id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    coach_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    team_id    UUID REFERENCES teams(id) ON DELETE SET NULL,
    notes      TEXT,
    is_active  BOOLEAN NOT NULL DEFAULT TRUE,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at   TIMESTAMPTZ,
    UNIQUE (coach_id, user_id)
);
CREATE INDEX idx_coach_assign_coach ON coach_assignments(coach_id);
CREATE INDEX idx_coach_assign_user  ON coach_assignments(user_id);

-- ── program_assignments ────────────────────────────────────────────────────
CREATE TABLE program_assignments (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id  UUID NOT NULL REFERENCES program_templates(id),
    user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    assigned_by  UUID NOT NULL REFERENCES profiles(id),
    start_date   DATE NOT NULL,
    end_date     DATE,
    is_active    BOOLEAN NOT NULL DEFAULT TRUE,
    progress_pct INTEGER NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_prog_assign_user     ON program_assignments(user_id);
CREATE INDEX idx_prog_assign_template ON program_assignments(template_id);
CREATE TRIGGER trg_prog_assign_updated_at BEFORE UPDATE ON program_assignments
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

---

## 10. Onboarding & Settings

```sql
-- ── user_onboarding ────────────────────────────────────────────────────────
CREATE TABLE user_onboarding (
    id              UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    status          onboarding_status NOT NULL DEFAULT 'not_started',
    step_reached    INTEGER NOT NULL DEFAULT 0,
    -- Intake data (structured for querying)
    fitness_level   difficulty_level,
    primary_goals   TEXT[] DEFAULT '{}',         -- ['posture','pain_relief','mobility']
    work_setup      TEXT,                         -- 'desk','standing','hybrid'
    hours_at_desk   NUMERIC(4,1),
    breaks_per_day  INTEGER,
    -- Stored as JSONB for flexibility on remaining fields
    answers         JSONB NOT NULL DEFAULT '{}',
    completed_at    TIMESTAMPTZ,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_onboarding_updated_at BEFORE UPDATE ON user_onboarding
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── user_settings ──────────────────────────────────────────────────────────
CREATE TABLE user_settings (
    id                  UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    -- Notifications
    notif_breaks        BOOLEAN NOT NULL DEFAULT TRUE,
    notif_reminders     BOOLEAN NOT NULL DEFAULT TRUE,
    notif_achievements  BOOLEAN NOT NULL DEFAULT TRUE,
    notif_coach_msgs    BOOLEAN NOT NULL DEFAULT TRUE,
    notif_quiet_start   TIME,                       -- e.g. 22:00
    notif_quiet_end     TIME,                       -- e.g. 07:00
    -- Schedule
    work_start          TIME,
    work_end            TIME,
    break_interval_min  INTEGER NOT NULL DEFAULT 60,
    break_duration_min  INTEGER NOT NULL DEFAULT 5,
    -- Appearance
    theme               TEXT NOT NULL DEFAULT 'dark',
    accent_color        TEXT NOT NULL DEFAULT '#C8F135',
    font_size           TEXT NOT NULL DEFAULT 'medium',
    -- Accessibility
    reduce_motion       BOOLEAN NOT NULL DEFAULT FALSE,
    high_contrast       BOOLEAN NOT NULL DEFAULT FALSE,
    -- Privacy
    analytics_enabled   BOOLEAN NOT NULL DEFAULT TRUE,
    profile_public      BOOLEAN NOT NULL DEFAULT FALSE,
    -- Flexible overflow — anything not structured above
    preferences         JSONB NOT NULL DEFAULT '{}',
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_settings_updated_at BEFORE UPDATE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── notification_preferences ──────────────────────────────────────────────────
CREATE TABLE notification_preferences (
    user_id             UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    email_breaks        BOOLEAN NOT NULL DEFAULT TRUE,
    email_streaks       BOOLEAN NOT NULL DEFAULT TRUE,
    email_reports       BOOLEAN NOT NULL DEFAULT TRUE,
    push_breaks         BOOLEAN NOT NULL DEFAULT TRUE,
    push_streaks        BOOLEAN NOT NULL DEFAULT TRUE,
    push_badges         BOOLEAN NOT NULL DEFAULT TRUE,
    push_hydration      BOOLEAN NOT NULL DEFAULT TRUE,
    quiet_hours_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    quiet_hours_start   TIME NOT NULL DEFAULT '22:00'::TIME,
    quiet_hours_end     TIME NOT NULL DEFAULT '07:00'::TIME,
    mute_weekends       BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_notification_prefs_updated_at BEFORE UPDATE ON notification_preferences
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

---

## 11. Payments & Billing

> [!NOTE]
> Stripe-compatible design. **Never store raw card numbers.** All sensitive data lives in Stripe — we store only tokens/IDs and derived metadata.

```sql
-- ── subscription_plans (product catalog) ───────────────────────────────────
CREATE TABLE subscription_plans (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name              TEXT NOT NULL,                       -- 'Pro Monthly', 'Team Annual'
    slug              TEXT NOT NULL UNIQUE,                -- 'pro_monthly'
    description       TEXT,
    interval          billing_interval NOT NULL,
    price_cents       INTEGER NOT NULL,                    -- in smallest currency unit
    currency          CHAR(3) NOT NULL DEFAULT 'usd',
    trial_days        INTEGER NOT NULL DEFAULT 0,
    max_team_members  INTEGER,                             -- null = unlimited
    features          TEXT[] NOT NULL DEFAULT '{}',        -- ['unlimited_exercises','coach_access']
    is_active         BOOLEAN NOT NULL DEFAULT TRUE,
    is_public         BOOLEAN NOT NULL DEFAULT TRUE,       -- hidden plans for grandfathered users
    stripe_price_id   TEXT UNIQUE,                        -- Stripe Price ID: price_xxx
    metadata          JSONB NOT NULL DEFAULT '{}',
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_plans_active ON subscription_plans(is_active);
CREATE TRIGGER trg_sub_plans_updated_at BEFORE UPDATE ON subscription_plans
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── coupons ─────────────────────────────────────────────────────────────────
CREATE TABLE coupons (
    id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code             TEXT NOT NULL UNIQUE,
    description      TEXT,
    discount_pct     NUMERIC(5,2),                        -- 20.00 = 20% off
    discount_cents   INTEGER,                             -- flat discount (mutually exclusive)
    max_redemptions  INTEGER,                             -- null = unlimited
    redemptions      INTEGER NOT NULL DEFAULT 0,
    valid_from       TIMESTAMPTZ,
    valid_until      TIMESTAMPTZ,
    stripe_coupon_id TEXT UNIQUE,
    is_active        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_coupons_code   ON coupons(code);
CREATE INDEX idx_coupons_active ON coupons(is_active, valid_until);

-- ── payment_methods ─────────────────────────────────────────────────────────
CREATE TABLE payment_methods (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID REFERENCES profiles(id) ON DELETE CASCADE,
    team_id             UUID REFERENCES teams(id) ON DELETE CASCADE,  -- team billing
    type                payment_method_type NOT NULL,
    is_default          BOOLEAN NOT NULL DEFAULT FALSE,
    -- Card display fields (safe, non-sensitive)
    card_brand          TEXT,                            -- 'visa', 'mastercard', 'amex'
    card_last4          CHAR(4),
    card_exp_month      SMALLINT,
    card_exp_year       SMALLINT,
    -- Stripe token (never the raw card number)
    stripe_pm_id        TEXT UNIQUE NOT NULL,            -- pm_xxx
    stripe_customer_id  TEXT,                            -- cus_xxx
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_pm_owner CHECK (
        (user_id IS NOT NULL AND team_id IS NULL) OR
        (user_id IS NULL AND team_id IS NOT NULL)
    )
);
CREATE INDEX idx_pm_user    ON payment_methods(user_id);
CREATE INDEX idx_pm_team    ON payment_methods(team_id);
CREATE INDEX idx_pm_default ON payment_methods(user_id, is_default) WHERE is_default = TRUE;
CREATE TRIGGER trg_pm_updated_at BEFORE UPDATE ON payment_methods
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── subscriptions ────────────────────────────────────────────────────────────
CREATE TABLE subscriptions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    -- Billing entity: exactly ONE of user_id / team_id must be set
    user_id             UUID REFERENCES profiles(id) ON DELETE CASCADE,
    team_id             UUID REFERENCES teams(id) ON DELETE CASCADE,
    plan_id             UUID NOT NULL REFERENCES subscription_plans(id),
    coupon_id           UUID REFERENCES coupons(id),
    payment_method_id   UUID REFERENCES payment_methods(id) ON DELETE SET NULL,
    status              subscription_status NOT NULL DEFAULT 'trialing',
    current_period_start TIMESTAMPTZ NOT NULL,
    current_period_end   TIMESTAMPTZ NOT NULL,
    trial_end           TIMESTAMPTZ,
    cancel_at           TIMESTAMPTZ,                     -- scheduled cancellation
    cancelled_at        TIMESTAMPTZ,                     -- actual cancellation
    cancel_reason       TEXT,
    -- Stripe references
    stripe_sub_id       TEXT UNIQUE,                     -- sub_xxx
    stripe_customer_id  TEXT,                            -- cus_xxx
    metadata            JSONB NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_sub_owner CHECK (
        (user_id IS NOT NULL AND team_id IS NULL) OR
        (user_id IS NULL AND team_id IS NOT NULL)
    )
);
CREATE INDEX idx_sub_user    ON subscriptions(user_id);
CREATE INDEX idx_sub_team    ON subscriptions(team_id);
CREATE INDEX idx_sub_status  ON subscriptions(status);
CREATE INDEX idx_sub_period  ON subscriptions(current_period_end);
CREATE INDEX idx_sub_stripe  ON subscriptions(stripe_sub_id);
CREATE TRIGGER trg_subscriptions_updated_at BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── invoices ─────────────────────────────────────────────────────────────────
CREATE TABLE invoices (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subscription_id   UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
    user_id           UUID REFERENCES profiles(id) ON DELETE SET NULL,
    team_id           UUID REFERENCES teams(id) ON DELETE SET NULL,
    status            invoice_status NOT NULL DEFAULT 'draft',
    number            TEXT,                               -- Human-readable: INV-2024-001
    currency          CHAR(3) NOT NULL DEFAULT 'usd',
    subtotal_cents    INTEGER NOT NULL DEFAULT 0,
    discount_cents    INTEGER NOT NULL DEFAULT 0,
    tax_cents         INTEGER NOT NULL DEFAULT 0,
    total_cents       INTEGER NOT NULL DEFAULT 0,
    amount_paid_cents INTEGER NOT NULL DEFAULT 0,
    amount_due_cents  INTEGER NOT NULL DEFAULT 0,
    period_start      TIMESTAMPTZ,
    period_end        TIMESTAMPTZ,
    due_date          DATE,
    paid_at           TIMESTAMPTZ,
    -- Stripe references
    stripe_invoice_id TEXT UNIQUE,                       -- in_xxx
    hosted_invoice_url TEXT,                             -- Stripe-hosted PDF link
    invoice_pdf_url   TEXT,
    metadata          JSONB NOT NULL DEFAULT '{}',
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_inv_user       ON invoices(user_id, created_at DESC);
CREATE INDEX idx_inv_team       ON invoices(team_id, created_at DESC);
CREATE INDEX idx_inv_sub        ON invoices(subscription_id);
CREATE INDEX idx_inv_status     ON invoices(status);
CREATE INDEX idx_inv_stripe     ON invoices(stripe_invoice_id);
CREATE TRIGGER trg_invoices_updated_at BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── invoice_items ────────────────────────────────────────────────────────────
CREATE TABLE invoice_items (
    id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id     UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    description    TEXT NOT NULL,
    quantity       INTEGER NOT NULL DEFAULT 1,
    unit_cents     INTEGER NOT NULL,
    total_cents    INTEGER NOT NULL,
    period_start   TIMESTAMPTZ,
    period_end     TIMESTAMPTZ,
    metadata       JSONB NOT NULL DEFAULT '{}'
);
CREATE INDEX idx_inv_items_invoice ON invoice_items(invoice_id);

-- ── payment_transactions ─────────────────────────────────────────────────────
-- Append-only ledger. Never UPDATE rows — add correction entries instead.
CREATE TABLE payment_transactions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id          UUID REFERENCES invoices(id) ON DELETE SET NULL,
    subscription_id     UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
    user_id             UUID REFERENCES profiles(id) ON DELETE SET NULL,
    team_id             UUID REFERENCES teams(id) ON DELETE SET NULL,
    payment_method_id   UUID REFERENCES payment_methods(id) ON DELETE SET NULL,
    status              payment_status NOT NULL,
    amount_cents        INTEGER NOT NULL,
    currency            CHAR(3) NOT NULL DEFAULT 'usd',
    failure_reason      TEXT,                            -- Stripe decline code
    refunded_cents      INTEGER NOT NULL DEFAULT 0,
    -- Stripe references
    stripe_charge_id    TEXT UNIQUE,                     -- ch_xxx
    stripe_pi_id        TEXT UNIQUE,                     -- pi_xxx (PaymentIntent)
    stripe_refund_id    TEXT,                            -- re_xxx
    -- Raw Stripe webhook payload for audit trail
    stripe_event_data   JSONB NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()  -- Never update this row
);
CREATE INDEX idx_txn_user       ON payment_transactions(user_id, created_at DESC);
CREATE INDEX idx_txn_team       ON payment_transactions(team_id, created_at DESC);
CREATE INDEX idx_txn_invoice    ON payment_transactions(invoice_id);
CREATE INDEX idx_txn_status     ON payment_transactions(status);
CREATE INDEX idx_txn_stripe_pi  ON payment_transactions(stripe_pi_id);
```

---

## 12. Row Level Security (RLS) Policies

> [!IMPORTANT]
> Enable RLS on every table. The policies below follow the principle of least privilege.

```sql
-- ══ Helper: shorthand for current user's UUID ═══════════════════════════════
-- auth.uid() is the Supabase built-in. Use in all policies.

-- ══ Enable RLS on ALL tables ════════════════════════════════════════════════
ALTER TABLE profiles               ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members           ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises              ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_categories    ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_tags          ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_media         ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_restrictions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_plans          ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_sessions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_exercises      ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_logs          ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_metrics           ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE conditions             ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_conditions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges            ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_streaks           ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_templates      ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_assignments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE coach_assignments      ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_onboarding        ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
-- Payment tables
ALTER TABLE subscription_plans     ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons                ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods        ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices               ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items          ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions   ENABLE ROW LEVEL SECURITY;

-- ══ PROFILES ════════════════════════════════════════════════════════════════
CREATE POLICY "profiles_select_own"
    ON profiles FOR SELECT USING (id = auth.uid());

CREATE POLICY "profiles_select_coach"
    ON profiles FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM coach_assignments ca
            WHERE ca.user_id = profiles.id
            AND ca.coach_id = auth.uid()
            AND ca.is_active = TRUE
        )
    );

CREATE POLICY "profiles_update_own"
    ON profiles FOR UPDATE USING (id = auth.uid());

-- ══ TEAMS ═══════════════════════════════════════════════════════════════════
CREATE POLICY "teams_select_member"
    ON teams FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM team_members tm
            WHERE tm.team_id = teams.id AND tm.user_id = auth.uid()
        )
    );

CREATE POLICY "teams_insert_any_authed"
    ON teams FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "teams_update_owner"
    ON teams FOR UPDATE USING (owner_id = auth.uid());

-- ══ TEAM MEMBERS ════════════════════════════════════════════════════════════
CREATE POLICY "team_members_select"
    ON team_members FOR SELECT USING (
        user_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM team_members me
            WHERE me.team_id = team_members.team_id
            AND me.user_id = auth.uid()
        )
    );

CREATE POLICY "team_members_manage_owner"
    ON team_members FOR ALL USING (
        EXISTS (
            SELECT 1 FROM teams t
            WHERE t.id = team_members.team_id AND t.owner_id = auth.uid()
        )
    );

-- ══ EXERCISES (public read, admin write) ════════════════════════════════════
CREATE POLICY "exercises_select_published"
    ON exercises FOR SELECT USING (is_published = TRUE);

CREATE POLICY "exercises_all_admin"
    ON exercises FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
    );

-- ══ READ-ONLY PUBLIC TABLES ═════════════════════════════════════════════════
CREATE POLICY "categories_public"  ON exercise_categories  FOR SELECT USING (TRUE);
CREATE POLICY "conditions_public"  ON conditions           FOR SELECT USING (TRUE);
CREATE POLICY "badges_public"      ON badges               FOR SELECT USING (TRUE);
CREATE POLICY "tags_public"        ON tags                 FOR SELECT USING (TRUE);

-- ══ USER-OWNED DATA (own-only pattern) ══════════════════════════════════════
-- Apply this pattern to: scheduled_sessions, progress_logs, user_metrics,
--   goals, user_conditions, user_badges, user_streaks, user_onboarding, user_settings

CREATE POLICY "sessions_own"
    ON scheduled_sessions FOR ALL USING (user_id = auth.uid());

CREATE POLICY "sessions_coach_view"
    ON scheduled_sessions FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM coach_assignments ca
            WHERE ca.user_id = scheduled_sessions.user_id
            AND ca.coach_id = auth.uid()
            AND ca.is_active = TRUE
        )
    );

CREATE POLICY "session_exercises_own"
    ON session_exercises FOR ALL USING (
        EXISTS (
            SELECT 1 FROM scheduled_sessions ss
            WHERE ss.id = session_exercises.session_id
            AND ss.user_id = auth.uid()
        )
    );

CREATE POLICY "progress_logs_own"      ON progress_logs     FOR ALL USING (user_id = auth.uid());
CREATE POLICY "user_metrics_own"       ON user_metrics      FOR ALL USING (user_id = auth.uid());
CREATE POLICY "goals_own"              ON goals             FOR ALL USING (user_id = auth.uid());
CREATE POLICY "user_conditions_own"    ON user_conditions   FOR ALL USING (user_id = auth.uid());
CREATE POLICY "user_badges_own"        ON user_badges       FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "user_streaks_own"       ON user_streaks      FOR ALL USING (user_id = auth.uid());
CREATE POLICY "onboarding_own"         ON user_onboarding   FOR ALL USING (id = auth.uid());
CREATE POLICY "settings_own"           ON user_settings     FOR ALL USING (id = auth.uid());
CREATE POLICY "notification_preferences_own" ON notification_preferences FOR ALL USING (user_id = auth.uid());
CREATE POLICY "workout_plans_own"      ON workout_plans     FOR ALL USING (owner_id = auth.uid());

-- ══ COACHING ════════════════════════════════════════════════════════════════
CREATE POLICY "coach_assign_own"
    ON coach_assignments FOR SELECT USING (
        coach_id = auth.uid() OR user_id = auth.uid()
    );

CREATE POLICY "prog_assign_own"
    ON program_assignments FOR SELECT USING (
        user_id = auth.uid() OR assigned_by = auth.uid()
    );

CREATE POLICY "program_templates_public"
    ON program_templates FOR SELECT USING (is_public = TRUE);

CREATE POLICY "program_templates_own"
    ON program_templates FOR ALL USING (created_by = auth.uid());

-- ══ PAYMENTS ════════════════════════════════════════════════════════════════
-- Subscription plans: public read (so pricing page works unauthenticated)
CREATE POLICY "sub_plans_public"
    ON subscription_plans FOR SELECT USING (is_active = TRUE AND is_public = TRUE);

-- Coupons: users can look up a coupon by code (validation only)
CREATE POLICY "coupons_lookup"
    ON coupons FOR SELECT USING (is_active = TRUE);

-- Payment methods: owner only
CREATE POLICY "pm_own"
    ON payment_methods FOR ALL USING (
        user_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM team_members tm
            WHERE tm.team_id = payment_methods.team_id
            AND tm.user_id = auth.uid()
            AND tm.role IN ('owner', 'coach')
        )
    );

-- Subscriptions: owner + team owner
CREATE POLICY "sub_own"
    ON subscriptions FOR SELECT USING (
        user_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM team_members tm
            WHERE tm.team_id = subscriptions.team_id
            AND tm.user_id = auth.uid()
            AND tm.role IN ('owner', 'coach')
        )
    );

-- Invoices: users can see their own and team invoices if owner/coach
CREATE POLICY "invoices_own"
    ON invoices FOR SELECT USING (
        user_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM team_members tm
            WHERE tm.team_id = invoices.team_id
            AND tm.user_id = auth.uid()
            AND tm.role IN ('owner', 'coach')
        )
    );

-- Invoice items: visible if user can see the parent invoice
CREATE POLICY "invoice_items_own"
    ON invoice_items FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM invoices i
            WHERE i.id = invoice_items.invoice_id
            AND (i.user_id = auth.uid()
                 OR EXISTS (
                     SELECT 1 FROM team_members tm
                     WHERE tm.team_id = i.team_id
                     AND tm.user_id = auth.uid()
                     AND tm.role IN ('owner', 'coach')
                 )
            )
        )
    );

-- Transactions: append-only ledger — users read only, no client writes
CREATE POLICY "txn_own_read"
    ON payment_transactions FOR SELECT USING (
        user_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM team_members tm
            WHERE tm.team_id = payment_transactions.team_id
            AND tm.user_id = auth.uid()
            AND tm.role IN ('owner', 'coach')
        )
    );
-- Transactions are written ONLY via service_role (Edge Function / webhook handler)
-- Never allow client INSERT/UPDATE/DELETE on payment_transactions
```

---

## 13. Realtime Subscriptions

Enable Supabase Realtime on tables that clients need live updates on:

```sql
-- In Supabase dashboard or via API:
ALTER PUBLICATION supabase_realtime ADD TABLE scheduled_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE progress_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE user_badges;
ALTER PUBLICATION supabase_realtime ADD TABLE user_streaks;
ALTER PUBLICATION supabase_realtime ADD TABLE coach_assignments;
-- Payment updates (subscription status changes, invoice paid)
ALTER PUBLICATION supabase_realtime ADD TABLE subscriptions;
ALTER PUBLICATION supabase_realtime ADD TABLE invoices;
```

> Client subscription (JS):
> ```js
> supabase.channel('my-sessions')
>   .on('postgres_changes', { event: '*', schema: 'public', table: 'scheduled_sessions',
>       filter: `user_id=eq.${userId}` }, payload => handleChange(payload))
>   .subscribe();
> ```

---

## 14. Scalability & Future-Proofing Notes

| Concern | Decision | Rationale |
|---------|----------|-----------|
| **UUIDs** | `uuid_generate_v4()` | No sequential ID enumeration, cross-system safe |
| **Time-series logs** | Append-only `progress_logs` | Never UPDATE improves write concurrency; partition by month at scale |
| **JSONB fields** | `metadata`, `preferences`, `answers` | Flex escape hatch without schema migrations |
| **Muscle groups / equipment** | `TEXT[]` | Faster than join table for small bounded sets; GIN-indexable |
| **Indexes on FK + filter** | All FKs indexed | Supabase doesn't auto-index FKs |
| **Full-text** | `pg_trgm` on exercise name | Powers instant search on the exercise library |
| **Streaks denormalized** | `user_streaks` separate table | Avoids aggregating `progress_logs` on every dashboard load |
| **Partitioning** | `progress_logs` → partition by `recorded_at` year | Add at ~1M rows per user-year |
| **Archival** | Add `archived_at` to sessions/plans | Soft-delete pattern; never hard-delete user data |
| **Multi-region** | All timestamps `TIMESTAMPTZ` | Timezone-aware; safe for global replicas |
| **Webhooks** | Edge Functions triggered by DB webhooks | Badge awarding, coach notifications, analytics events |

| **Payments ledger** | Append-only `payment_transactions` | Same pattern as `progress_logs` — immutable audit trail |
| **Multi-currency** | `currency CHAR(3)` on all money tables | ISO 4217; never assume USD |
| **Stripe webhook handler** | Edge Function with `service_role` key | Processes events: `invoice.paid`, `customer.subscription.updated`, etc. |

---

## 15. Auto-Init Triggers (Applied to New Users)

```sql
-- When a new profile is created, initialise companion rows
CREATE OR REPLACE FUNCTION init_user_data()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    INSERT INTO user_settings   (id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
    INSERT INTO user_onboarding (id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
    INSERT INTO user_streaks    (id, user_id) VALUES (NEW.id, NEW.id) ON CONFLICT DO NOTHING;
    INSERT INTO notification_preferences (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
    RETURN NEW;
END;
$$;
CREATE TRIGGER on_profile_created
    AFTER INSERT ON profiles
    FOR EACH ROW EXECUTE FUNCTION init_user_data();
```

---

## 16. Table Count Summary

| Module | Tables |
|--------|--------|
| Auth & Profiles | `profiles` |
| Teams | `teams`, `team_members` |
| Exercises | `exercise_categories`, `exercises`, `tags`, `exercise_tags`, `exercise_media`, `exercise_restrictions` |
| Scheduling | `recurrence_rules`, `workout_plans`, `scheduled_sessions`, `session_exercises` |
| Progress | `progress_logs`, `user_metrics`, `goals` |
| Pain Conditions | `conditions`, `user_conditions` |
| Gamification | `badges`, `user_badges`, `user_streaks` |
| Coaching | `program_templates`, `program_template_sessions`, `coach_assignments`, `program_assignments` |
| Onboarding | `user_onboarding` |
| Settings | `user_settings`, `notification_preferences` |
| **Payments** | `subscription_plans`, `coupons`, `payment_methods`, `subscriptions`, `invoices`, `invoice_items`, `payment_transactions` |
| **Total** | **36 tables** |
