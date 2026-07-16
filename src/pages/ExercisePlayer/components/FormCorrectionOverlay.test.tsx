// src/pages/ExercisePlayer/components/FormCorrectionOverlay.test.tsx

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FormCorrectionOverlay } from './FormCorrectionOverlay'
import type { FormCorrectionState } from '../hooks/useFormCorrection'
import type { SessionPhase } from '../hooks/useExerciseSession'

// Mock framer-motion to avoid animation complexity in tests
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual<typeof import('framer-motion')>('framer-motion')
  return {
    ...actual,
    motion: {
      div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
      span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
    },
    AnimatePresence: ({ children }: any) => <>{children}</>,
  }
})

const makeState = (overrides: Partial<FormCorrectionState> = {}): FormCorrectionState => ({
  formScore: 90,
  correctionText: '✅ Great form! Keep it up.',
  jointBadges: [],
  sessionFormAvg: 88,
  totalCorrections: 0,
  instructionCompliance: 100,
  instructionGuidance: '',
  sourceCanvasRef: { current: null },
  ...overrides,
})

const defaultProps = (overrides: Record<string, any> = {}) => ({
  sourceCanvasRef: { current: null } as React.MutableRefObject<HTMLCanvasElement | null>,
  state: makeState(),
  phase: 'playing' as SessionPhase,
  isRunning: true,
  voiceEnabled: true,
  currentStep: 0,
  totalSteps: 5,
  postureCheckEnabled: true,
  onTogglePostureCheck: vi.fn(),
  ...overrides,
})

describe('FormCorrectionOverlay', () => {
  beforeEach(() => {
    // Mock rAF
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1))
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
  })

  it('renders the canvas element with correct aria-label', () => {
    render(<FormCorrectionOverlay {...defaultProps()} />)
    expect(
      screen.getByLabelText('Skeleton overlay showing your real-time posture')
    ).toBeInTheDocument()
  })

  it('shows LIVE badge when isRunning is true', () => {
    render(<FormCorrectionOverlay {...defaultProps({ isRunning: true })} />)
    expect(screen.getByText('LIVE')).toBeInTheDocument()
  })

  it('hides LIVE badge when isRunning is false', () => {
    render(<FormCorrectionOverlay {...defaultProps({ isRunning: false })} />)
    expect(screen.queryByText('LIVE')).not.toBeInTheDocument()
  })

  it('shows paused overlay when phase is paused and not running', () => {
    render(<FormCorrectionOverlay {...defaultProps({
      phase: 'paused' as SessionPhase,
      isRunning: false,
    })} />)
    expect(screen.getByText(/Paused/i)).toBeInTheDocument()
  })

  it('displays the form score percentage', () => {
    render(<FormCorrectionOverlay {...defaultProps({ state: makeState({ formScore: 75 }) })} />)
    expect(screen.getByText('75%')).toBeInTheDocument()
  })

  it('shows correction text', () => {
    const state = makeState({ correctionText: 'Keep your shoulders relaxed.' })
    render(<FormCorrectionOverlay {...defaultProps({ state })} />)
    expect(screen.getByText('Keep your shoulders relaxed.')).toBeInTheDocument()
  })

  it('shows failing joint badges when form is poor', () => {
    const state = makeState({
      formScore: 45,
      correctionText: 'Relax your shoulders.',
      jointBadges: [
        { id: 'joint-11', label: 'Left Shoulder' },
        { id: 'joint-12', label: 'Right Shoulder' },
      ],
    })
    render(<FormCorrectionOverlay {...defaultProps({ state })} />)
    expect(screen.getByText('Left Shoulder')).toBeInTheDocument()
    expect(screen.getByText('Right Shoulder')).toBeInTheDocument()
  })

  it('shows voice muted indicator when voiceEnabled is false', () => {
    render(<FormCorrectionOverlay {...defaultProps({ voiceEnabled: false })} />)
    expect(screen.getByText(/Voice corrections muted/i)).toBeInTheDocument()
  })

  it('does NOT show voice muted indicator when voiceEnabled is true', () => {
    render(<FormCorrectionOverlay {...defaultProps({ voiceEnabled: true })} />)
    expect(screen.queryByText(/Voice corrections muted/i)).not.toBeInTheDocument()
  })

  it('displays step indicator correctly', () => {
    render(<FormCorrectionOverlay {...defaultProps({ currentStep: 2, totalSteps: 6 })} />)
    expect(screen.getByText('Step 3 / 6')).toBeInTheDocument()
  })

  it('shows privacy note', () => {
    render(<FormCorrectionOverlay {...defaultProps()} />)
    expect(screen.getByText(/Processed locally/i)).toBeInTheDocument()
  })

  it('shows "Excellent" label for score >= 85', () => {
    const state = makeState({ formScore: 90 })
    render(<FormCorrectionOverlay {...defaultProps({ state })} />)
    expect(screen.getByText('Excellent')).toBeInTheDocument()
  })

  it('shows "Needs work" label for score between 55 and 69', () => {
    const state = makeState({ formScore: 62 })
    render(<FormCorrectionOverlay {...defaultProps({ state })} />)
    expect(screen.getByText('Needs work')).toBeInTheDocument()
  })

  it('shows "Fix posture" label for score below 55', () => {
    const state = makeState({ formScore: 40 })
    render(<FormCorrectionOverlay {...defaultProps({ state })} />)
    expect(screen.getByText('Fix posture')).toBeInTheDocument()
  })
})
