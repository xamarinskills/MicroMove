// src/lib/supabase.js
// Single Supabase client instance — import this everywhere, do NOT create multiple clients.

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL  = import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON) {
    throw new Error(
        '[Supabase] Missing VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY or NEXT_PUBLIC_ equivalents in your .env file.'
    );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
    auth: {
        persistSession:       true,
        autoRefreshToken:     true,
        detectSessionInUrl:   true,
        storageKey:           'micromove-auth',
    },
    realtime: {
        params: { eventsPerSecond: 10 },
    },
});

export default supabase;
