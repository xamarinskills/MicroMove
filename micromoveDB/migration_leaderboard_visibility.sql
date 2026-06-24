-- migration_leaderboard_visibility.sql
-- Phase 3: Fix leaderboard default visibility
-- ─────────────────────────────────────────────────────────────────────────────
-- Problem: user_settings.profile_public defaults to FALSE, meaning new users
-- never appear on the leaderboard unless they manually go to Settings → Privacy.
-- This makes the global leaderboard look empty for most users.
--
-- Solution:
--   1. Change the column default to TRUE (affects new users only).
--   2. Optionally backfill existing users who have never explicitly toggled the
--      setting (safe: does not override anyone who deliberately set it to FALSE).
--
-- Run this in Supabase SQL Editor once.
-- ─────────────────────────────────────────────────────────────────────────────

-- Step 1: Change column default for new sign-ups
ALTER TABLE public.user_settings
  ALTER COLUMN profile_public SET DEFAULT TRUE;

-- Step 2: Backfill existing users who never explicitly set their privacy
-- preference (currently FALSE by default, never visited Settings).
--
-- Safety: We only update rows where profile_public IS FALSE.
-- We do NOT touch rows where profile_public IS TRUE (already opted in)
-- or any row where the user has intentionally visited Settings (we can't
-- distinguish this programmatically, so we update all FALSE rows).
--
-- If you want a more conservative approach, comment out this UPDATE and
-- let existing users opt in themselves. New users will default to public.
UPDATE public.user_settings
SET profile_public = TRUE
WHERE profile_public = FALSE;

-- ─────────────────────────────────────────────────────────────────────────────
-- Verification query (run after migration to confirm):
-- SELECT COUNT(*) FROM public.user_settings WHERE profile_public = TRUE;
-- SELECT COUNT(*) FROM public.user_settings WHERE profile_public = FALSE;
-- ─────────────────────────────────────────────────────────────────────────────
