// src/pages/ExercisePlayer/hooks/useFormCorrection.test.ts
//
// Unit tests for the useFormCorrection hook public interface.

import { describe, it, expect, vi, beforeEach } from 'vitest'
import React from 'react'
import { renderHook } from '@testing-library/react'

// ── Static mocks (must be declared before imports) ───────────────────────────

const mockSpeakCoaching = vi.fn()
vi.mock('../../../services/ai/speechEngine', () => ({
  speechEngine: {
    speakCoaching: (...args: any[]) => mockSpeakCoaching(...args),
    isMuted: () => false,
  },
}))

// HTMLVideoElement.play is not implemented in jsdom
Object.defineProperty(HTMLMediaElement.prototype, 'play', {
  writable: true,
  value: vi.fn().mockResolvedValue(undefined),
})

// ── Spies for rAF ─────────────────────────────────────────────────────────────
const rafSpy = vi.fn((_cb: FrameRequestCallback) => 1 as number)
const cafSpy = vi.fn()

// ── Import hook (after mocks) ─────────────────────────────────────────────────
import { useFormCorrection } from './useFormCorrection'
import type { SessionPhase } from './useExerciseSession'

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeLandmark(x = 0.5, y = 0.5, z = 0, visibility = 0.99) {
  return { x, y, z, visibility }
}

function goodPostureLandmarks() {
  const lm = Array.from({ length: 33 }, () => makeLandmark(0.5, 0.5))
  lm[0]  = makeLandmark(0.5, 0.20)   // nose high above shoulders
  lm[2]  = makeLandmark(0.46, 0.18)  // left eye
  lm[5]  = makeLandmark(0.54, 0.18)  // right eye
  lm[11] = makeLandmark(0.38, 0.38)  // left shoulder
  lm[12] = makeLandmark(0.62, 0.38)  // right shoulder
  lm[23] = makeLandmark(0.42, 0.68)  // left hip
  lm[24] = makeLandmark(0.58, 0.68)  // right hip
  return lm
}

function badPostureLandmarks() {
  const lm = goodPostureLandmarks()
  lm[0] = makeLandmark(0.05, 0.20)   // nose far left → fails Body centered
  return lm
}

// ── Test setup ────────────────────────────────────────────────────────────────

beforeEach(() => {
  mockSpeakCoaching.mockClear()
  rafSpy.mockClear()
  cafSpy.mockClear()
  vi.stubGlobal('requestAnimationFrame', rafSpy)
  vi.stubGlobal('cancelAnimationFrame', cafSpy)
  vi.useFakeTimers()
})

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makePoseRef = (landmarks?: any[]) => ({
  current: landmarks !== undefined
    ? { detectForVideo: vi.fn().mockReturnValue({ landmarks: [landmarks] }) }
    : null,
})

const makeCameraRef = () => ({ current: {} as MediaStream })

const defaultArgs = (overrides: Record<string, any> = {}) => ({
  cameraRef: makeCameraRef(),
  poseRef:   makePoseRef(goodPostureLandmarks()),
  phase:     'playing' as SessionPhase,
  isRunning: true,
  currentStep: 0,
  steps: [{ text: 'Sit tall', order: 1 }],
  exercise: {
    id: '1',
    name: 'Test',
    category: { slug: 'default', name: 'Default', icon: '💪' },
  } as any,
  voiceEnabled: true,
  onCorrectionMessage: vi.fn(),
  postureCheckEnabled: true,
  ...overrides,
})

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('useFormCorrection hook', () => {
  it('returns initial formScore of 100 before any rAF tick', () => {
    const { result } = renderHook(() => useFormCorrection(defaultArgs()))
    expect(result.current.formScore).toBe(100)
  })

  it('returns initial sessionFormAvg of 100', () => {
    const { result } = renderHook(() => useFormCorrection(defaultArgs()))
    expect(result.current.sessionFormAvg).toBe(100)
  })

  it('starts with empty jointBadges', () => {
    const { result } = renderHook(() => useFormCorrection(defaultArgs()))
    expect(result.current.jointBadges).toHaveLength(0)
  })

  it('exposes sourceCanvasRef as a React ref object', () => {
    const { result } = renderHook(() => useFormCorrection(defaultArgs()))
    expect(result.current.sourceCanvasRef).toHaveProperty('current')
  })

  it('does NOT start the rAF loop when phase !== playing', () => {
    renderHook(() =>
      useFormCorrection(defaultArgs({ phase: 'readiness' as SessionPhase }))
    )
    expect(rafSpy).not.toHaveBeenCalled()
  })

  it('does NOT start the rAF loop when poseRef.current is null', () => {
    renderHook(() =>
      useFormCorrection(defaultArgs({ poseRef: { current: null } }))
    )
    expect(rafSpy).not.toHaveBeenCalled()
  })

  it('does NOT start the rAF loop when cameraRef.current is null', () => {
    renderHook(() =>
      useFormCorrection(defaultArgs({ cameraRef: { current: null } }))
    )
    expect(rafSpy).not.toHaveBeenCalled()
  })

  it('cleans up without throwing on unmount (phase=playing, valid refs)', () => {
    // Note: the rAF loop setup requires a real MediaStream + video element which
    // jsdom cannot fully simulate. This test just confirms the hook mounts and
    // unmounts without runtime exceptions.
    const { unmount } = renderHook(() => useFormCorrection(defaultArgs()))
    expect(() => unmount()).not.toThrow()
  })
})
