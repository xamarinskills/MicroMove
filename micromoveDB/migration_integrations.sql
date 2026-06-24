-- migration_integrations.sql
-- Create integration tables in public schema with RLS

-- 1. User Integrations table
CREATE TABLE IF NOT EXISTS public.user_integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    is_connected BOOLEAN NOT NULL DEFAULT true,
    scopes TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT user_provider_unique UNIQUE (user_id, provider)
);

-- Enable RLS
ALTER TABLE public.user_integrations ENABLE ROW LEVEL SECURITY;

-- Add RLS Policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'user_integrations' AND policyname = 'Users can manage their own integrations'
    ) THEN
        CREATE POLICY "Users can manage their own integrations" 
        ON public.user_integrations 
        FOR ALL 
        TO authenticated 
        USING (auth.uid() = user_id)
        WITH CHECK (auth.uid() = user_id);
    END IF;
END
$$;

-- 2. Integration Credentials table
CREATE TABLE IF NOT EXISTS public.integration_credentials (
    id UUID PRIMARY KEY REFERENCES public.user_integrations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    expires_at TIMESTAMPTZ,
    external_user_id TEXT,
    meta_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.integration_credentials ENABLE ROW LEVEL SECURITY;

-- Add RLS Policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'integration_credentials' AND policyname = 'Users can manage their own credentials'
    ) THEN
        CREATE POLICY "Users can manage their own credentials" 
        ON public.integration_credentials 
        FOR ALL 
        TO authenticated 
        USING (auth.uid() = user_id)
        WITH CHECK (auth.uid() = user_id);
    END IF;
END
$$;

-- 3. Calendar Events Cache table
CREATE TABLE IF NOT EXISTS public.calendar_events_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    external_event_id TEXT NOT NULL,
    summary TEXT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT user_event_unique UNIQUE (user_id, provider, external_event_id)
);

-- Index for fast time range overlap checks
CREATE INDEX IF NOT EXISTS calendar_events_cache_time_idx ON public.calendar_events_cache(user_id, start_time, end_time);

-- Enable RLS
ALTER TABLE public.calendar_events_cache ENABLE ROW LEVEL SECURITY;

-- Add RLS Policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'calendar_events_cache' AND policyname = 'Users can manage their own calendar cache'
    ) THEN
        CREATE POLICY "Users can manage their own calendar cache" 
        ON public.calendar_events_cache 
        FOR ALL 
        TO authenticated 
        USING (auth.uid() = user_id)
        WITH CHECK (auth.uid() = user_id);
    END IF;
END
$$;
