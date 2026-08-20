// src/hooks/useDashboard.ts
// Data-fetching hook for the Dashboard page.
// Two separate queries: main dashboard data + streak calendar.
// All hardcoded values in child components must be replaced with data from here.

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ROUTES } from '../lib/api'
import { useAuthStore } from '../store/auth.store'
import type { DashboardData, StreakCalendarData } from '../types/dashboard.types'

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useDashboard() {
  const qc = useQueryClient()

  // ── Main dashboard (all 9 sections in one RPC call) ──────────────────────
  const main = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn:  () => api.get<DashboardData>(ROUTES.DASH.main),
    staleTime: 5_000,   // 5 s — short window so post-completion refetch shows fresh data immediately
  })

  // ── Hydration Today ──────────────────────────────────────────────────────
  const hydration = useQuery<any>({
    queryKey: ['hydration-today'],
    queryFn:  () => api.get<any>(ROUTES.HYDRATION.today),
    staleTime: 15_000,
  })

  // ── Missions Today ───────────────────────────────────────────────────────
  const missions = useQuery<any>({
    queryKey: ['missions-today'],
    queryFn:  () => api.get<any>(ROUTES.MISSIONS.today),
    staleTime: 0,
    refetchOnWindowFocus: true,
  })

  const now = new Date()
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthStr = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`

  // ── Streak calendar (current month) ──────────────────────────────────────
  const cal = useQuery<StreakCalendarData>({
    queryKey: ['streak-calendar', currentMonthStr],
    queryFn:  () => api.get<StreakCalendarData>(`${ROUTES.DASH.calendar}?month=${currentMonthStr}`),
    staleTime: 60_000,
  })

  // ── Streak calendar (last month) ─────────────────────────────────────────
  const calLast = useQuery<StreakCalendarData>({
    queryKey: ['streak-calendar', lastMonthStr],
    queryFn:  () => api.get<StreakCalendarData>(`${ROUTES.DASH.calendar}?month=${lastMonthStr}`),
    staleTime: 60_000,
  })

  // ── AI Insights ──────────────────────────────────────────────────────────
  const aiInsight = useQuery<any>({
    queryKey: ['dashboard', 'ai-insight'],
    queryFn:  () => api.get<any>(ROUTES.DASH.aiInsight),
    enabled: !!(main.data?.user?.plan && main.data.user.plan !== 'free'),
    staleTime: 60_000,
  })

  // ── Focus Session Today & Focus Score ──────────────────────────────────
  const focusToday = useQuery<any>({
    queryKey: ['dashboard', 'focus-today'],
    queryFn:  () => api.get<any>(ROUTES.DASH.focusToday),
    staleTime: 15_000,
  })

  const focusScoreQuery = useQuery<any>({
    queryKey: ['dashboard', 'focus-score', 'today'],
    queryFn:  () => api.get<any>(ROUTES.DASH.focusScore('today')),
    staleTime: 15_000,
  })

  // ── Mutations ────────────────────────────────────────────────────────────
  const logHydration = useMutation({
    mutationFn: (amountMl?: number) => api.post(ROUTES.HYDRATION.log, { amount_ml: amountMl }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hydration-today'] })
      qc.invalidateQueries({ queryKey: ['missions-today'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })

      // Trigger server-side hydration alert evaluation after each water log.
      // The engine is idempotent — cooldown + daily-limit prevent duplicate alerts.
      // After evaluation, refresh the notification bell so any new alert appears immediately.
      api.post('/api/hydration/evaluate-alert', {})
        .then(() => {
          qc.invalidateQueries({ queryKey: ['notifications-topbar'] })
        })
        .catch(() => {
          // Best-effort — evaluation failure is non-critical
        })
    }
  })

  const completeMission = useMutation({
    mutationFn: (missionType: string) => api.post(ROUTES.MISSIONS.complete, { mission_type: missionType }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['missions-today'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    }
  })

  const logFocusBreak = useMutation({
    mutationFn: (status: 'completed' | 'skipped' | 'snoozed') =>
      api.post(ROUTES.DASH.focusLogBreak, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dashboard', 'focus-today'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'focus-score'] })
      qc.invalidateQueries({ queryKey: ['missions-today'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    }
  })

  const data = main.data

  // ── Plan helpers ─────────────────────────────────────────────────────────
  const { user } = useAuthStore()
  const plan = user?.plan ?? data?.user.plan ?? 'free'
  const isBypass = import.meta.env.VITE_BYPASS_TIER_CHECKS === 'true' && import.meta.env.MODE !== 'test'
  const isPremium   = isBypass || plan !== 'free'
  const isBasicPlus = isBypass || ['basic_plus', 'pro', 'pro_plus', 'team'].includes(plan)
  const isPro       = isBypass || ['pro', 'pro_plus', 'team'].includes(plan)
  const isProPlus   = isBypass || ['pro_plus', 'team'].includes(plan)
  const isTeam      = isBypass || plan === 'team'

  // ── Data-presence guards (used to conditionally render premium widgets) ──
  const hasWeeklyData  = (data?.weekly_progress?.length  ?? 0) > 0
  const hasHealthScore = data?.health_score != null
  const hasPainData    = (data?.pain_trend?.length ?? 0) > 0

  // ── Streak calendar flattened for StreakCalendar component ───────────────
  const currentMonth   = cal.data?.current_month   ?? ''
  const completedDates = Array.from(
    new Set([
      ...(cal.data?.completed_dates ?? []),
      ...(calLast.data?.completed_dates ?? []),
    ])
  )
  const streakData     = cal.data ?? null

  return {
    // Raw query state
    data,
    isLoading:    main.isLoading || hydration.isLoading || missions.isLoading || aiInsight.isLoading || focusToday.isLoading || cal.isLoading || calLast.isLoading,
    isError:      main.isError,
    error:        main.error,
    refetch:      main.refetch,

    // Hydration & Missions data
    hydrationData: hydration.data ?? null,
    missionsData:  missions.data ?? [],

    // AI Insight & Focus
    aiInsight:     aiInsight.data ?? null,
    focusData:     focusToday.data ?? null,
    focusScoreData: focusScoreQuery.data ?? null,
    aiInsightRefetch: aiInsight.refetch,

    // Mutations
    logHydration,
    completeMission,
    logFocusBreak,

    // Plan helpers
    isPremium,
    isBasicPlus,
    isPro,
    isProPlus,
    isTeam,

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

export function useFocusScore(period: string = 'today') {
  return useQuery<any>({
    queryKey: ['dashboard', 'focus-score', period],
    queryFn:  () => api.get<any>(ROUTES.DASH.focusScore(period)),
    staleTime: 15_000,
  })
}
