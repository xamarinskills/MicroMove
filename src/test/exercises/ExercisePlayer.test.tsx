import React from 'react'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderWithProviders, screen, waitFor, fireEvent, act } from '../utils'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import ExercisePlayer from '../../pages/ExercisePlayer/ExercisePlayer'

const BASE = 'http://localhost:5001'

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
    }
    return typeof selector === 'function' ? selector(state) : state
  }),
}))

// Mock standard HTMLMediaElement behavior since JSDOM doesn't support play/pause
window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
window.HTMLMediaElement.prototype.pause = vi.fn()

// Mock getUserMedia
Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: vi.fn().mockResolvedValue({
      getTracks: () => [
        {
          stop: vi.fn(),
        },
      ],
    }),
  },
  writable: true,
})

// Mock useParams to return a valid exercise ID
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<any>('react-router-dom')
  return {
    ...actual,
    useParams: () => ({ id: 'ex-123' }),
  }
})

const mockExercise = {
  id: 'ex-123',
  slug: 'wall-angels',
  name: 'Wall Angels',
  description: 'Perform wall angels to activate upper back musculature.',
  instructions: 'Stand against wall.\nSlide arms up and down.',
  steps_json: [
    { text: 'Stand against wall.', order: 1 },
    { text: 'Slide arms up and down.', order: 2 },
  ],
  category: { id: 'cat-1', name: 'Neck & Upper Back', icon: '🦒' },
  difficulty: 'beginner',
  duration_sec: 20, // keep short for testing
  reps_default: 10,
  sets_default: 1,
  muscle_groups: ['rhomboids', 'upper_trapezius'],
  pain_areas: ['Upper Back', 'Shoulders'],
  metadata: {
    calories: 12,
    met: 1.5,
    desk_friendly: true,
    pain_relief_rating: 5,
  },
  media: [
    {
      id: 'med-1',
      url: 'https://yibuufuvvxdlltagsaex.supabase.co/storage/v1/object/public/exercises/wall-angels/thumbnail.webp',
      type: 'thumbnail',
      is_primary: true,
      sort_order: 1,
    },
  ],
  is_featured: true,
}

// Track API calls
let sessionCreated = false
let sessionExerciseCreated = false
let sessionCompleted = false
let progressLogged = false

beforeEach(() => {
  sessionCreated = false
  sessionExerciseCreated = false
  sessionCompleted = false
  progressLogged = false

  server.use(
    http.get(`${BASE}/api/exercises/ex-123`, () => {
      return HttpResponse.json({ success: true, data: mockExercise })
    }),
    http.post(`${BASE}/api/schedule/sessions`, () => {
      sessionCreated = true
      return HttpResponse.json({ success: true, data: { id: 'session-456' } })
    }),
    http.post(`${BASE}/api/schedule/sessions/session-456/exercises`, () => {
      sessionExerciseCreated = true
      return HttpResponse.json({ success: true, data: { success: true } })
    }),
    http.patch(`${BASE}/api/dashboard/sessions/session-456/complete`, () => {
      sessionCompleted = true
      return HttpResponse.json({ success: true, data: { xp_earned: 25 } })
    }),
    http.post(`${BASE}/api/progress`, () => {
      progressLogged = true
      return HttpResponse.json({ success: true, data: { success: true } })
    })
  )
})

afterEach(() => {
  vi.useRealTimers()
})

beforeEach(() => {
  localStorage.clear()
})

describe('ExercisePlayer Component Tests', () => {
  it('renders the initial idle screen with exercise metadata', async () => {
    renderWithProviders(<ExercisePlayer />)

    await waitFor(() => {
      expect(screen.getByText('Wall Angels')).toBeInTheDocument()
      expect(screen.getByText('Perform wall angels to activate upper back musculature.')).toBeInTheDocument()
      expect(screen.getByText('🦒')).toBeInTheDocument()
      expect(screen.getByText('Neck & Upper Back')).toBeInTheDocument()
      expect(screen.getByText('⏱ 1 min')).toBeInTheDocument()
      expect(screen.getByText('🔥 12 kcal')).toBeInTheDocument()
    })
  })

  it('runs through the readiness checklist flow', async () => {
    renderWithProviders(<ExercisePlayer />)

    // Wait for idle screen, then click Begin
    await waitFor(() => {
      const beginBtn = screen.getByTestId('idle-begin-btn')
      expect(beginBtn).toBeInTheDocument()
      fireEvent.click(beginBtn)
    })

    // Now showing Readiness screen (Camera checks)
    await waitFor(() => {
      expect(screen.getByText('AI Readiness Check')).toBeInTheDocument()
      expect(screen.getByText('Face Visible')).toBeInTheDocument()
      expect(screen.getByText('Upper Body Visible')).toBeInTheDocument()
    })

    // Click skip readiness check to proceed
    const skipBtn = screen.getByTestId('readiness-skip-btn')
    fireEvent.click(skipBtn)

    // Verify session and session_exercises are created sequentially in backend
    await waitFor(() => {
      expect(sessionCreated).toBe(true)
      expect(sessionExerciseCreated).toBe(true)
    })
  })

  it('allows user to interact with player controls (Play/Pause)', async () => {
    renderWithProviders(<ExercisePlayer />)

    // Advance to Player by skipping check
    await waitFor(() => {
      fireEvent.click(screen.getByTestId('idle-begin-btn'))
    })
    await waitFor(() => {
      fireEvent.click(screen.getByTestId('readiness-skip-btn'))
    })

    // Wait for player panel to render
    await waitFor(() => {
      expect(screen.getByText('Muscles Targeted')).toBeInTheDocument()
      expect(screen.getByText('Mid Back')).toBeInTheDocument() // Rhomboids mapped to Mid Back
      expect(screen.getByText('00:20')).toBeInTheDocument()
    })

    // Click Play/Pause toggle
    const playPauseBtn = screen.getByTestId('player-play-pause-btn')
    expect(playPauseBtn).toBeInTheDocument()
    fireEvent.click(playPauseBtn) // Pauses timer (was running because startSessionMutation automatically triggers startTimer)
    await waitFor(() => {
      expect(screen.getAllByText(/Paused/i).length).toBeGreaterThan(0)
    })
  })

  it('allows user to interact with player controls (Skip)', async () => {
    renderWithProviders(<ExercisePlayer />)

    // Advance to readiness
    await waitFor(() => {
      fireEvent.click(screen.getByTestId('idle-begin-btn'))
    })

    // Click Skip to complete from the readiness phase controls
    const skipBtn = screen.getByTestId('player-skip-btn')
    fireEvent.click(skipBtn)

    // Verify complete screen renders
    await waitFor(() => {
      expect(screen.getByText('Exercise Complete!')).toBeInTheDocument()
    })
  })

  it('runs mood after selection and redirects to session summary with XP details', async () => {
    localStorage.setItem('consecutive_skips', '0')
    renderWithProviders(<ExercisePlayer />)

    // Wait for idle screen first (real timers)
    await waitFor(() => {
      expect(screen.getByText('Wall Angels')).toBeInTheDocument()
    })

    // Now start the flow
    fireEvent.click(screen.getByTestId('idle-begin-btn'))

    await waitFor(() => {
      expect(screen.getByText('AI Readiness Check')).toBeInTheDocument()
    })

    // Enable fake timers here, before the exercise timer starts!
    vi.useFakeTimers()

    // Click skip to start exercise and trigger session creation
    fireEvent.click(screen.getByTestId('readiness-skip-btn'))

    // Advance the timers to run down the 20s exercise duration
    await act(async () => {
      vi.advanceTimersByTime(21000)
    })

    // Restore real timers immediately so waitFor can work
    vi.useRealTimers()

    // Renders Mood After picker
    await waitFor(() => {
      expect(screen.getByText('How does your body feel now?')).toBeInTheDocument()
    })


    // Click Skip on mood after
    const saveBtn = screen.getByTestId('mood-after-skip-btn')
    fireEvent.click(saveBtn)

    // Verify complete session and show summary screen
    await waitFor(() => {
      expect(sessionCompleted).toBe(true)
      expect(screen.getByText('Session Complete!')).toBeInTheDocument()
      expect(screen.getByText('+25')).toBeInTheDocument() // mock complete response awards 25 XP
      expect(screen.getByTestId('summary-next-exercise-btn')).toBeInTheDocument()
      expect(screen.getByTestId('summary-library-btn')).toBeInTheDocument()
      expect(screen.getByTestId('summary-dashboard-btn')).toBeInTheDocument()
    })
  })
})

