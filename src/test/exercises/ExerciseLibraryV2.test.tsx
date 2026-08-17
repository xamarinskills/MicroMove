import React from 'react'
import { describe, it, expect, beforeEach, beforeAll, vi } from 'vitest'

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
  },
}))

// ── Auth store mock — simulate authenticated user ──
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

import { renderWithProviders, screen, waitFor } from '../utils'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import ExerciseLibraryV2 from '../../pages/ExerciseLibrary/ExerciseLibraryV2/ExerciseLibraryV2'

const BASE = 'http://localhost:5001'

const mockCategories = [
  { id: 'cat-1', slug: 'neck-upper-back', name: 'Neck & Upper Back', icon: '🦒', theme_color: '#C8F135' },
  { id: 'cat-2', slug: 'lower-back-core', name: 'Lower Back & Core', icon: '🐈', theme_color: '#35F1C8' }
]

const mockExercises = {
  exercises: [
    {
      id: 'ex-1',
      slug: 'chin-tucks',
      name: 'Chin Tucks',
      description: 'Gently retract chin to decompress cervical spine.',
      instructions: 'Sit tall.\nPull chin back.',
      category: mockCategories[0],
      difficulty: 'beginner' as const,
      duration_sec: 45,
      reps_default: 10,
      sets_default: 1,
      muscle_groups: ['Neck'],
      is_featured: true
    },
    {
      id: 'ex-2',
      slug: 'seated-cat-cow',
      name: 'Seated Cat-Cow',
      description: 'Arch and round spine.',
      instructions: 'Sit on edge.\nFlow cat cow.',
      category: mockCategories[1],
      difficulty: 'intermediate' as const,
      duration_sec: 60,
      reps_default: 8,
      sets_default: 1,
      muscle_groups: ['Back'],
      is_featured: false
    }
  ],
  total: 2,
  page: 1,
  limit: 20,
  total_pages: 1
}

const mockDashboardStats = {
  user: { id: 'user-123', email: 'alex@micromove.io', initials: 'AK', plan: 'pro' },
  stats: {
    breaks_today: 4,
    streak_days: 3,
    time_moved_minutes: 32
  }
}

beforeEach(() => {
  server.use(
    http.get(`${BASE}/api/exercises/categories`, () => {
      return HttpResponse.json({ success: true, data: mockCategories })
    }),
    http.get(`${BASE}/api/exercises`, () => {
      return HttpResponse.json({ success: true, data: mockExercises })
    }),
    http.get(`${BASE}/api/exercises/favourites`, () => {
      return HttpResponse.json({ success: true, data: [] })
    }),
    http.get(`${BASE}/api/dashboard`, () => {
      return HttpResponse.json({ success: true, data: mockDashboardStats })
    })
  )
})

describe('ExerciseLibraryV2 Component Tests', () => {
  it('renders the V2 dashboard layout and stats', async () => {
    renderWithProviders(<ExerciseLibraryV2 />)

    // Wait for the main elements to load
    await waitFor(() => {
      expect(screen.getByText("Today's Schedule Exercise")).toBeInTheDocument()
      expect(screen.getByText("Recommended for You")).toBeInTheDocument()
      expect(screen.getByText("All Exercises")).toBeInTheDocument()
    })
  })



  it('renders the Today Recommendation hero banner with metrics', async () => {
    renderWithProviders(<ExerciseLibraryV2 />)

    await waitFor(() => {
      // Chin Tucks is featured in our mock list
      expect(screen.getAllByText("Chin Tucks").length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText("Gently retract chin to decompress cervical spine.").length).toBeGreaterThanOrEqual(1)
    })
  })

  it('renders All Exercises list rows with linear progress elements', async () => {
    renderWithProviders(<ExerciseLibraryV2 />)

    await waitFor(() => {
      expect(screen.getAllByText("Seated Cat-Cow").length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText("Arch and round spine.").length).toBeGreaterThanOrEqual(1)
    })
  })

  it('renders Completed Today section with empty state when no exercises completed today', async () => {
    renderWithProviders(<ExerciseLibraryV2 />)

    await waitFor(() => {
      expect(screen.getByTestId("completed-recently-title")).toHaveTextContent("Completed Today")
      expect(screen.getByTestId("completed-recently-empty")).toBeInTheDocument()
      expect(screen.getByText("No completed exercises today")).toBeInTheDocument()
      expect(screen.getByTestId("completed-recently-start-btn")).toBeInTheDocument()
    })
  })

  it('renders completed exercise cards when exercises are completed today', async () => {
    const todayIso = new Date().toISOString()
    const mockDashboardWithCompletions = {
      ...mockDashboardStats,
      recent_activity: [
        {
          id: 'sess-101',
          title: 'Chin Tucks',
          completed: true,
          completed_at: todayIso,
          time_iso: todayIso,
          time: 'Today at 02:15 PM',
          exercise_slug: 'chin-tucks',
          duration_sec: 45,
          difficulty: 'beginner',
          category_name: 'Neck & Upper Back',
          xp_earned: 200
        }
      ]
    }

    server.use(
      http.get(`${BASE}/api/dashboard`, () => {
        return HttpResponse.json({ success: true, data: mockDashboardWithCompletions })
      })
    )

    renderWithProviders(<ExerciseLibraryV2 />)

    await waitFor(() => {
      expect(screen.getByTestId("completed-recently-title")).toHaveTextContent("Completed Today")
      expect(screen.getAllByTestId("completed-recently-card").length).toBe(1)
    })
  })
})
