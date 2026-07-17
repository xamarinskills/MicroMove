// src/test/dashboard/PrintableReport.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import React from 'react'
import PrintableReport from '../../components/PrintableReport'

describe('PrintableReport Component', () => {
  const mockDashboardData = {
    user: {
      display_name: 'Alex Kim',
      initials: 'AK',
      plan: 'pro'
    },
    stats: {
      breaks_today: 45,
      breaks_target: 63,
      streak_days: 14,
      pain_score: 3.2,
      pain_from: 7.4,
      time_moved_minutes: 68
    },
    health_score: {
      score: 85,
      consistency_pct: 71
    },
    weekly_progress: [
      { day: 'Mon', breaks: 5 },
      { day: 'Tue', breaks: 7 },
      { day: 'Wed', breaks: 8 },
      { day: 'Thu', breaks: 6 },
      { day: 'Fri', breaks: 9 },
      { day: 'Sat', breaks: 4 },
      { day: 'Sun', breaks: 6 }
    ],
    pain_tracker: [
      { name: 'Neck', score_now: 5 },
      { name: 'Lower back', score_now: 3 },
      { name: 'Wrist', score_now: 4 },
      { name: 'Hip', score_now: 2 }
    ]
  }

  it('renders the printable report wrapper', () => {
    const { container } = render(<PrintableReport dashboardData={mockDashboardData} />)
    const wrapper = container.querySelector('.printable-report-wrapper')
    expect(wrapper).toBeInTheDocument()
  })

  it('renders exactly 11 pages', () => {
    const { container } = render(<PrintableReport dashboardData={mockDashboardData} />)
    const pages = container.querySelectorAll('.report-page')
    expect(pages).toHaveLength(11)
  })

  it('renders the cover page with correct title and subtitle', () => {
    render(<PrintableReport dashboardData={mockDashboardData} />)
    expect(screen.getByText(/Weekly AI Wellness/i)).toBeInTheDocument()
    expect(screen.getByText(/AI-generated posture, movement, pain/i)).toBeInTheDocument()
  })

  it('renders the user details (name and initials) on the cover page', () => {
    render(<PrintableReport dashboardData={mockDashboardData} />)
    expect(screen.getAllByText(/Alex Kim/i)).toHaveLength(3) // Cover user-name, Exec summary text, and Leaderboard row
    expect(screen.getByText('AK')).toBeInTheDocument()
    expect(screen.getByText(/Desk-bound professional - PRO Plan/i)).toBeInTheDocument()
  })

  it('renders all sections and page headers', () => {
    render(<PrintableReport dashboardData={mockDashboardData} />)
    expect(screen.getByText('Executive Summary')).toBeInTheDocument()
    expect(screen.getByText('Movement Analytics')).toBeInTheDocument()
    expect(screen.getByText('Health Insights')).toBeInTheDocument()
    expect(screen.getByText('Pain Analysis')).toBeInTheDocument()
    expect(screen.getByText('Exercise Analytics')).toBeInTheDocument()
    expect(screen.getByText('Achievements')).toBeInTheDocument()
    expect(screen.getByText('AI Wellness Analysis')).toBeInTheDocument()
    expect(screen.getByText('Personalized Recommendations')).toBeInTheDocument()
    expect(screen.getByText('Monthly Comparison')).toBeInTheDocument()
    expect(screen.getAllByText('Closing report').length).toBeGreaterThan(0)
  })
})
