// src/hooks/useProgress.ts
// Centralised hook for the Progress page.
// All queries run in parallel via TanStack Query – never awaited sequentially.

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';

// ── Types ──────────────────────────────────────────────────────────────────

export type Period = 'week' | 'month' | '3m' | 'year';
export type SessionFilter = 'today' | 'week' | 'all';

export interface PainImprovement {
  emoji: string;
  name: string;
  score_before: number;
  score_current: number;
  improvement_pct: number;
}

export interface ProgressOverview {
  // KPI strip
  total_breaks: number;
  prev_period_breaks: number;
  current_streak: number;
  longest_streak: number;
  pain_score_current: number | null;
  pain_score_previous: number | null;
  health_score_current: number;
  health_score_previous: number;
  movement_time_hours: number;
  per_day_min: number;
  // Banner
  best_month_name: string | null;
  // Improvements
  pain_improvements: PainImprovement[];
  // Weekly achievement pcts (array of 0-100)
  weekly_achievement_pcts: number[];
}

export interface ChartDataPoint {
  day?: string;
  date?: string;
  count: number;
  target?: number;
  is_today?: boolean;
}

export interface SessionsResponse {
  chart_data: ChartDataPoint[];
  daily_counts?: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[];
  sessions?: SessionRow[];
  total?: number;
}

export interface MetricDataPoint {
  week_label?: string;
  date?: string;
  value: number;
}

export interface MetricsResponse {
  data_points: MetricDataPoint[];
}

export interface BadgeItem {
  id: string;
  emoji?: string;
  emo?: string;
  name: string;
  description?: string;
  desc?: string;
  earned_at?: string | null;
  progress_pct?: number;
}

export interface BadgesResponse {
  earned: BadgeItem[];
  in_progress: BadgeItem[];
}

export interface AiInsight {
  type: 'win' | 'tip' | 'info';
  icon: string;
  title: string;
  desc: string;
}

export interface SessionRow {
  id: string;
  exercise_name: string;
  category_name: string;
  category_slug: string;
  duration_sec: number;
  completed_at: string;
  pain_zone?: string;
}

// ── Hook ──────────────────────────────────────────────────────────────────

export function useProgress() {
  const [period, setPeriod] = useState<Period>('month');
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('today');
  const [trendRange, setTrendRange] = useState<'7d' | '30d' | '90d' | '1y'>('90d');

  // Map time range selector values to API from-param values
  const trendFromParam: Record<string, string> = {
    '7d': '7d',
    '30d': '30d',
    '90d': '90d',
    '1y': '365d',
  };
  const trendFrom = trendFromParam[trendRange] || '90d';

  // ── 1. Overview (period-sensitive) ──────────────────────────────────────
  const overview = useQuery<ProgressOverview>({
    queryKey: ['progress', 'overview', period],
    queryFn: () => api.get(`${ROUTES.PROG.overview}?period=${period}`),
  });

  // ── 2. Weekly bar chart (last 7 days) ───────────────────────────────────
  const weeklyBars = useQuery<SessionsResponse>({
    queryKey: ['progress', 'weekly-bars'],
    queryFn: () => api.get(`${ROUTES.PROG.sessions}?group_by=day&from=7d`),
    staleTime: 5 * 60 * 1000,
  });

  // ── 3. Pain trend (90 days) ──────────────────────────────────────────────
  const painTrend = useQuery<MetricsResponse>({
    queryKey: ['progress', 'pain-trend', trendRange],
    queryFn: () => api.get(`${ROUTES.PROG.metrics}?metric=pain_score&from=${trendFrom}`),
    staleTime: 10 * 60 * 1000,
  });

  // ── 4. Health trend ───────────────────────────────────────────────────
  const healthTrend = useQuery<MetricsResponse>({
    queryKey: ['progress', 'health-trend', trendRange],
    queryFn: () => api.get(`${ROUTES.PROG.metrics}?metric=health_score&from=${trendFrom}`),
    staleTime: 10 * 60 * 1000,
  });

  // ── 5. Heatmap (16 weeks) ────────────────────────────────────────────────
  const heatmap = useQuery<SessionsResponse>({
    queryKey: ['progress', 'heatmap'],
    queryFn: () => api.get(`${ROUTES.PROG.sessions}?group_by=day&from=16w`),
    staleTime: 5 * 60 * 1000,
  });

  // ── 6. Recent sessions (filter-sensitive) ───────────────────────────────
  const sessionFromParam: Record<string, string> = {
    today: '&from=today',
    week: '&from=7d',
    all: '',
  };
  const sessions = useQuery<SessionsResponse>({
    queryKey: ['progress', 'sessions', sessionFilter],
    queryFn: () =>
      api.get(`${ROUTES.PROG.sessions}?status=completed&limit=20${sessionFromParam[sessionFilter] || ''}`),
  });

  // ── 7. Badges (milestones) ───────────────────────────────────────────────
  const badges = useQuery<BadgesResponse>({
    queryKey: ['badges', 'user'],
    queryFn: () => api.get(ROUTES.BADGE.user),
    staleTime: 5 * 60 * 1000,
  });

  // ── 8. AI Insights (premium) ─────────────────────────────────────────────
  const aiInsights = useQuery<AiInsight[]>({
    queryKey: ['progress', 'ai-insights'],
    queryFn: () => api.get(ROUTES.PROG.aiInsights),
    staleTime: 5 * 60 * 1000,
  });

  const isLoading =
    overview.isLoading ||
    weeklyBars.isLoading ||
    painTrend.isLoading ||
    healthTrend.isLoading ||
    heatmap.isLoading ||
    sessions.isLoading ||
    badges.isLoading ||
    aiInsights.isLoading;

  return {
    // State
    period,
    setPeriod,
    sessionFilter,
    setSessionFilter,
    trendRange,
    setTrendRange,

    // Queries
    overview,
    weeklyBars,
    painTrend,
    healthTrend,
    heatmap,
    sessions,
    badges,
    aiInsights,

    // Derived
    isLoading,
  };
}
