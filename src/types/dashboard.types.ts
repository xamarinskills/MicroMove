// src/types/dashboard.types.ts
// TypeScript interfaces for the dashboard API response.
// Derived from the JSDoc types in api.types.js + API guide.

import type { UserPlan } from './api.types'

// Re-export for convenience
export type { UserPlan }

// ---------------------------------------------------------------------------
// Shared sub-shapes
// ---------------------------------------------------------------------------

export interface DashboardUser {
  id:           string
  display_name: string
  avatar_url:   string | null
  plan:         UserPlan
  initials:     string  // e.g. "AK" — derived server-side or computed
}

export interface DashboardStats {
  breaks_today:         number
  breaks_target:        number
  streak_days:          number
  pain_score:           number
  time_moved_minutes:   number
  // Deltas for KPI cards
  breaks_delta:         number   // e.g. +2 vs yesterday
  streak_is_best:       boolean
  pain_from:            number   // previous pain score for comparison
  time_goal_minutes:    number
}

export interface NextSession {
  id:            string
  title:         string
  description:   string
  scheduled_at:  string   // ISO 8601
  duration_secs: number
}

export interface WeeklyProgress {
  day:                string    // "Mon" | "Tue" etc.
  value:              number    // 0–100 percentage of target
  breaks:             number    // actual count
  target:             number
  is_today:           boolean
  is_future:          boolean
  health_gained?:     number    // dynamic health points earned
  pain_reduction_pct?: number   // dynamic pain reduction %
}

export interface HealthScore {
  score:            number   // 0–100
  change_this_week: number
  consistency_pct:  number
  avg_breaks_day:   number
  pain_avg:         number
  streak_days:      number
}

export interface PainTrend {
  date:  string  // "YYYY-MM-DD"
  score: number  // 0–10
}

export interface TodaySession {
  id:              string
  time:            string   // "9:00 AM"
  exercise:        string
  status:          'scheduled' | 'in_progress' | 'completed' | 'skipped' | 'cancelled'
  duration_secs:   number
}

export interface RecentActivity {
  id:             string
  icon:           string
  icon_color:     string
  title:          string
  meta:           string
  time:           string    // e.g. "Today at 2:30 PM"
  time_iso?:      string    // ISO 8601 timestamp
  completed:      boolean
  // Enriched exercise fields (populated when metadata.exercise_id is available)
  exercise_id?:   string | null
  exercise_slug?: string | null
  duration_sec?:  number
  difficulty?:    'beginner' | 'intermediate' | 'advanced'
  category_name?: string
  category_icon?: string
  xp_earned?:     number
}

export interface PainTrackerEntry {
  id:          string
  name:        string
  icon:        string
  score_before: number
  score_now:    number
  reduction_pct: number
  trend:        'improving' | 'neutral' | 'worsening'
}

// ---------------------------------------------------------------------------
// Root dashboard response
// ---------------------------------------------------------------------------

export interface HydrationTelemetry {
  today_intake_ml: number;
  daily_goal_ml: number;
  glasses_today: number;
  target_glasses: number;
  glass_size_ml: number;
}

export interface DashboardData {
  user:             DashboardUser
  stats:            DashboardStats
  next_session:     NextSession | null
  weekly_progress:  WeeklyProgress[]
  monthly_progress?: WeeklyProgress[]
  six_month_progress?: WeeklyProgress[]
  health_score:     HealthScore | null
  pain_trend:       PainTrend[]
  today_schedule:   TodaySession[]
  recent_activity:  RecentActivity[]
  pain_tracker:     PainTrackerEntry[]
  hydration?:       HydrationTelemetry
  widget_layout?:   string[]
}

// ---------------------------------------------------------------------------
// Streak calendar (separate endpoint)
// ---------------------------------------------------------------------------

export interface StreakCalendarData {
  current_month:   string    // "March 2025"
  year_month:      string    // "2025-03"
  completed_dates: string[]  // ["2025-03-01", "2025-03-02", ...]
  total_days:      number
  completed_count: number
  best_streak:     number
  first_day_of_week: number  // 0 = Monday, 6 = Sunday
}
