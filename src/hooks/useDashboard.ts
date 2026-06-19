// src/hooks/useDashboard.ts
// Data-fetching hook for the Dashboard page.
// Two separate queries: main dashboard data + streak calendar.
// All hardcoded values in child components must be replaced with data from here.

import { useQuery } from '@tanstack/react-query'
import { api, ROUTES } from '../lib/api'
import type { DashboardData, StreakCalendarData } from '../types/dashboard.types'

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useDashboard() {
  // ── Main dashboard (all 9 sections in one RPC call) ──────────────────────
  const main = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn:  () => api.get<DashboardData>(ROUTES.DASH.main),
    staleTime: 30_000,
  })

  // ── Streak calendar (month view, updated once a minute is fine) ──────────
  const cal = useQuery<StreakCalendarData>({
    queryKey: ['streak-calendar'],
    queryFn:  () => api.get<StreakCalendarData>(ROUTES.DASH.calendar),
    staleTime: 60_000,
  })

  const data = main.data

  // ── Plan helpers ─────────────────────────────────────────────────────────
  const plan = data?.user.plan ?? 'free'
  const isBypass = (import.meta.env.DEV || import.meta.env.VITE_ENV === 'development' || import.meta.env.VITE_BYPASS_TIER_CHECKS === 'true') && import.meta.env.MODE !== 'test'
  const isPremium   = isBypass || plan !== 'free'
  const isBasicPlus = isBypass || ['basic', 'pro', 'team'].includes(plan)

  // ── Data-presence guards (used to conditionally render premium widgets) ──
  const hasWeeklyData  = (data?.weekly_progress?.length  ?? 0) > 0
  const hasHealthScore = data?.health_score != null
  const hasPainData    = (data?.pain_trend?.length ?? 0) > 0

  // ── Streak calendar flattened for StreakCalendar component ───────────────
  const currentMonth   = cal.data?.current_month   ?? ''
  const completedDates = cal.data?.completed_dates ?? []
  const streakData     = cal.data ?? null

  return {
    // Raw query state
    data,
    isLoading:    main.isLoading,
    isError:      main.isError,
    error:        main.error,
    refetch:      main.refetch,

    // Plan helpers
    isPremium,
    isBasicPlus,

    // Data-presence guards
    hasWeeklyData,
    hasHealthScore,
    hasPainData,

    // Streak calendar
    currentMonth,
    completedDates,
    streakData,
  } as const
}
