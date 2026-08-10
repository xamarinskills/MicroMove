import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Exercise, ExerciseStep, ExerciseMedia } from '../../../hooks/useExercises'
import type { SessionPhase } from '../hooks/useExerciseSession'
import { StepVideoPlayer } from '../components/StepVideoPlayer'
import { resolveExerciseImage, resolveStepImage } from '../lib/media'

interface PlayerPanelProps {
  exercise: Exercise | undefined
  steps: ExerciseStep[]
  phase: SessionPhase
  currentStep: number
  timeLeft: number
  totalSecs: number
  isRunning: boolean
  coachMessage: string
  onPlay: () => void
  /** Called when ▶ is clicked during readiness — initializes timeLeft before starting */
  onStartExercise: () => void
  onPause: () => void
  onSkip: () => void
  onRewind: () => void
  // S6: per-step navigation
  onNextStep: () => void
  onPrevStep: () => void
  onGoToStep: (i: number) => void
  // Sprint 3: Step Videos
  stepVideos: ExerciseMedia[]
  hasStepVideos: boolean
}

const RADIUS = 52
const CIRC = 2 * Math.PI * RADIUS

function fmt(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

function ringColor(pct: number) {
  if (pct > 0.5) return '#C8F135'
  if (pct > 0.25) return '#F1A935'
  return '#FF6B6B'
}

function difficultyLabel(d: string | undefined) {
  const map: Record<string, string> = {
    beginner: '● Easy',
    intermediate: '●● Medium',
    advanced: '●●● Hard',
  }
  return map[d ?? ''] ?? d ?? ''
}

export function PlayerPanel({
  exercise,
  steps,
  phase,
  currentStep,
  timeLeft,
  totalSecs,
  isRunning,
  coachMessage,
  onPlay,
  onStartExercise,
  onPause,
  onSkip,
  onRewind,
  onNextStep,
  onPrevStep,
  onGoToStep,
  stepVideos,
  hasStepVideos,
}: PlayerPanelProps) {
  const navigate = useNavigate()
  const pct = totalSecs > 0 ? timeLeft / totalSecs : 1
  const offset = CIRC * (1 - pct)
  const stroke = ringColor(pct)

  const imageUrl = React.useMemo(() => {
    return resolveExerciseImage(exercise)
  }, [exercise])

  const activeFallbackSrc = React.useMemo(() => {
    return resolveStepImage(exercise, currentStep + 1)
  }, [exercise, currentStep])

  const hasMedia = hasStepVideos || exercise?.media?.some((m) => m.type === 'image') || !!imageUrl

  useEffect(() => {
    if (imageUrl) {
      const img = new Image()
      img.src = imageUrl
    }
    if (activeFallbackSrc) {
      const img = new Image()
      img.src = activeFallbackSrc
    }
    stepVideos?.forEach((v) => {
      if (v.url && !v.url.endsWith('.mp4') && !v.url.endsWith('.webm')) {
        const img = new Image()
        img.src = v.url
      }
    })
  }, [imageUrl, activeFallbackSrc, stepVideos])

  const calories = exercise?.metadata?.calories ?? 0
  const durationMin = exercise ? Math.ceil(exercise.duration_sec / 60) : 0

  return (
    <section className="ep-center" aria-label="Exercise player">
      {/* ── Exercise header ── */}
      <div className="ep-center-header">
        {/* Column 1: Back Button */}
        <div className="ep-header-col-left">
          <button
            className="ep-back-btn"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            data-testid="player-back-btn"
          >
            ← Back
          </button>
        </div>

        {/* Column 2: Details */}
        <div className="ep-center-header-left">
          <div className="ep-exercise-icon">{exercise?.category?.icon ?? '💪'}</div>
          <div>
            <h1 className="ep-exercise-name">
              {exercise?.name ?? 'Loading…'}
            </h1>
            <div className="ep-exercise-meta">
              <span className="ep-meta-pill">⏱ {durationMin} min</span>
              <span className="ep-meta-pill ep-difficulty">{difficultyLabel(exercise?.difficulty)}</span>
              {calories > 0 && <span className="ep-meta-pill">🔥 {calories} kcal</span>}
              {exercise?.metadata?.desk_friendly && <span className="ep-meta-pill ep-desk">🖥 Desk Friendly</span>}
            </div>
          </div>
        </div>

        {/* Column 3: Timer Wrap — S7: ring only shown when not actively playing */}
        <div className="ep-timer-wrap">
          {(phase === 'playing' || phase === 'paused') ? (
            // S7: compact chip replaces the animated ring during playback
            <div className="ep-time-chip" data-phase={phase}>
              <div className="ep-time-chip-val">{fmt(timeLeft || totalSecs)}</div>
              <div className="ep-time-chip-label">
                {phase === 'paused' ? '⏸ Paused' : '● Live'}
              </div>
            </div>
          ) : (
            // Full animated ring during readiness / idle preview
            <>
              <div className="ep-timer-label">Timer</div>
              <div className="ep-ring-container">
                <svg className="ep-ring-svg" viewBox="0 0 120 120" aria-hidden="true">
                  <circle className="ep-ring-track" cx="60" cy="60" r={RADIUS} />
                  <circle
                    className="ep-ring-fill"
                    cx="60" cy="60" r={RADIUS}
                    stroke={stroke}
                    strokeDasharray={CIRC}
                    strokeDashoffset={offset}
                    style={{ filter: `drop-shadow(0 0 8px ${stroke})`, transition: 'stroke-dashoffset 1s linear, stroke 0.3s ease' }}
                    transform="rotate(-90 60 60)"
                  />
                </svg>
                <div className="ep-ring-center">
                  <div className="ep-ring-time">{fmt(timeLeft || totalSecs)}</div>
                  <div className="ep-ring-status">
                    {phase === 'complete' ? 'Done!' : 'Ready'}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Media + Muscle Map row ── */}
      <div className="ep-media-row">
        {/* Main illustration or step video */}
        <div className="ep-illustration-wrap">
          {(phase === 'idle' || phase === 'readiness') ? (
            imageUrl ? (
              <img
                src={imageUrl}
                alt={exercise?.name ?? 'Exercise illustration'}
                className="ep-illustration-img"
                loading="eager"
                fetchPriority="high"
              />
            ) : (
              <div className="ep-illustration-placeholder">
                <span style={{ fontSize: '4rem' }}>{exercise?.category?.icon ?? '💪'}</span>
                <span className="ep-illus-loading">
                  {exercise ? 'Illustration loading…' : '…'}
                </span>
              </div>
            )
          ) : hasMedia ? (
            <StepVideoPlayer
              stepVideos={stepVideos}
              currentStep={currentStep}
              isRunning={isRunning}
              fallbackSrc={activeFallbackSrc}
              mainThumbnail={imageUrl}
              className="ep-illustration-img"
            />
          ) : imageUrl ? (
            <img
              src={imageUrl}
              alt={exercise?.name ?? 'Exercise illustration'}
              className="ep-illustration-img"
              loading="eager"
              fetchPriority="high"
            />
          ) : (
            <div className="ep-illustration-placeholder">
              <span style={{ fontSize: '4rem' }}>{exercise?.category?.icon ?? '💪'}</span>
              <span className="ep-illus-loading">
                {exercise ? 'Illustration loading…' : '…'}
              </span>
            </div>
          )}



        </div>

        {/* Center Overlay for Controls and Progress */}
        <div className="ep-overlay-center">
          {/* Progress scrubber */}
          {(phase === 'playing' || phase === 'paused') && (
            <div className="ep-progress-row">
              <span className="ep-prog-time">{fmt(totalSecs - timeLeft)}</span>
              <div className="ep-prog-bar-wrap">
                <div
                  className="ep-prog-bar-fill"
                  style={{ width: `${(1 - pct) * 100}%` }}
                />
              </div>
              <span className="ep-prog-time">{fmt(totalSecs)}</span>
              <span className="ep-prog-step-label">
                Step {currentStep + 1} / {steps.length}
              </span>
            </div>
          )}
          {/* Controls — S6: ‹ prev | play/pause | next › replaces old rewind/skip layout */}
          {(phase === 'playing' || phase === 'paused' || phase === 'readiness') && (
            <div className="ep-controls">
              {/* Rewind 10s only during readiness; step-prev during playback */}
              {phase === 'readiness' ? (
                <button
                  className="ep-ctrl-btn ep-ctrl-rewind"
                  onClick={onRewind}
                  aria-label="Rewind 10 seconds"
                  title="Rewind 10s"
                >
                  ↩ 10
                </button>
              ) : (
                <button
                  className="ep-ctrl-btn ep-ctrl-step"
                  onClick={onPrevStep}
                  disabled={currentStep === 0}
                  aria-label="Previous step"
                  title="Previous step"
                  data-testid="player-prev-step-btn"
                >
                  ‹ step
                </button>
              )}

              <button
                className={`ep-ctrl-btn ep-ctrl-main${isRunning ? ' ep-ctrl-pause' : ' ep-ctrl-play'}`}
                onClick={
                  isRunning
                    ? onPause
                    : phase === 'readiness'
                      ? onStartExercise   // ← properly initialises timeLeft before starting
                      : onPlay            // ← resume after pause
                }
                aria-label={isRunning ? 'Pause exercise' : phase === 'readiness' ? 'Start exercise' : 'Resume exercise'}
                data-testid="player-play-pause-btn"
              >
                {isRunning ? '⏸' : '▶'}
              </button>

              {/* Skip-to-end during readiness; step-next during playback */}
              {phase === 'readiness' ? (
                <button
                  className="ep-ctrl-btn ep-ctrl-skip"
                  onClick={onSkip}
                  aria-label="Skip to complete"
                  data-testid="player-skip-btn"
                >
                  ⏭
                </button>
              ) : (
                <button
                  className="ep-ctrl-btn ep-ctrl-step"
                  onClick={onNextStep}
                  disabled={currentStep === steps.length - 1}
                  aria-label="Next step"
                  title="Next step"
                  data-testid="player-next-step-btn"
                >
                  step ›
                </button>
              )}
            </div>
          )}


        </div>
      </div>

      {/* ── Step cards strip — S6: cards are now clickable ── */}
      {steps.length > 0 && (phase === 'playing' || phase === 'paused' || phase === 'readiness') && (
        <div className="ep-steps-strip" role="list" aria-label="Exercise steps">
          {steps.map((step, i) => (
            <div
              key={i}
              className={`ep-step-card${i === currentStep ? ' active' : i < currentStep ? ' done' : ''}${(phase === 'playing' || phase === 'paused') ? ' clickable' : ''}`}
              role="listitem"
              aria-current={i === currentStep ? 'true' : undefined}
              onClick={() => (phase === 'playing' || phase === 'paused') && onGoToStep(i)}
              data-testid={`step-card-${i}`}
            >
              <div className="ep-step-card-num">
                {i < currentStep ? '✓' : i + 1}
              </div>
              <div className="ep-step-card-text">{step.text}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── AI coaching bar ── */}
      {coachMessage && (phase === 'playing' || phase === 'paused') && (
        <div className="ep-ai-bar" role="status" aria-live="polite">
          <span className="ep-ai-bar-icon">🤸</span>
          <span className="ep-ai-bar-text">{coachMessage}</span>
        </div>
      )}

      {/* ── Completion view ── */}
      {phase === 'complete' && (
        <div className="ep-complete-center">
          <div className="ep-complete-confetti">🎉</div>
          <h2 className="ep-complete-title">Exercise Complete!</h2>
          <p className="ep-complete-desc">
            {exercise?.name} done! Rate your post-exercise mood in the right panel to save your session.
          </p>
        </div>
      )}
    </section>
  )
}
