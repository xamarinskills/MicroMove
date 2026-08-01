// src/lib/supabase.ts
// Single Supabase client — import this everywhere. Never create multiple instances.

import { createClient } from '@supabase/supabase-js'

const DEFAULT_SUPABASE_URL  = 'https://yibuufuvvxdlltagsaex.supabase.co'
const DEFAULT_SUPABASE_ANON = 'sb_publishable_Dkw5QhE2t3RTvzqfPK9EZA_2VxkY_wY'

const rawUrl  = (import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL) as string
const rawAnon = (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) as string

const SUPABASE_URL  = (rawUrl && rawUrl.trim() !== '') ? rawUrl.trim() : DEFAULT_SUPABASE_URL
const SUPABASE_ANON = (rawAnon && rawAnon.trim() !== '') ? rawAnon.trim() : DEFAULT_SUPABASE_ANON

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

