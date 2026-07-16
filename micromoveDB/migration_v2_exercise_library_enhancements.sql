-- ===========================================================================
-- Exercise Library V2 — Database Enhancements Migration
-- ===========================================================================

-- 1. Drop the duplicate/conflicting session complete triggers
DROP TRIGGER IF EXISTS trg_session_complete_streak ON public.scheduled_sessions;
DROP FUNCTION IF EXISTS public.update_user_streak();

-- 2. Update the handle_session_completion function to:
--    - Manage streaks and total session count inside one transaction.
--    - Award XP via standard inserts to the xp_transactions table for ledger integrity.
CREATE OR REPLACE FUNCTION public.handle_session_completion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_user_id UUID;
    v_last_active DATE;
    v_current_streak INTEGER;
    v_longest_streak INTEGER;
    v_total_sessions INTEGER;
    v_badge RECORD;
    v_already_earned BOOLEAN;
    v_timezone TEXT;
    v_user_local_date DATE;
BEGIN
    -- Only fire when status transitions to 'completed'
    IF (NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed')) THEN
        v_user_id := NEW.user_id;
        
        -- Fetch existing streak profile for this user and their timezone
        SELECT 
            us.last_active_date, 
            us.current_streak, 
            us.longest_streak, 
            us.total_sessions,
            v_timezone
        INTO 
            v_last_active, 
            v_current_streak, 
            v_longest_streak, 
            v_total_sessions,
            v_timezone
        FROM public.user_streaks us
        LEFT JOIN public.profiles p ON p.id = us.user_id
        WHERE us.user_id = v_user_id;
        
        -- Create record if not found (fallback)
        IF NOT FOUND THEN
            INSERT INTO public.user_streaks (user_id, current_streak, longest_streak, total_sessions)
            VALUES (v_user_id, 0, 0, 0)
            RETURNING last_active_date, current_streak, longest_streak, total_sessions
            INTO v_last_active, v_current_streak, v_longest_streak, v_total_sessions;
        END IF;

        -- Normalize non-standard timezone names
        IF v_timezone LIKE 'UTC-05:00 Eastern Time%' THEN
            v_timezone := 'America/New_York';
        ELSIF v_timezone LIKE 'UTC-06:00 Central Time%' THEN
            v_timezone := 'America/Chicago';
        ELSIF v_timezone LIKE 'UTC-07:00 Mountain Time%' THEN
            v_timezone := 'America/Denver';
        ELSIF v_timezone LIKE 'UTC-08:00 Pacific Time%' THEN
            v_timezone := 'America/Los_Angeles';
        ELSIF v_timezone LIKE 'UTC+00:00 GMT%' THEN
            v_timezone := 'Europe/London';
        ELSIF v_timezone LIKE 'UTC+01:00 Central European%' THEN
            v_timezone := 'Europe/Paris';
        ELSIF v_timezone LIKE 'UTC+05:30 India%' THEN
            v_timezone := 'Asia/Kolkata';
        ELSIF v_timezone LIKE 'UTC+08:00 China%' THEN
            v_timezone := 'Asia/Shanghai';
        ELSIF v_timezone LIKE 'UTC+09:00 Japan%' THEN
            v_timezone := 'Asia/Tokyo';
        END IF;

        -- Fallback to America/New_York (or UTC) if empty or null
        IF v_timezone IS NULL OR v_timezone = '' THEN
            v_timezone := 'America/New_York';
        END IF;

        -- Convert completed_at timestamp to user's local date
        v_user_local_date := (NEW.completed_at AT TIME ZONE v_timezone)::date;

        -- 1. Increment completed session count
        v_total_sessions := v_total_sessions + 1;
        
        -- 2. Calculate daily streak using local user dates
        IF v_last_active IS NULL THEN
            v_current_streak := 1;
        ELSIF v_last_active = v_user_local_date THEN
            -- User already logged a session today; streak doesn't change
            NULL;
        ELSIF v_last_active = v_user_local_date - 1 THEN
            -- Completed yesterday; extend streak
            v_current_streak := v_current_streak + 1;
        ELSE
            -- Inactivity gap; reset streak to 1
            v_current_streak := 1;
        END IF;
        
        -- Update longest streaks
        IF v_current_streak > v_longest_streak THEN
            v_longest_streak := v_current_streak;
        END IF;
        
        -- Update the user's streak accumulator row
        UPDATE public.user_streaks
        SET current_streak = v_current_streak,
            longest_streak = v_longest_streak,
            highest_streak = v_longest_streak,
            total_sessions = v_total_sessions,
            last_active_date = v_user_local_date,
            updated_at = NOW()
        WHERE user_id = v_user_id;
        
        -- 3. Evaluate Badges Catalog
        FOR v_badge IN 
            SELECT id, slug, condition_type, condition_value, points 
            FROM public.badges 
        LOOP
            -- Check if user already earned this specific badge
            SELECT EXISTS (
                SELECT 1 FROM public.user_badges 
                WHERE user_id = v_user_id AND badge_id = v_badge.id
            ) INTO v_already_earned;
            
            IF NOT v_already_earned THEN
                -- Match against session count milestones
                IF v_badge.condition_type = 'session_count' AND v_total_sessions >= v_badge.condition_value THEN
                    INSERT INTO public.user_badges (user_id, badge_id, trigger_ref, notified)
                    VALUES (v_user_id, v_badge.id, NEW.id, FALSE)
                    ON CONFLICT DO NOTHING;
                    
                    -- Award XP points via transaction ledger
                    INSERT INTO public.xp_transactions (user_id, amount, reason, source_id)
                    VALUES (v_user_id, v_badge.points, 'badge_unlock: ' || v_badge.slug, NEW.id)
                    ON CONFLICT DO NOTHING;
                    
                -- Match against streak day milestones
                ELSIF v_badge.condition_type = 'streak_days' AND v_longest_streak >= v_badge.condition_value THEN
                    INSERT INTO public.user_badges (user_id, badge_id, trigger_ref, notified)
                    VALUES (v_user_id, v_badge.id, NEW.id, FALSE)
                    ON CONFLICT DO NOTHING;
                    
                    -- Award XP points via transaction ledger
                    INSERT INTO public.xp_transactions (user_id, amount, reason, source_id)
                    VALUES (v_user_id, v_badge.points, 'badge_unlock: ' || v_badge.slug, NEW.id)
                    ON CONFLICT DO NOTHING;
                END IF;
            END IF;
        END LOOP;
        
    END IF;
    RETURN NEW;
END;
$function$;

-- 3. Enable trigram extension for fuzzy queries
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 4. Create trigram GIN indexes on exercises name and description for fuzzy searches
CREATE INDEX IF NOT EXISTS idx_exercises_name_trgm ON public.exercises USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_exercises_description_trgm ON public.exercises USING gin (description gin_trgm_ops);
