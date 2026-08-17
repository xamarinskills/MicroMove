-- migration_v2_dashboard_phase2.sql
-- Database Migrations for MicroMove V2 Dashboard Phase 2

-- ── 1. Hydration System ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.hydration_goals (
    user_id        UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    daily_goal_ml  INTEGER NOT NULL DEFAULT 2000,   -- 2L default
    glass_size_ml  INTEGER NOT NULL DEFAULT 250,    -- 250ml per glass
    reminder_times TIME[] NOT NULL DEFAULT '{}',
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.hydration_logs (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount_ml    INTEGER NOT NULL DEFAULT 250,
    source       TEXT NOT NULL DEFAULT 'manual',  -- 'manual' | 'wearable'
    logged_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes        TEXT
);
CREATE INDEX IF NOT EXISTS idx_hydration_user_date ON public.hydration_logs(user_id, logged_at DESC);

CREATE TABLE IF NOT EXISTS public.hydration_daily_summary (
    user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    date          DATE NOT NULL DEFAULT CURRENT_DATE,
    total_ml      INTEGER NOT NULL DEFAULT 0,
    glasses_count INTEGER NOT NULL DEFAULT 0,
    goal_met      BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (user_id, date)
);

-- RLS
ALTER TABLE public.hydration_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hydration_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hydration_daily_summary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hydration_own" ON public.hydration_goals FOR ALL USING (user_id = auth.uid());
CREATE POLICY "hydration_logs_own" ON public.hydration_logs FOR ALL USING (user_id = auth.uid());
CREATE POLICY "hydration_summary_own" ON public.hydration_daily_summary FOR ALL USING (user_id = auth.uid());

-- Trigger: Automatically update daily hydration summaries on log change
CREATE OR REPLACE FUNCTION public.update_hydration_daily_summary()
RETURNS TRIGGER AS $$
DECLARE
    log_user_id UUID;
    log_time TIMESTAMPTZ;
    log_date DATE;
    tz TEXT;
    total_ml_val INTEGER;
    goal_ml INTEGER;
    g_size INTEGER;
BEGIN
    IF (TG_OP = 'DELETE') THEN
        log_user_id := OLD.user_id;
        log_time := OLD.logged_at;
    ELSE
        log_user_id := NEW.user_id;
        log_time := NEW.logged_at;
    END IF;

    -- Get user timezone and goal
    SELECT COALESCE(timezone, 'America/New_York') INTO tz
    FROM public.profiles
    WHERE id = log_user_id;

    SELECT daily_goal_ml, glass_size_ml INTO goal_ml, g_size
    FROM public.hydration_goals
    WHERE user_id = log_user_id;

    IF NOT FOUND THEN
        goal_ml := 2000;
        g_size := 250;
    END IF;

    -- Convert log_time to user's local date
    log_date := (log_time AT TIME ZONE tz)::DATE;

    -- Calculate total for that local date
    SELECT COALESCE(SUM(amount_ml), 0) INTO total_ml_val
    FROM public.hydration_logs
    WHERE user_id = log_user_id 
      AND (logged_at AT TIME ZONE tz)::DATE = log_date;

    -- Update summary
    INSERT INTO public.hydration_daily_summary (user_id, date, total_ml, glasses_count, goal_met)
    VALUES (log_user_id, log_date, total_ml_val, CEIL(total_ml_val::NUMERIC / g_size), total_ml_val >= goal_ml)
    ON CONFLICT (user_id, date) DO UPDATE SET
        total_ml = EXCLUDED.total_ml,
        glasses_count = EXCLUDED.glasses_count,
        goal_met = EXCLUDED.goal_met;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_hydration_log_change
    AFTER INSERT OR UPDATE OR DELETE ON public.hydration_logs
    FOR EACH ROW EXECUTE FUNCTION public.update_hydration_daily_summary();

-- ── 2. XP System ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.xp_transactions (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount       INTEGER NOT NULL,
    reason       TEXT NOT NULL,  -- 'session_complete' | 'streak_bonus' | 'badge_earned' | 'hydration_goal'
    source_id    UUID,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_xp_user_date ON public.xp_transactions(user_id, created_at DESC);

ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "xp_own" ON public.xp_transactions FOR ALL USING (user_id = auth.uid());

-- Trigger: Automatically sync user_streaks.total_points
CREATE OR REPLACE FUNCTION public.update_user_streak_xp()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        UPDATE public.user_streaks
        SET total_points = COALESCE(total_points, 0) + NEW.amount
        WHERE user_id = NEW.user_id;
    ELSIF (TG_OP = 'DELETE') THEN
        UPDATE public.user_streaks
        SET total_points = COALESCE(total_points, 0) - OLD.amount
        WHERE user_id = OLD.user_id;
    ELSIF (TG_OP = 'UPDATE') THEN
        UPDATE public.user_streaks
        SET total_points = COALESCE(total_points, 0) - OLD.amount + NEW.amount
        WHERE user_id = NEW.user_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_xp_transaction_change
    AFTER INSERT OR UPDATE OR DELETE ON public.xp_transactions
    FOR EACH ROW EXECUTE FUNCTION public.update_user_streak_xp();

-- ── 3. Mission Completions ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.mission_completions (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    mission_type TEXT NOT NULL,  -- 'breaks' | 'hydration' | '20-20-20' | 'custom'
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    xp_awarded   INTEGER NOT NULL DEFAULT 0,
    date         DATE NOT NULL DEFAULT CURRENT_DATE
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_mission_user_type_date ON public.mission_completions(user_id, mission_type, date);

ALTER TABLE public.mission_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mission_own" ON public.mission_completions FOR ALL USING (user_id = auth.uid());

-- ── 4. Streak Calculation Trigger ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_user_streak()
RETURNS TRIGGER AS $$
DECLARE
    tz TEXT;
    local_today DATE;
    last_active DATE;
    curr_streak INTEGER;
    long_streak INTEGER;
BEGIN
    -- Only trigger when a session transitions to completed
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        -- Get user timezone
        SELECT COALESCE(timezone, 'America/New_York') INTO tz
        FROM public.profiles
        WHERE id = NEW.user_id;

        -- Get local today's date for user
        local_today := (NEW.completed_at AT TIME ZONE tz)::DATE;

        -- Fetch current streak info
        SELECT current_streak, longest_streak, last_active_date 
        INTO curr_streak, long_streak, last_active
        FROM public.user_streaks
        WHERE user_id = NEW.user_id;

        IF NOT FOUND THEN
            -- Insert new streak row if not present
            INSERT INTO public.user_streaks (user_id, current_streak, longest_streak, last_active_date, total_sessions)
            VALUES (NEW.user_id, 1, 1, local_today, 1);
            RETURN NEW;
        END IF;

        -- Update values
        IF last_active IS NULL THEN
            curr_streak := 1;
            last_active := local_today;
        ELSIF last_active = local_today THEN
            -- Already completed a session today, streak is maintained but not incremented
            last_active := local_today;
        ELSIF last_active = local_today - INTERVAL '1 day' THEN
            -- Active yesterday, increment streak
            curr_streak := curr_streak + 1;
            last_active := local_today;
        ELSE
            -- Broke streak, reset to 1
            curr_streak := 1;
            last_active := local_today;
        END IF;

        long_streak := GREATEST(long_streak, curr_streak);

        UPDATE public.user_streaks SET
            current_streak = curr_streak,
            longest_streak = long_streak,
            last_active_date = last_active,
            total_sessions = total_sessions + 1,
            updated_at = NOW()
        WHERE user_id = NEW.user_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop if exists and recreate trigger
DROP TRIGGER IF EXISTS trg_session_complete_streak ON public.scheduled_sessions;
CREATE TRIGGER trg_session_complete_streak
    AFTER UPDATE ON public.scheduled_sessions
    FOR EACH ROW EXECUTE FUNCTION public.update_user_streak();
