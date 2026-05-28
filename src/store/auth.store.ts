// src/store/auth.store.ts
// Zustand store for global auth state.
// This is the single source of truth for user identity and session status.
// Pages read from here; the Supabase listener keeps it in sync automatically.

import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { api, ROUTES } from '../lib/api'
import { PLAN_RANK, type UserPlan } from '../types/api.types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AuthUser {
  id:           string
  email:        string
  display_name: string
  avatar_url:   string | null
  role:         'user' | 'coach' | 'admin'
  plan:         UserPlan
}

interface AuthState {
  user:            AuthUser | null
  isLoading:       boolean
  isAuthenticated: boolean

  // Setters
  setUser(u: AuthUser): void
  clearUser(): void

  // Async — fetches /api/auth/me and hydrates user + plan from the backend
  refreshSession(): Promise<void>
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useAuthStore = create<AuthState>((set, get) => ({
  user:            null,
  isLoading:       true,
  isAuthenticated: false,

  setUser: (u) =>
    set({ user: u, isAuthenticated: true, isLoading: false }),

  clearUser: () =>
    set({ user: null, isAuthenticated: false, isLoading: false }),

  refreshSession: async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        get().clearUser()
        return
      }

      // Fetch enriched profile (plan, role, display_name) from our backend
      const result = await api.get<{ profile: AuthUser; settings: unknown }>(
        ROUTES.AUTH.me
      )
      get().setUser(result.profile)
    } catch {
      // Network error or 401 — treat as unauthenticated
      get().clearUser()
    }
  },
}))

// ---------------------------------------------------------------------------
// Supabase session listener
// Keeps the store in sync with Supabase auth events without polling.
// ---------------------------------------------------------------------------

supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_IN' && session) {
    // Re-hydrate plan + role from our API on every sign-in
    useAuthStore.getState().refreshSession()
  }

  // Fires after magic-link / email-OTP verification completes.
  // The Supabase client processes the token_hash from the URL automatically
  // and emits this event with the new session.
  if (event === 'INITIAL_SESSION' && session) {
    useAuthStore.getState().refreshSession()
  }

  if (event === 'USER_UPDATED' && session) {
    // Email change or profile update — re-sync user data
    useAuthStore.getState().refreshSession()
  }

  if (event === 'SIGNED_OUT') {
    useAuthStore.getState().clearUser()
    // Hard redirect — clears any in-memory page state
    window.location.href = '/login'
  }

  if (event === 'TOKEN_REFRESHED' && session) {
    // Token silently refreshed — no full refresh needed; plan hasn't changed
    // (Supabase handles the new token automatically via persistSession)
  }
})
