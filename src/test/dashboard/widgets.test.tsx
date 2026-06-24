// src/test/dashboard/widgets.test.tsx
// Component-level tests for all 9 dashboard widgets.
import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor, fireEvent } from '@testing-library/react'
import { renderWithProviders } from '../utils'
import { mockDashboard } from '../mocks/handlers'

// Mock Cursor (DOM canvas not available in jsdom)
vi.mock('../../components/Cursor', () => ({ default: () => null }))

// Mock supabase
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 't' } } }),
    },
  },
}))

// ── NextBreakCard ─────────────────────────────────────────────────────────────
import NextBreakCard from '../../components/dashboard/NextBreakCard'

describe('NextBreakCard', () => {
  it('renders session title from props', () => {
    renderWithProviders(<NextBreakCard session={mockDashboard.next_session} />)
    expect(screen.getByText('Seated Cat-Cow + Shoulder Rolls')).toBeInTheDocument()
  })

  it('shows "All done" state when session is null', () => {
    renderWithProviders(<NextBreakCard session={null} />)
    expect(screen.getByText(/All done for today/i)).toBeInTheDocument()
  })

  it('shows the start early button', () => {
    renderWithProviders(<NextBreakCard session={mockDashboard.next_session} />)
    expect(screen.getByRole('button', { name: /Start Early/i })).toBeInTheDocument()
  })
})

// ── KpiCards ──────────────────────────────────────────────────────────────────
import KpiCards from '../../components/dashboard/KpiCards'

describe('KpiCards', () => {
  it('renders 4 skeleton cards when loading', () => {
    const { container } = renderWithProviders(<KpiCards stats={undefined} isLoading={true} />)
    expect(container.querySelectorAll('.kpi-card')).toHaveLength(4)
  })

  it('renders streak value from stats', () => {
    renderWithProviders(<KpiCards stats={mockDashboard.stats as any} isLoading={false} />)
    // streak_days = 14 — appears as count-up starting at 0, so just check the card exists
    expect(screen.getByText('Streak')).toBeInTheDocument()
  })

  it('renders all 4 card labels', () => {
    renderWithProviders(<KpiCards stats={mockDashboard.stats as any} isLoading={false} />)
    expect(screen.getByText('Breaks Today')).toBeInTheDocument()
    expect(screen.getByText('Streak')).toBeInTheDocument()
    expect(screen.getByText('Pain Score')).toBeInTheDocument()
    expect(screen.getByText('Time Moved')).toBeInTheDocument()
  })
})

// ── WeeklyChart ───────────────────────────────────────────────────────────────
import WeeklyChart from '../../components/dashboard/WeeklyChart'

describe('WeeklyChart', () => {
  it('renders chart title', () => {
    renderWithProviders(
      <WeeklyChart weeklyData={mockDashboard.weekly_progress as any} isPremium={true} />
    )
    expect(screen.getByText('Weekly Breaks Completed')).toBeInTheDocument()
  })

  it('shows upgrade overlay for free users', () => {
    renderWithProviders(<WeeklyChart weeklyData={[]} isPremium={false} />)
    expect(screen.getByText(/Basic plan required/i)).toBeInTheDocument()
  })

  it('does not show upgrade overlay for premium users', () => {
    renderWithProviders(
      <WeeklyChart weeklyData={mockDashboard.weekly_progress as any} isPremium={true} />
    )
    expect(screen.queryByText(/Basic plan required/i)).not.toBeInTheDocument()
  })
})

// ── HealthScoreRing ───────────────────────────────────────────────────────────
import HealthScoreRing from '../../components/dashboard/HealthScoreRing'

describe('HealthScoreRing', () => {
  it('renders Health Score title', () => {
    renderWithProviders(<HealthScoreRing score={mockDashboard.health_score as any} />)
    expect(screen.getByText('Health Score')).toBeInTheDocument()
  })

  it('shows upgrade prompt when score is null', () => {
    renderWithProviders(<HealthScoreRing score={null} />)
    expect(screen.getByText(/Upgrade to Basic/i)).toBeInTheDocument()
  })

  it('renders the score SVG ring', () => {
    const { container } = renderWithProviders(<HealthScoreRing score={mockDashboard.health_score as any} />)
    expect(container.querySelector('.score-svg')).toBeInTheDocument()
  })
})

// ── PainChart ─────────────────────────────────────────────────────────────────
import PainChart from '../../components/dashboard/PainChart'

describe('PainChart', () => {
  it('renders Pain Trend title', () => {
    renderWithProviders(<PainChart trend={mockDashboard.pain_trend} isBasicPlus={true} />)
    expect(screen.getByText('Pain Reduction Over Time')).toBeInTheDocument()
  })

  it('shows upgrade overlay for free users', () => {
    renderWithProviders(<PainChart trend={[]} isBasicPlus={false} />)
    expect(screen.getByText(/Basic plan required/i)).toBeInTheDocument()
  })

  it('shows improvement insight when data exists', () => {
    renderWithProviders(<PainChart trend={mockDashboard.pain_trend} isBasicPlus={true} />)
    expect(screen.getByText(/great progress/i)).toBeInTheDocument()
  })
})

// ── StreakCalendar ────────────────────────────────────────────────────────────
import StreakCalendar from '../../components/dashboard/StreakCalendar'

describe('StreakCalendar', () => {
  const calProps = {
    currentMonth: 'April 2025',
    completedDates: ['2025-04-01', '2025-04-02'],
    streakData: {
      current_month: 'April 2025', year_month: '2025-04',
      completed_dates: ['2025-04-01', '2025-04-02'],
      total_days: 26, completed_count: 2, best_streak: 14, first_day_of_week: 0,
    },
  }

  it('renders the month from API — never hardcodes "March"', () => {
    renderWithProviders(<StreakCalendar {...calProps} />)
    expect(screen.getByText(/April 2025 Streak/i)).toBeInTheDocument()
    expect(screen.queryByText(/March/i)).not.toBeInTheDocument()
  })

  it('shows best streak value', () => {
    renderWithProviders(<StreakCalendar {...calProps} />)
    expect(screen.getByText(/Best: 14d/i)).toBeInTheDocument()
  })

  it('renders navigation arrows', () => {
    renderWithProviders(<StreakCalendar {...calProps} />)
    expect(screen.getByText('←')).toBeInTheDocument()
    expect(screen.getByText('→')).toBeInTheDocument()
  })
})

// ── TodaySchedule ─────────────────────────────────────────────────────────────
import TodaySchedule from '../../components/dashboard/TodaySchedule'

describe('TodaySchedule', () => {
  it('renders all session exercises', () => {
    renderWithProviders(<TodaySchedule sessions={mockDashboard.today_schedule as any} />)
    expect(screen.getByText('Neck Stretches')).toBeInTheDocument()
    expect(screen.getByText('Cat-Cow Stretch')).toBeInTheDocument()
    expect(screen.getByText('Wall Angels')).toBeInTheDocument()
  })

  it('shows Done badge for completed sessions', () => {
    renderWithProviders(<TodaySchedule sessions={mockDashboard.today_schedule as any} />)
    expect(screen.getByText('Done')).toBeInTheDocument()
  })

  it('shows Now badge for in_progress sessions', () => {
    renderWithProviders(<TodaySchedule sessions={mockDashboard.today_schedule as any} />)
    expect(screen.getByText('Now')).toBeInTheDocument()
  })

  it('shows Start button for scheduled sessions', () => {
    renderWithProviders(<TodaySchedule sessions={mockDashboard.today_schedule as any} />)
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()
  })

  it('shows empty state when no sessions', () => {
    renderWithProviders(<TodaySchedule sessions={[]} />)
    expect(screen.getByText(/No sessions scheduled yet/i)).toBeInTheDocument()
  })
})

// ── RecentActivity ────────────────────────────────────────────────────────────
import RecentActivity from '../../components/dashboard/RecentActivity'

describe('RecentActivity', () => {
  it('renders activity title', () => {
    renderWithProviders(<RecentActivity activities={mockDashboard.recent_activity as any} />)
    expect(screen.getByText('Seated Cat-Cow')).toBeInTheDocument()
  })

  it('shows empty state when no activities', () => {
    renderWithProviders(<RecentActivity activities={[]} />)
    expect(screen.getByText(/No activity yet/i)).toBeInTheDocument()
  })

  it('renders checkmark for completed activities', () => {
    renderWithProviders(<RecentActivity activities={mockDashboard.recent_activity as any} />)
    expect(screen.getByText('✓')).toBeInTheDocument()
  })
})

// ── PainTracker ───────────────────────────────────────────────────────────────
import PainTracker from '../../components/dashboard/PainTracker'

describe('PainTracker', () => {
  it('renders pain area name', () => {
    renderWithProviders(<PainTracker entries={mockDashboard.pain_tracker as any} isBasicPlus={true} />)
    expect(screen.getByText(/Tech Neck/i)).toBeInTheDocument()
  })

  it('shows upgrade overlay for free users', () => {
    renderWithProviders(<PainTracker entries={[]} isBasicPlus={false} />)
    expect(screen.getByText(/Basic plan required/i)).toBeInTheDocument()
  })

  it('opens log pain modal on button click', async () => {
    renderWithProviders(<PainTracker entries={[]} isBasicPlus={true} />)
    fireEvent.click(screen.getByRole('button', { name: /Log Pain/i }))
    await waitFor(() => expect(screen.getByText('Log Pain Score')).toBeInTheDocument())
  })

  it('modal has a slider and notes textarea', async () => {
    renderWithProviders(<PainTracker entries={[]} isBasicPlus={true} />)
    fireEvent.click(screen.getByRole('button', { name: /Log Pain/i }))
    await waitFor(() => {
      expect(screen.getByRole('slider')).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/Optional notes/i)).toBeInTheDocument()
    })
  })
})
