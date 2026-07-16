-- migration_notifications_and_devices.sql
-- MicroMove: Creates notifications + user_devices tables
-- Required by: pushNotification.ts, reminderScheduler.ts, notifications API route
-- Run in Supabase SQL Editor or via CLI

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. notifications
--    In-app notification history. Written by the push service on every dispatch.
--    Read by GET /api/notifications and the Notifications page.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type       TEXT NOT NULL,          -- 'break' | 'hydration' | 'streak' | 'badge' | 'general'
    title      TEXT NOT NULL,
    message    TEXT NOT NULL,
    url        TEXT,                   -- deep-link path e.g. '/dashboard'
    status     TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read')),
    read_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_date
    ON public.notifications(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_status
    ON public.notifications(user_id, status);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can only see their own notifications
CREATE POLICY "notifications_own"
    ON public.notifications
    FOR ALL
    USING (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. user_devices
--    Push subscription tokens for web (webpush) and mobile (FCM) targets.
--    Written when a user grants push permission. Read by the push service.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_devices (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    -- For web: serialised PushSubscription JSON
    -- For mobile: FCM registration token string
    token      TEXT NOT NULL,
    platform   TEXT NOT NULL CHECK (platform IN ('web', 'ios', 'android')),
    -- device_name is optional display label (e.g. 'Chrome on MacBook')
    device_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Prevent duplicate registrations for same device
    CONSTRAINT user_devices_unique UNIQUE (user_id, platform, token)
);

CREATE INDEX IF NOT EXISTS idx_user_devices_user
    ON public.user_devices(user_id);

ALTER TABLE public.user_devices ENABLE ROW LEVEL SECURITY;

-- Users can manage their own device tokens
CREATE POLICY "devices_own"
    ON public.user_devices
    FOR ALL
    USING (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. profiles.timezone
--    Timezone column referenced by all DB triggers (hydration, streak, badges).
--    Was missing from the original schema — all triggers defaulted to NYC.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'America/New_York';

-- Backfill from preferences JSONB for any existing users
-- (preferences->>'timezone' is set by the Schedule page timezone selector)
UPDATE public.user_settings
SET preferences = preferences - 'timezone'
WHERE preferences->>'timezone' IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = user_settings.id
      AND profiles.timezone = 'America/New_York'
  );

-- Copy stored preference timezone into the real profiles.timezone column
UPDATE public.profiles p
SET timezone = COALESCE(
    (SELECT us.preferences->>'timezone'
     FROM public.user_settings us
     WHERE us.id = p.id
       AND us.preferences->>'timezone' IS NOT NULL
       AND us.preferences->>'timezone' != ''),
    'America/New_York'
)
WHERE p.timezone = 'America/New_York';

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Add notifications to Supabase Realtime publication
--    Enables live notification bell count without polling.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_devices;
