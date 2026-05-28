// src/test/auth/auth.store.test.ts
// Tests the Zustand auth store: setUser, clearUser, refreshSession.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

// ── Mock supabase before importing store ──────────────────────────────────────
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'mock-token' } },
      }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}))

vi.mock('../../lib/api', () => ({
  api: {
    get: vi.fn().mockResolvedValue({
      profile: {
        id: 'user-123', email: 'alex@micromove.io',
        display_name: 'Alex Kim', avatar_url: null, role: 'user', plan: 'pro',
      },
    }),
  },
  ROUTES: { AUTH: { me: '/api/auth/me' } },
}))

import { useAuthStore } from '../../store/auth.store'

describe('Auth Store', () => {
  beforeEach(() => {
    // Reset store state between tests
    useAuthStore.setState({ user: null, isLoading: false, isAuthenticated: false })
  })

  // ── setUser ────────────────────────────────────────────────────────────────
  describe('setUser', () => {
    it('sets user and flips isAuthenticated to true', () => {
      const { result } = renderHook(() => useAuthStore())
      const mockUser = {
        id: 'user-1', email: 'test@test.com', display_name: 'Test',
        avatar_url: null, role: 'user' as const, plan: 'free' as const,
      }

      act(() => { result.current.setUser(mockUser) })

      expect(result.current.user).toEqual(mockUser)
      expect(result.current.isAuthenticated).toBe(true)
      expect(result.current.isLoading).toBe(false)
    })
  })

  // ── clearUser ──────────────────────────────────────────────────────────────
  describe('clearUser', () => {
    it('clears user and sets isAuthenticated to false', () => {
      const { result } = renderHook(() => useAuthStore())

      act(() => {
        result.current.setUser({
          id: 'u1', email: 'e@e.com', display_name: 'E',
          avatar_url: null, role: 'user', plan: 'free',
        })
        result.current.clearUser()
      })

      expect(result.current.user).toBeNull()
      expect(result.current.isAuthenticated).toBe(false)
    })
  })

  // ── refreshSession ─────────────────────────────────────────────────────────
  describe('refreshSession', () => {
    it('fetches /api/auth/me and hydrates the store on success', async () => {
      const { result } = renderHook(() => useAuthStore())

      await act(async () => { await result.current.refreshSession() })

      await waitFor(() => {
        expect(result.current.user?.display_name).toBe('Alex Kim')
      })
      expect(result.current.user?.plan).toBe('pro')
      expect(result.current.isAuthenticated).toBe(true)
    })

    it('calls clearUser when getSession returns no session', async () => {
      const { supabase } = await import('../../lib/supabase')
      vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
        data: { session: null },
        error: null,
      } as any)

      const { result } = renderHook(() => useAuthStore())
      await act(async () => { await result.current.refreshSession() })

      expect(result.current.user).toBeNull()
      expect(result.current.isAuthenticated).toBe(false)
    })
  })
})
