// src/pages/ExercisePlayer/components/FormCorrectionOverlay.tsx
//
// Renders the live camera feed + skeleton overlay in the left panel
// during the 'playing' and 'paused' phases of an exercise session.
//
// The component is a pure renderer — all logic lives in useFormCorrection.ts.
// It reads the canvas drawn by the hook and mirrors it into a visible element.

import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { FormCorrectionState } from '../hooks/useFormCorrection'
import type { SessionPhase } from '../hooks/useExerciseSession'

interface FormCorrectionOverlayProps {
  /** Offscreen canvas produced by useFormCorrection — we blit it here each frame */
  sourceCanvasRef: React.MutableRefObject<HTMLCanvasElement | null>
  state: FormCorrectionState
  phase: SessionPhase
  isRunning: boolean
  voiceEnabled: boolean
  currentStep: number
  totalSteps: number
  // S8: Camera Privacy
  postureCheckEnabled: boolean
  onTogglePostureCheck: () => void
}

function scoreColor(score: number): string {
  if (score >= 80) return 'var(--accent, #C8F135)'
  if (score >= 60) return '#F1A935'
  return '#FF6B6B'
}

function scoreLabel(score: number): string {
  if (score >= 85) return 'Excellent'
  if (score >= 70) return 'Good'
  if (score >= 55) return 'Needs work'
  return 'Fix posture'
}

const RADIUS = 28
const CIRC = 2 * Math.PI * RADIUS

export function FormCorrectionOverlay({
  sourceCanvasRef,
  state,
  phase,
  isRunning,
  voiceEnabled,
  currentStep,
  totalSteps,
  postureCheckEnabled,
  onTogglePostureCheck,
}: FormCorrectionOverlayProps) {
  const displayCanvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number | null>(null)

  // Blit from the offscreen source canvas onto the visible display canvas
  useEffect(() => {
    let cancelled = false

    const blit = () => {
      if (cancelled) return
      const src = sourceCanvasRef.current
      const dst = displayCanvasRef.current
      if (src && dst && src.width > 0 && src.height > 0) {
        dst.width  = src.width
        dst.height = src.height
        const ctx = dst.getContext('2d')
        if (ctx) ctx.drawImage(src, 0, 0)
      }
      rafRef.current = requestAnimationFrame(blit)
    }

    if (phase === 'playing' || phase === 'paused') {
      rafRef.current = requestAnimationFrame(blit)
    }

    return () => {
      cancelled = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [sourceCanvasRef, phase])

  const color = scoreColor(state.formScore)
  const pct   = state.formScore / 100
  const offset = CIRC * (1 - pct)

  const isGoodForm = state.formScore >= 70

  return (
    <aside className="ep-left" aria-label="Live form correction">
      {/* ── Header ── */}
      <div className="ep-panel-header">
        <div className="ep-panel-icon">🎯</div>
        <div>
          <div className="ep-panel-title">Live Form Check</div>
          <div className="ep-panel-sub">Real-time · BlazePose · Local only</div>
        </div>
        {/* LIVE indicator */}
        <AnimatePresence>
          {isRunning && postureCheckEnabled && (
            <motion.div
              className="fco-live-badge"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.3 }}
            >
              <span className="fco-live-dot" />
              LIVE
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* S8: Privacy Pill Row & Camera Toggle Button */}
      <div className="fco-privacy-pill-row">
        {postureCheckEnabled ? (
          <div className="fco-camera-pill fco-camera-pill--on" data-testid="camera-status-pill">
            <span className="fco-camera-dot pulsing" />
            <span>Camera on — check active</span>
          </div>
        ) : (
          <div className="fco-camera-pill fco-camera-pill--off" data-testid="camera-status-pill">
            <span className="fco-camera-dot" />
            <span>Camera off — check paused</span>
          </div>
        )}
        <button
          className={`fco-camera-toggle-btn${postureCheckEnabled ? ' active' : ''}`}
          onClick={onTogglePostureCheck}
          data-testid="camera-toggle-btn"
          aria-label={postureCheckEnabled ? "Turn off camera" : "Turn on camera"}
        >
          {postureCheckEnabled ? '📷 Disable' : '📷 Enable'}
        </button>
      </div>

      {/* ── Camera + skeleton canvas ── */}
      <div className="fco-camera-wrap">
        {!postureCheckEnabled ? (
          <div className="fco-camera-off-overlay" data-testid="camera-paused-overlay">
            <span style={{ fontSize: '2.2rem', marginBottom: '4px' }}>📷</span>
            <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Camera Paused</span>
            <span style={{ fontSize: '0.72rem', opacity: 0.6, marginTop: '2px', textAlign: 'center', padding: '0 16px' }}>
              Real-time form tracking is disabled. Focus on step instructions.
            </span>
          </div>
        ) : (
          <>
            <canvas
              ref={displayCanvasRef}
              className="fco-canvas"
              aria-label="Skeleton overlay showing your real-time posture"
            />
            {!isRunning && phase === 'paused' && (
              <div className="fco-paused-overlay">
                <span>⏸ Paused</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Form score ring + label ── */}
      <div className="fco-score-row">
        <div className="fco-ring-wrap" aria-label={`Form score: ${state.formScore}%`}>
          <svg viewBox="0 0 72 72" className="fco-ring-svg">
            <circle
              cx="36" cy="36" r={RADIUS}
              fill="none"
              stroke="rgba(255,255,255,0.10)"
              strokeWidth="5"
            />
            <circle
              cx="36" cy="36" r={RADIUS}
              fill="none"
              stroke={color}
              strokeWidth="5"
              strokeDasharray={CIRC}
              strokeDashoffset={offset}
              strokeLinecap="round"
              transform="rotate(-90 36 36)"
              style={{
                filter: `drop-shadow(0 0 6px ${color})`,
                transition: 'stroke-dashoffset 0.4s ease, stroke 0.3s ease',
              }}
            />
            <text
              x="36" y="36"
              textAnchor="middle"
              dominantBaseline="central"
              className="fco-score-text"
              fontSize="13"
              fontWeight="700"
              fontFamily="Inter, sans-serif"
            >
              {state.formScore}%
            </text>
          </svg>
        </div>
        <div className="fco-score-info">
          <div
            className="fco-score-label"
            style={{ color }}
          >
            {scoreLabel(state.formScore)}
          </div>
          <div className="fco-score-sub">
            Session avg: {state.sessionFormAvg}%
          </div>
          <div className="fco-step-indicator">
            Step {currentStep + 1} / {totalSteps}
          </div>
        </div>
      </div>

      {/* ── Instruction compliance bar ── */}
      {state.instructionGuidance && (
        <div className="fco-instruction-row">
          <div className="fco-instruction-label">
            <span className="fco-instruction-icon">
              {state.instructionCompliance >= 65 ? '✅' : '📋'}
            </span>
            <span>Step compliance</span>
            <AnimatePresence>
              {state.instructionCompliance < 50 && (
                <motion.span
                  className="fco-do-now-badge"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                >
                  DO THIS NOW
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div className="fco-instruction-bar-track">
            <motion.div
              className="fco-instruction-bar-fill"
              style={{
                background: state.instructionCompliance >= 65
                  ? 'linear-gradient(90deg, #22c55e, var(--accent, #C8F135))'
                  : state.instructionCompliance >= 40
                  ? 'linear-gradient(90deg, #F1A935, #fbbf24)'
                  : 'linear-gradient(90deg, #FF6B6B, #ef4444)',
                boxShadow: state.instructionCompliance < 65
                  ? `0 0 8px ${state.instructionCompliance < 40 ? '#FF6B6B' : '#F1A935'}`
                  : '0 0 8px var(--accent, #C8F135)',
              }}
              animate={{ width: `${state.instructionCompliance}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
        </div>
      )}

      {/* ── Correction / guidance message ── */}
      <AnimatePresence mode="wait">
        {state.correctionText && (
          <motion.div
            key={state.correctionText}
            className={`fco-correction-bubble ${isGoodForm && state.instructionCompliance >= 65 ? 'good' : 'warn'}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            role="status"
            aria-live="polite"
          >
            <span className="fco-correction-icon">
              {isGoodForm && state.instructionCompliance >= 65 ? '✅' : '⚠️'}
            </span>
            <span className="fco-correction-text">{state.correctionText}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Failing joint badges ── */}
      <AnimatePresence>
        {!isGoodForm && state.jointBadges.length > 0 && (
          <motion.div
            className="fco-badges-row"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {state.jointBadges.map((b) => (
              <motion.span
                key={b.id}
                className="fco-badge"
                layout
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              >
                {b.label}
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Voice indicator ── */}
      {!voiceEnabled && (
        <div className="fco-voice-muted">
          🔇 Voice corrections muted
        </div>
      )}

      {/* ── Privacy note ── */}
      <div className="ep-camera-privacy">
        🔒 Processed locally · Never recorded
      </div>
    </aside>
  )
}
