// src/lib/supabase.ts
// Single Supabase client — import this everywhere. Never create multiple instances.

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL  = (import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL) as string
const SUPABASE_ANON = (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) as string

if (!SUPABASE_URL || !SUPABASE_ANON) {
  throw new Error(
    '[Supabase] Missing VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY or NEXT_PUBLIC_ equivalents.\n' +
    'Add them to your .env file and restart the dev server.'
  )
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
  auth: {
    persistSession:     true,
    autoRefreshToken:   true,
    detectSessionInUrl: true,
    storageKey:         'micromove-auth',
    lock:               async (_name: string, _acquireTimeout: number, fn: () => Promise<any>) => await fn(),
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
})

export default supabase
