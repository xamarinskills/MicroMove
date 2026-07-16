-- migration_v2_dashboard_phase3.sql
-- Database Migrations for MicroMove V2 Dashboard Phase 3

-- ── 1. AI Coach Cache System ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ai_insights (
    id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id        UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    region         TEXT NOT NULL,               -- 'neck' | 'shoulders' | 'lower_back' | 'general'
    insight_text   TEXT NOT NULL,
    recommendations JSONB NOT NULL DEFAULT '[]', -- list of recommended exercise objects
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at     TIMESTAMPTZ NOT NULL,
    CONSTRAINT unique_user_region UNIQUE (user_id, region)
);
CREATE INDEX IF NOT EXISTS idx_ai_insights_user ON public.ai_insights(user_id);

-- Enable RLS and add policy
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "ai_insights_own" ON public.ai_insights;
CREATE POLICY "ai_insights_own" ON public.ai_insights FOR ALL USING (user_id = auth.uid());

-- ── 2. Focus Sessions System ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.focus_sessions (
    id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id          UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    start_time       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_time         TIMESTAMPTZ,
    duration_mins    INTEGER,
    breaks_completed INTEGER NOT NULL DEFAULT 0,
    breaks_scheduled INTEGER NOT NULL DEFAULT 0,
    focus_score      INTEGER DEFAULT 100,
    interrupted      BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_focus_sessions_user ON public.focus_sessions(user_id, start_time DESC);

-- Enable RLS and add policy
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "focus_sessions_own" ON public.focus_sessions;
CREATE POLICY "focus_sessions_own" ON public.focus_sessions FOR ALL USING (user_id = auth.uid());
