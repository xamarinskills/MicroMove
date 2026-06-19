// src/test/dashboard/Dashboard.component.test.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Dashboard Component — Vitest + React Testing Library Unit/Integration Tests
//
// Tests every Dashboard sub-component in isolation and the full Dashboard
// page render in a JSDOM environment with MSW intercepting API calls.
// ─────────────────────────────────────────────────────────────────────────────

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, fireEvent, act } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { renderWithProviders } from '../utils'
import { server } from '../mocks/server'
import { mockDashboard, mockCalendar } from '../mocks/handlers'

// ── Supabase mock (must run before any import that touches supabase) ──────────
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

// ── Auth store mock — simulate authenticated user ─────────────────────────────
vi.mock('../../store/auth.store', () => ({
  useAuthStore: vi.fn((selector) => {
    const state = {
      user: {
        id: 'user-123',
        email: 'alex@micromove.io',
        display_name: 'Alex Kim',
        avatar_url: null,
        role: 'user',
        plan: 'pro',
      },
      isLoading: false,
      isAuthenticated: true,
      setUser: vi.fn(),
      clearUser: vi.fn(),
      refreshSession: vi.fn(),
    }
    return typeof selector === 'function' ? selector(state) : state
  }),
}))

// ── Import components AFTER mocks ─────────────────────────────────────────────
import { Routes, Route } from 'react-router-dom'
import AppLayout from '../../components/AppLayout'
import Dashboard from '../../pages/Dashboard/Dashboard'
import KPICards from '../../pages/Dashboard/components/KPICards'
import LiveBreakBanner from '../../pages/Dashboard/components/LiveBreakBanner'
import WeeklyChart from '../../pages/Dashboard/components/WeeklyChart'
import PainChart from '../../pages/Dashboard/components/PainChart'
import HealthScoreRing from '../../pages/Dashboard/components/HealthScoreRing'
import StreakCalendar from '../../pages/Dashboard/components/StreakCalendar'
import TodaySchedule from '../../pages/Dashboard/components/TodaySchedule'
import ActivityLog from '../../pages/Dashboard/components/ActivityLog'
import PainTracker from '../../pages/Dashboard/components/PainTracker'
import Topbar from '../../pages/Dashboard/components/Topbar'

// ─────────────────────────────────────────────────────────────────────────────
// Helper: clear localStorage before tests that test onboarding state
// ─────────────────────────────────────────────────────────────────────────────
beforeEach(() => {
  localStorage.clear()
})

// ─────────────────────────────────────────────────────────────────────────────
// 1. KPICards
// ─────────────────────────────────────────────────────────────────────────────
describe('KPICards component', () => {
  it('renders all 4 KPI cards', () => {
    renderWithProviders(<KPICards />)
    expect(document.querySelectorAll('.kpi-card').length).toBe(4)
  })

  it('renders "Breaks Today" label', () => {
    renderWithProviders(<KPICards />)
    expect(screen.getByText('Breaks Today')).toBeInTheDocument()
  })

  it('renders "Streak" label', () => {
    renderWithProviders(<KPICards />)
    expect(screen.getByText('Streak')).toBeInTheDocument()
  })

  it('renders "Pain Score" label', () => {
    renderWithProviders(<KPICards />)
    expect(screen.getByText('Pain Score')).toBeInTheDocument()
  })

  it('renders "Time Moved" label', () => {
    renderWithProviders(<KPICards />)
    expect(screen.getByText('Time Moved')).toBeInTheDocument()
  })

  it('renders bar fill elements for each KPI', () => {
    renderWithProviders(<KPICards />)
    const fills = document.querySelectorAll('.kpi-bar-fill')
    expect(fills.length).toBe(4)
  })

  it('each bar fill has a data-width attribute', () => {
    renderWithProviders(<KPICards />)
    const fills = document.querySelectorAll('.kpi-bar-fill')
    fills.forEach((el) => {
      const width = (el as HTMLElement).dataset.width
      expect(width).toBeTruthy()
      expect(Number(width)).toBeGreaterThan(0)
    })
  })

  it('delta indicators are rendered', () => {
    renderWithProviders(<KPICards />)
    const deltas = document.querySelectorAll('.kpi-delta')
    expect(deltas.length).toBe(4)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 2. LiveBreakBanner
// ─────────────────────────────────────────────────────────────────────────────
describe('LiveBreakBanner component', () => {
  it('renders the banner container', () => {
    renderWithProviders(<LiveBreakBanner />)
    expect(document.querySelector('.live-card')).toBeInTheDocument()
  })

  it('shows "Next Break In" badge', () => {
    renderWithProviders(<LiveBreakBanner />)
    expect(screen.getByText(/Next Break In/i)).toBeInTheDocument()
  })

  it('shows the exercise title', () => {
    renderWithProviders(<LiveBreakBanner />)
    expect(screen.getByText(/Seated Cat-Cow/i)).toBeInTheDocument()
  })

  it('renders the countdown timer in MM:SS format', () => {
    renderWithProviders(<LiveBreakBanner />)
    const timer = document.querySelector('.live-timer')
    expect(timer).toBeInTheDocument()
    expect(timer?.textContent).toMatch(/^\d+:\d{2}$/)
  })

  it('renders "Start Early" button', () => {
    renderWithProviders(<LiveBreakBanner />)
    expect(screen.getByRole('button', { name: /Start Early/i })).toBeInTheDocument()
  })

  it('countdown timer counts down over time', () => {
    vi.useFakeTimers()
    renderWithProviders(<LiveBreakBanner />)
    const before = document.querySelector('.live-timer')?.textContent ?? ''
    // Advance 5 seconds synchronously
    act(() => { vi.advanceTimersByTime(5000) })
    const after = document.querySelector('.live-timer')?.textContent ?? ''
    // Either timer went down OR it wrapped — either way it changed
    expect(after).not.toBe(before)
    vi.useRealTimers()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 3. Topbar
// ─────────────────────────────────────────────────────────────────────────────
describe('Topbar component', () => {
  it('renders the greeting heading', () => {
    renderWithProviders(<Topbar />)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  })

  it('renders today date string', () => {
    renderWithProviders(<Topbar />)
    // The date string contains a weekday
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    const heading = document.querySelector('.topbar-left p')?.textContent ?? ''
    expect(days.some(d => heading.includes(d))).toBe(true)
  })

  it('renders "Export Report" button', () => {
    renderWithProviders(<Topbar />)
    expect(screen.getByRole('button', { name: /Export Report/i })).toBeInTheDocument()
  })

  it('renders "Start Break Now" primary button', () => {
    renderWithProviders(<Topbar />)
    expect(screen.getByRole('button', { name: /Start Break Now/i })).toBeInTheDocument()
  })

  it('renders notification bell', () => {
    renderWithProviders(<Topbar />)
    expect(document.querySelector('.tb-notif')).toBeInTheDocument()
  })

  it('renders notification badge with count', () => {
    renderWithProviders(<Topbar />)
    const badge = document.querySelector('.tb-notif-badge')
    expect(badge).toBeInTheDocument()
    expect(Number(badge?.textContent)).toBeGreaterThan(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 4. WeeklyChart
// ─────────────────────────────────────────────────────────────────────────────
describe('WeeklyChart component', () => {
  it('renders the card title', () => {
    renderWithProviders(<WeeklyChart />)
    expect(screen.getByText(/Weekly Breaks Completed/i)).toBeInTheDocument()
  })

  it('renders W, M, 3M tab buttons', () => {
    renderWithProviders(<WeeklyChart />)
    expect(screen.getByRole('button', { name: 'W' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'M' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '3M' })).toBeInTheDocument()
  })

  it('W tab is active by default', () => {
    renderWithProviders(<WeeklyChart />)
    expect(screen.getByRole('button', { name: 'W' })).toHaveClass('active')
  })

  it('clicking M tab makes M active and W inactive', () => {
    renderWithProviders(<WeeklyChart />)
    fireEvent.click(screen.getByRole('button', { name: 'M' }))
    expect(screen.getByRole('button', { name: 'M' })).toHaveClass('active')
    expect(screen.getByRole('button', { name: 'W' })).not.toHaveClass('active')
  })

  it('clicking 3M tab makes 3M active', () => {
    renderWithProviders(<WeeklyChart />)
    fireEvent.click(screen.getByRole('button', { name: '3M' }))
    expect(screen.getByRole('button', { name: '3M' })).toHaveClass('active')
  })

  it('renders bar chart columns for each day', () => {
    renderWithProviders(<WeeklyChart />)
    const bars = document.querySelectorAll('.bar-col')
    expect(bars.length).toBeGreaterThanOrEqual(5)
  })

  it('renders chart legend with Completed and Below target', () => {
    renderWithProviders(<WeeklyChart />)
    expect(screen.getByText('Completed')).toBeInTheDocument()
    expect(screen.getByText('Below target')).toBeInTheDocument()
  })

  it('Today column is labeled correctly', () => {
    renderWithProviders(<WeeklyChart />)
    const todayLabels = document.querySelectorAll('.bar-day.today-label')
    expect(todayLabels.length).toBe(1)
    expect(todayLabels[0].textContent).toBe('Today')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 5. PainChart
// ─────────────────────────────────────────────────────────────────────────────
describe('PainChart component', () => {
  it('renders the card title', () => {
    renderWithProviders(<PainChart />)
    expect(screen.getByText(/Pain Reduction Over Time/i)).toBeInTheDocument()
  })

  it('renders subtitle', () => {
    renderWithProviders(<PainChart />)
    expect(screen.getByText(/Self-reported pain score/i)).toBeInTheDocument()
  })

  it('renders 30d and 90d tab buttons', () => {
    renderWithProviders(<PainChart />)
    expect(screen.getByRole('button', { name: '30d' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '90d' })).toBeInTheDocument()
  })

  it('30d tab is active by default', () => {
    renderWithProviders(<PainChart />)
    expect(screen.getByRole('button', { name: '30d' })).toHaveClass('active')
  })

  it('clicking 90d switches active tab', () => {
    renderWithProviders(<PainChart />)
    fireEvent.click(screen.getByRole('button', { name: '90d' }))
    expect(screen.getByRole('button', { name: '90d' })).toHaveClass('active')
    expect(screen.getByRole('button', { name: '30d' })).not.toHaveClass('active')
  })

  it('renders SVG pain line chart', () => {
    renderWithProviders(<PainChart />)
    expect(document.querySelector('.pain-svg')).toBeInTheDocument()
    expect(document.querySelector('.pain-line')).toBeInTheDocument()
  })

  it('renders pain insight text', () => {
    renderWithProviders(<PainChart />)
    expect(screen.getByText(/pain score dropped/i)).toBeInTheDocument()
  })

  it('renders x-axis date labels', () => {
    renderWithProviders(<PainChart />)
    expect(screen.getByText('Mar 1')).toBeInTheDocument()
    expect(screen.getByText('Mar 27')).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 6. HealthScoreRing
// ─────────────────────────────────────────────────────────────────────────────
describe('HealthScoreRing component', () => {
  it('renders card title', () => {
    renderWithProviders(<HealthScoreRing />)
    expect(screen.getByText('Health Score')).toBeInTheDocument()
  })

  it('renders the SVG ring', () => {
    renderWithProviders(<HealthScoreRing />)
    expect(document.querySelector('.score-svg')).toBeInTheDocument()
  })

  it('renders "out of 100" label', () => {
    renderWithProviders(<HealthScoreRing />)
    expect(screen.getByText('out of 100')).toBeInTheDocument()
  })

  it('renders Consistency breakdown item', () => {
    renderWithProviders(<HealthScoreRing />)
    expect(screen.getByText('Consistency')).toBeInTheDocument()
  })

  it('renders Day Streak breakdown item', () => {
    renderWithProviders(<HealthScoreRing />)
    expect(screen.getByText('Day Streak')).toBeInTheDocument()
  })

  it('score animates from 0 to 85 over time', () => {
    vi.useFakeTimers()
    renderWithProviders(<HealthScoreRing />)
    const numEl = () => document.querySelector('.score-num')

    // Initially 0
    expect(numEl()?.textContent).toBe('0')

    // Advance 3 seconds synchronously (85 steps × 25ms = 2125ms, so 3s is enough)
    act(() => { vi.advanceTimersByTime(3000) })

    // Score should now be at 85 (synchronous after fake timer advance)
    expect(numEl()?.textContent).toBe('85')
    vi.useRealTimers()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 7. StreakCalendar
// ─────────────────────────────────────────────────────────────────────────────
describe('StreakCalendar component', () => {
  it('renders the card title', () => {
    renderWithProviders(<StreakCalendar />)
    expect(screen.getByText(/March Streak/i)).toBeInTheDocument()
  })

  it('renders the completion count', () => {
    renderWithProviders(<StreakCalendar />)
    expect(screen.getByText(/22\/27/i)).toBeInTheDocument()
  })

  it('renders 7 day-of-week labels', () => {
    renderWithProviders(<StreakCalendar />)
    const labels = document.querySelectorAll('.streak-day-label')
    expect(labels.length).toBe(7)
  })

  it('renders calendar day cells', () => {
    renderWithProviders(<StreakCalendar />)
    const days = document.querySelectorAll('.streak-day')
    expect(days.length).toBeGreaterThan(20)
  })

  it('has cells with "done" class for completed days', () => {
    renderWithProviders(<StreakCalendar />)
    const done = document.querySelectorAll('.streak-day.done')
    expect(done.length).toBeGreaterThan(0)
  })

  it('has exactly one "today-streak" cell for today', () => {
    renderWithProviders(<StreakCalendar />)
    const today = document.querySelectorAll('.today-streak')
    expect(today.length).toBe(1)
  })

  it('renders best streak badge', () => {
    renderWithProviders(<StreakCalendar />)
    expect(screen.getByText(/Best: 14d/i)).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 8. TodaySchedule
// ─────────────────────────────────────────────────────────────────────────────
describe('TodaySchedule component', () => {
  it("renders Today's Schedule heading", () => {
    renderWithProviders(<TodaySchedule />)
    expect(screen.getByText(/Today's Schedule/i)).toBeInTheDocument()
  })

  it('renders schedule info subtitle', () => {
    renderWithProviders(<TodaySchedule />)
    expect(screen.getByText(/9 breaks/i)).toBeInTheDocument()
  })

  it('renders timeline items', () => {
    renderWithProviders(<TodaySchedule />)
    const items = document.querySelectorAll('.sched-item')
    expect(items.length).toBeGreaterThanOrEqual(4)
  })

  it('renders "Done" status badge for completed items', () => {
    renderWithProviders(<TodaySchedule />)
    const doneBadges = document.querySelectorAll('.sched-status-done')
    expect(doneBadges.length).toBeGreaterThan(0)
  })

  it('renders "Now" status badge for current item', () => {
    renderWithProviders(<TodaySchedule />)
    const nowBadge = document.querySelector('.sched-status-now')
    expect(nowBadge).toBeInTheDocument()
  })

  it('renders the "Cat-Cow" exercise as the current break', () => {
    renderWithProviders(<TodaySchedule />)
    expect(screen.getByText(/Cat-Cow/i)).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 9. ActivityLog
// ─────────────────────────────────────────────────────────────────────────────
describe('ActivityLog component', () => {
  it('renders "Recent Activity" title', () => {
    renderWithProviders(<ActivityLog />)
    expect(screen.getByText('Recent Activity')).toBeInTheDocument()
  })

  it('renders activity list items', () => {
    renderWithProviders(<ActivityLog />)
    const items = document.querySelectorAll('.log-item')
    expect(items.length).toBeGreaterThanOrEqual(3)
  })

  it('renders "View All" button', () => {
    renderWithProviders(<ActivityLog />)
    expect(screen.getByRole('button', { name: /View All/i })).toBeInTheDocument()
  })

  it('each activity has an icon', () => {
    renderWithProviders(<ActivityLog />)
    const icons = document.querySelectorAll('.log-icon')
    expect(icons.length).toBeGreaterThan(0)
  })

  it('each activity has a timestamp', () => {
    renderWithProviders(<ActivityLog />)
    const times = document.querySelectorAll('.log-time')
    expect(times.length).toBeGreaterThan(0)
  })

  it('each activity has a checkmark indicator', () => {
    renderWithProviders(<ActivityLog />)
    const checks = document.querySelectorAll('.log-check')
    expect(checks.length).toBeGreaterThan(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 10. PainTracker
// ─────────────────────────────────────────────────────────────────────────────
describe('PainTracker component', () => {
  it('renders "Pain Tracker" title', () => {
    renderWithProviders(<PainTracker />)
    expect(screen.getByText('Pain Tracker')).toBeInTheDocument()
  })

  it('renders pain items list', () => {
    renderWithProviders(<PainTracker />)
    const items = document.querySelectorAll('.pain-item')
    expect(items.length).toBeGreaterThanOrEqual(3)
  })

  it('renders "Update" button', () => {
    renderWithProviders(<PainTracker />)
    expect(screen.getByRole('button', { name: /Update/i })).toBeInTheDocument()
  })

  it('renders Tech Neck entry', () => {
    renderWithProviders(<PainTracker />)
    expect(screen.getByText(/Tech Neck/i)).toBeInTheDocument()
  })

  it('renders before vs. now score columns', () => {
    renderWithProviders(<PainTracker />)
    const before = document.querySelectorAll('.pain-before')
    const after = document.querySelectorAll('.pain-after')
    expect(before.length).toBeGreaterThan(0)
    expect(after.length).toBeGreaterThan(0)
  })

  it('renders progress bars for pain items', () => {
    renderWithProviders(<PainTracker />)
    const bars = document.querySelectorAll('.pain-prog-fill')
    expect(bars.length).toBeGreaterThan(0)
  })

  it('renders the tip text', () => {
    renderWithProviders(<PainTracker />)
    expect(screen.getByText(/Tip:/i)).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 11. Full Dashboard component integration
// ─────────────────────────────────────────────────────────────────────────────
describe('Dashboard full page integration', () => {
  const renderDashboard = () => {
    return renderWithProviders(
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>
      </Routes>,
      { initialPath: '/dashboard' }
    )
  }

  it('renders the outer dashboard-layout wrapper', async () => {
    renderDashboard()
    await waitFor(() => {
      expect(document.querySelector('.dashboard-layout')).toBeInTheDocument()
    })
  })

  it('renders sidebar', async () => {
    renderDashboard()
    await waitFor(() => {
      expect(document.querySelector('aside.sidebar')).toBeInTheDocument()
    })
  })

  it('renders main content area', async () => {
    renderDashboard()
    await waitFor(() => {
      expect(document.querySelector('.dash-main')).toBeInTheDocument()
    })
  })

  it('renders all 4 KPI cards', async () => {
    renderDashboard()
    await waitFor(() => {
      expect(document.querySelectorAll('.kpi-card').length).toBe(4)
    })
  })

  it('renders onboarding card when localStorage has no completion flag', async () => {
    localStorage.removeItem('onboarding_complete')
    localStorage.removeItem('onboarding_data')
    renderDashboard()
    await waitFor(() => {
      expect(document.querySelector('.onboard-card')).toBeInTheDocument()
    })
  })

  it('hides onboarding card when onboarding_complete=true', async () => {
    localStorage.setItem('onboarding_complete', 'true')
    renderDashboard()
    await waitFor(() => {
      expect(document.querySelector('.onboard-card')).not.toBeInTheDocument()
    })
  })

  it('shows "Start Setup →" link when no onboarding data', async () => {
    localStorage.removeItem('onboarding_complete')
    localStorage.removeItem('onboarding_data')
    renderDashboard()
    expect(await screen.findByRole('link', { name: /Start Setup/i })).toBeInTheDocument()
  })

  it('shows "Resume Step 2 →" link when partial onboarding data exists', async () => {
    localStorage.removeItem('onboarding_complete')
    localStorage.setItem('onboarding_data', JSON.stringify({ name: 'Alex' }))
    renderDashboard()
    expect(await screen.findByRole('link', { name: /Resume Step 2/i })).toBeInTheDocument()
  })

  it('main grid renders left and right columns', async () => {
    renderDashboard()
    await waitFor(() => {
      expect(document.querySelector('.main-grid-left')).toBeInTheDocument()
      expect(document.querySelector('.main-grid-right')).toBeInTheDocument()
    })
  })

  it('activity row renders at the bottom', async () => {
    renderDashboard()
    await waitFor(() => {
      expect(document.querySelector('.activity-row')).toBeInTheDocument()
    })
  })
})

// NOTE: useDashboard hook tests live in useDashboard.test.tsx
// They are kept in their own file so the Supabase vi.mock isolation is clean.
