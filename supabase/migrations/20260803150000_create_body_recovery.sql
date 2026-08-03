-- Migration: 20260803150000_create_body_recovery.sql
-- Description: Create body_recovery table with RLS policies

CREATE TABLE IF NOT EXISTS public.body_recovery (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recovery_score INT NOT NULL CHECK (recovery_score >= 0 AND recovery_score <= 100),
  sleep_quality INT NOT NULL,
  hrv INT NOT NULL,
  resting_hr INT NOT NULL,
  muscle_soreness INT NOT NULL CHECK (muscle_soreness >= 1 AND muscle_soreness <= 10),
  status TEXT NOT NULL CHECK (status IN ('OPTIMAL', 'MODERATE', 'POOR')),
  insights JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.body_recovery ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own body_recovery records"
  ON public.body_recovery FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own body_recovery records"
  ON public.body_recovery FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own body_recovery records"
  ON public.body_recovery FOR UPDATE
  USING (user_id = auth.uid());
