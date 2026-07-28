// src/pages/ExercisePlayer/panels/ReadinessPanel.test.tsx

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { ReadinessPanel } from './ReadinessPanel'
import type { Exercise } from '../../../hooks/useExercises'

// Mock browser / external dependencies
vi.mock('../../../lib/api', () => ({
  api: {
    post: vi.fn().mockResolvedValue({ coaching_text: 'ready' }),
  },
  ROUTES: {
    AI: { postureCheck: '/api/ai/posture' },
  },
}))

// Mock requestAnimationFrame / cancelAnimationFrame
vi.stubGlobal('requestAnimationFrame', vi.fn((cb) => setTimeout(cb, 16)))
vi.stubGlobal('cancelAnimationFrame', vi.fn())

// HTMLVideoElement.play is not implemented in jsdom
Object.defineProperty(HTMLMediaElement.prototype, 'play', {
  writable: true,
  value: vi.fn().mockResolvedValue(undefined),
})

// Mock readyState to simulate metadata loaded
Object.defineProperty(HTMLVideoElement.prototype, 'readyState', {
  writable: true,
  value: 2, // HAVE_CURRENT_DATA
})

const mockExercise: any = {
  id: 'ex-123',
  name: 'Seated Neck Stretch',
  slug: 'seated-neck-stretch',
  description: 'Stretch your neck muscles',
  duration_sec: 60,
  difficulty: 'beginner',
  target_muscle: 'Neck',
  pain_areas: ['neck'],
  category_id: 'cat-1',
  created_at: '',
  updated_at: '',
  category: {
    id: 'cat-1',
    name: 'Neck & Upper Back',
    slug: 'neck-upper-back',
    icon: '🧘',
  },
  steps: [{ id: 'step-1', exercise_id: 'ex-123', text: 'Tilt your head', order: 1, duration_sec: 10 }],
  media: [],
}

describe('ReadinessPanel', () => {
  const defaultProps = () => ({
    exercise: mockExercise,
    onReadyToStart: vi.fn(),
    onSkip: vi.fn(),
    phase: 'readiness',
    currentStep: 0,
    steps: [{ text: 'Tilt your head', order: 1 }],
    coachMessage: 'Hold still for check...',
    onCoachMessageChange: vi.fn(),
    allPassed: false,
    onAllPassedChange: vi.fn(),
    cameraRef: {
      current: {
        getTracks: () => [{ stop: vi.fn(), readyState: 'live' }],
      } as any
    },
    poseRef: { current: null } as any,
  })

  it('renders title and checklist items based on category', () => {
    render(<ReadinessPanel {...defaultProps()} />)
    expect(screen.getByText('AI Readiness Check')).toBeInTheDocument()
    expect(screen.getByText('Face Visible')).toBeInTheDocument()
    expect(screen.getByText('Upper Body Visible')).toBeInTheDocument()
  })

  it('renders skip button', () => {
    render(<ReadinessPanel {...defaultProps()} />)
    expect(screen.getByText('Skip Check →')).toBeInTheDocument()
  })

  it('renders start exercise button with waiting label when checks are not passed', () => {
    render(<ReadinessPanel {...defaultProps()} />)
    expect(screen.getByText('⏳ Waiting for AI Coach…')).toBeInTheDocument()
  })

  it('renders start exercise button with start label when checks are passed', () => {
    const props = defaultProps()
    props.allPassed = true
    render(<ReadinessPanel {...props} />)
    expect(screen.getByText('▶ Start Exercise')).toBeInTheDocument()
  })

  it('triggers onReadyToStart when thumbs up gesture is held and 3-2-1 countdown completes', async () => {
    vi.useFakeTimers()
    const props = defaultProps()
    
    // Create landmarks that represent a thumbs-up pose:
    // Left hand: Wrist (15), Pinky (17), Index (19), Thumb (21)
    const mockLandmarks = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.99 }))
    mockLandmarks[15] = { x: 0.5, y: 0.6, visibility: 0.99 } // Left Wrist
    mockLandmarks[17] = { x: 0.55, y: 0.7, visibility: 0.99 } // Left Pinky
    mockLandmarks[19] = { x: 0.45, y: 0.7, visibility: 0.99 } // Left Index
    mockLandmarks[21] = { x: 0.5, y: 0.4, visibility: 0.99 } // Left Thumb (above index/pinky/wrist)

    props.poseRef = {
      current: {
        detectForVideo: vi.fn().mockReturnValue({
          landmarks: [mockLandmarks],
        }),
      },
    }

    render(<ReadinessPanel {...props} />)

    // Wait for the async camera setup to finish and set cameraReady to true
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })

    // Now run timers forward to cover 400ms detection filter + 3000ms countdown
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3600)
    })

    expect(props.onReadyToStart).toHaveBeenCalled()
    vi.useRealTimers()
  })
})

