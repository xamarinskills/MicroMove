-- Migration: fix_handle_session_completion_security
-- Date: 2026-08-17
-- Reason: handle_session_completion was SECURITY INVOKER (ran as the calling role).
-- When sessionComplete.ts used the anon-key+JWT Supabase client for the UPDATE,
-- the trigger fired as 'anon' role and auth.uid() returned NULL inside the trigger
-- context, causing RLS to block the INSERT into xp_transactions and user_badges,
-- making the entire UPDATE transaction fail with a 500 error for all new users.
-- Fix: SECURITY DEFINER runs it as the postgres function owner (bypasses RLS).
ALTER FUNCTION public.handle_session_completion() SECURITY DEFINER SET search_path = public;
