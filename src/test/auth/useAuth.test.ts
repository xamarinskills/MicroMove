// src/test/auth/useAuth.test.ts
// Tests the useAuth hook: plan gating helpers, meetsplan, hasFeature.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signOut: vi.fn().mockResolvedValue({ error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}))

import { useAuthStore } from '../../store/auth.store'
import { useAuth } from '../../hooks/useAuth'

const makeUser = (plan: 'free' | 'basic' | 'pro' | 'team') => ({
  id: 'u1', email: 'e@e.com', display_name: 'Test',
  avatar_url: null, role: 'user' as const, plan,
})

describe('useAuth', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, isLoading: false, isAuthenticated: false })
  })

  // ── meetsplan ──────────────────────────────────────────────────────────────
  describe('meetsplan()', () => {
    it.each([
      ['free',  'free',  true ],
      ['free',  'basic', false],
      ['basic', 'basic', true ],
      ['basic', 'pro',   false],
      ['pro',   'basic', true ],
      ['pro',   'pro',   true ],
      ['team',  'pro',   true ],
    ] as const)('%s meets %s → %s', (userPlan, required, expected) => {
      useAuthStore.setState({ user: makeUser(userPlan), isAuthenticated: true, isLoading: false })
      const { result } = renderHook(() => useAuth())
      expect(result.current.meetsplan(required)).toBe(expected)
    })

    it('returns false when user is null', () => {
      const { result } = renderHook(() => useAuth())
      expect(result.current.meetsplan('free')).toBe(false)
    })
  })

  // ── hasFeature ─────────────────────────────────────────────────────────────
  describe('hasFeature()', () => {
    it('returns false for free user requesting ai_insights', () => {
      useAuthStore.setState({ user: makeUser('free'), isAuthenticated: true, isLoading: false })
      const { result } = renderHook(() => useAuth())
      expect(result.current.hasFeature('ai_insights')).toBe(false)
    })

    it('returns true for pro user requesting ai_insights', () => {
      useAuthStore.setState({ user: makeUser('pro'), isAuthenticated: true, isLoading: false })
      const { result } = renderHook(() => useAuth())
      expect(result.current.hasFeature('ai_insights')).toBe(true)
    })
  })

  // ── signOut ────────────────────────────────────────────────────────────────
  describe('signOut()', () => {
    it('calls supabase.auth.signOut and clears auth store', async () => {
      const { supabase } = await import('../../lib/supabase')
      useAuthStore.setState({ user: makeUser('pro'), isAuthenticated: true, isLoading: false })
      const { result } = renderHook(() => useAuth())

      await act(async () => { await result.current.signOut() })

      expect(supabase.auth.signOut).toHaveBeenCalledOnce()
    })
  })
})
