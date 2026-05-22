import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

/**
 * PUBLIC (anon) client — use for all user-context operations.
 *
 * This client operates under Supabase Row Level Security (RLS) and is
 * safe to use with user-supplied JWT tokens. All auth routes MUST use
 * this client for user-initiated operations (sign-up, sign-in, etc.).
 */
export const supabaseAnon: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  },
);

/**
 * ADMIN (service-role) client — for server-side privileged operations ONLY.
 *
 * ⚠️  SECURITY WARNING — This client BYPASSES all Row Level Security (RLS).
 * It must NEVER be:
 *   - Used in auth routes that accept and act on user-supplied tokens
 *   - Exposed to the client in any response
 *   - Imported in files that handle user authentication directly
 *
 * Acceptable use cases:
 *   ✅ Reading the public.profiles row in GET /auth/me (after token is verified)
 *   ✅ Admin-level background operations (cron jobs, webhooks)
 *   ✅ Server-to-server integrations
 *
 * If in doubt, use supabaseAnon instead and rely on RLS.
 */
export const supabaseAdmin: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  },
);
