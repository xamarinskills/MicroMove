-- Migration: Settings Security Sessions Helper Functions
-- Description: Creates helper functions in the public schema to safely fetch and revoke active auth sessions for a user, checking ownership.
-- Schema: public

-- ── 1. Function: get_user_sessions ─────────────────────────────────────────
-- Returns a list of active sessions for the specified user, ensuring the caller
-- is either the user themselves or the service_role/admin.
CREATE OR REPLACE FUNCTION public.get_user_sessions(user_uuid UUID)
RETURNS TABLE (
    id UUID,
    user_agent TEXT,
    ip INET,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    IF auth.uid() = user_uuid OR auth.role() = 'service_role' THEN
        RETURN QUERY
        SELECT s.id, s.user_agent, s.ip, s.created_at, s.updated_at
        FROM auth.sessions s
        WHERE s.user_id = user_uuid
          AND EXISTS (
              SELECT 1 FROM auth.refresh_tokens r
              WHERE r.session_id = s.id AND r.revoked = false
          );
    ELSE
        RAISE EXCEPTION 'Access denied. You can only view your own sessions.';
    END IF;
END;
$$;

-- ── 2. Function: revoke_user_session ────────────────────────────────────────
-- Revokes a specific session for the user, ensuring the caller is either the owner
-- of the session or the service_role/admin.
CREATE OR REPLACE FUNCTION public.revoke_user_session(session_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_count INTEGER;
    target_user_id UUID;
BEGIN
    SELECT user_id INTO target_user_id FROM auth.sessions WHERE id = session_uuid;
    
    IF target_user_id IS NULL THEN
        RETURN FALSE;
    END IF;
    
    IF auth.uid() = target_user_id OR auth.role() = 'service_role' THEN
        DELETE FROM auth.sessions WHERE id = session_uuid;
        GET DIAGNOSTICS deleted_count = ROW_COUNT;
        RETURN deleted_count > 0;
    ELSE
        RAISE EXCEPTION 'Access denied. You can only revoke your own sessions.';
    END IF;
END;
$$;
