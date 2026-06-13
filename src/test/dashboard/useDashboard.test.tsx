// src/test/dashboard/useDashboard.test.tsx  ← must be .tsx to use JSX wrapper
import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactNode } from 'react'
import { http, HttpResponse } from 'msw'
import { useDashboard } from '../../hooks/useDashboard'
import { mockCalendar, mockDashboard } from '../mocks/handlers'
import { server } from '../mocks/server'

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'mock-token' } },
      }),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockReturnThis(),
    })),
    removeChannel: vi.fn(),
  },
}))

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('useDashboard', () => {
  it('starts in loading state', () => {
    const { result } = renderHook(() => useDashboard(), { wrapper })
    expect(result.current.isLoading).toBe(true)
    expect(result.current.data).toBeUndefined()
  })

  it('resolves data from /api/dashboard', async () => {
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data?.stats.streak_days).toBe(14)
    expect(result.current.data?.user.display_name).toBe('Alex Kim')
  })

  it('isPremium is true for pro plan', async () => {
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.isPremium).toBe(true)
  })

  it('isBasicPlus is true for pro plan', async () => {
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.isBasicPlus).toBe(true)
  })

  it('hasWeeklyData is true when weekly_progress has entries', async () => {
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.hasWeeklyData).toBe(true)
  })

  it('resolves streak calendar data', async () => {
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.currentMonth).toBe(mockCalendar.current_month))
    expect(result.current.completedDates).toEqual(mockCalendar.completed_dates)
    expect(result.current.streakData?.best_streak).toBe(14)
  })

  it('sets isError when API returns failure', async () => {
    const { server: mswServer } = await import('../mocks/server')
    const { http: mswHttp, HttpResponse: MswResponse } = await import('msw')
    mswServer.use(
      mswHttp.get('http://localhost:5001/api/dashboard', () =>
        MswResponse.json({ success: false, data: null, message: 'err' }, { status: 500 })
      )
    )
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false), { timeout: 5000 })
    expect(result.current.isError).toBe(true)
  })

  // ── Plan gating edge cases ──────────────────────────────────────────────────

  it('isPremium is false for free plan', async () => {
    server.use(
      http.get('http://localhost:5001/api/dashboard', () =>
        HttpResponse.json({
          success: true,
          data: { ...mockDashboard, user: { ...mockDashboard.user, plan: 'free' } },
          message: 'ok',
          timestamp: new Date().toISOString(),
        })
      )
    )
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.isPremium).toBe(false)
  })

  it('isBasicPlus is true for basic plan (basic is included in the plan set)', async () => {
    server.use(
      http.get('http://localhost:5001/api/dashboard', () =>
        HttpResponse.json({
          success: true,
          data: { ...mockDashboard, user: { ...mockDashboard.user, plan: 'basic' } },
          message: 'ok',
          timestamp: new Date().toISOString(),
        })
      )
    )
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    // 'basic' is in ['basic', 'pro', 'team'] so isBasicPlus should be true
    expect(result.current.isBasicPlus).toBe(true)
  })

  it('isBasicPlus is false for free plan', async () => {
    server.use(
      http.get('http://localhost:5001/api/dashboard', () =>
        HttpResponse.json({
          success: true,
          data: { ...mockDashboard, user: { ...mockDashboard.user, plan: 'free' } },
          message: 'ok',
          timestamp: new Date().toISOString(),
        })
      )
    )
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    // 'free' is NOT in ['basic', 'pro', 'team'] so isBasicPlus should be false
    expect(result.current.isBasicPlus).toBe(false)
  })

  // ── Empty/null data edge cases ──────────────────────────────────────────────

  it('hasWeeklyData is false when weekly_progress is empty', async () => {
    server.use(
      http.get('http://localhost:5001/api/dashboard', () =>
        HttpResponse.json({
          success: true,
          data: { ...mockDashboard, weekly_progress: [] },
          message: 'ok',
          timestamp: new Date().toISOString(),
        })
      )
    )
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.hasWeeklyData).toBe(false)
  })

  it('hasHealthScore is false when health_score is null', async () => {
    server.use(
      http.get('http://localhost:5001/api/dashboard', () =>
        HttpResponse.json({
          success: true,
          data: { ...mockDashboard, health_score: null },
          message: 'ok',
          timestamp: new Date().toISOString(),
        })
      )
    )
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.hasHealthScore).toBe(false)
  })

  it('hasPainData is false when pain_trend is empty', async () => {
    server.use(
      http.get('http://localhost:5001/api/dashboard', () =>
        HttpResponse.json({
          success: true,
          data: { ...mockDashboard, pain_trend: [] },
          message: 'ok',
          timestamp: new Date().toISOString(),
        })
      )
    )
    const { result } = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.hasPainData).toBe(false)
  })
})
