import React from 'react'
import { MuscleMap } from '../components/MuscleMap'
import { MOOD_EMOJIS, MOOD_LABELS } from '../../../constants/mood'
import type { Exercise, ExerciseStep } from '../../../hooks/useExercises'
import type { SessionPhase } from '../hooks/useExerciseSession'

interface CoachPanelProps {
  exercise:           Exercise | undefined
  steps:              ExerciseStep[]
  phase:              SessionPhase
  currentStep:        number
  timeLeft:           number
  totalSecs:          number
  coachMessage:       string
  isStarting:         boolean
  onStart:            () => void
  onMoodSubmit:       (mood: number | null) => void
  onMoodAfter:        (mood: number | null) => void
  allPassed:          boolean
  voiceEnabled:       boolean
  onToggleVoice:      () => void
  // S5: inline mood + auto-countdown during readiness
  inlineMood:         number | null
  onInlineMood:       (mood: number) => void
  countdown:          number | null
  onCancelCountdown:  () => void
  /** True once camera permission has been granted (enables Start even before allPassed) */
  cameraGranted?:     boolean
}

// MOOD_EMOJIS and MOOD_LABELS are imported from src/constants/mood.ts

function fmt(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function CoachPanel({
  exercise,
  steps,
  phase,
  currentStep,
  timeLeft,
  totalSecs,
  coachMessage,
  isStarting,
  onStart,
  onMoodSubmit,
  onMoodAfter,
  allPassed,
  voiceEnabled,
  onToggleVoice,
  inlineMood,
  onInlineMood,
  countdown,
  onCancelCountdown,
  cameraGranted = false,
}: CoachPanelProps) {

  const [selectedMood, setSelectedMood] = React.useState<number | null>(null)
  const [afterMood, setAfterMood]       = React.useState<number | null>(null)

  // ── Readiness Phase ───────────────────────────────────────────────────────
  if (phase === 'mood_before' || phase === 'readiness') {
    return (
      <aside className="ep-right">
        <div className="ep-panel-header">
          <div className="ep-panel-icon">✨</div>
          <div style={{ flexGrow: 1 }}>
            <div className="ep-panel-title">AI Coach</div>
            <div className="ep-panel-sub">Ready to guide you</div>
          </div>
          <button
            className={`ep-voice-toggle-btn${voiceEnabled ? ' active' : ''}`}
            onClick={onToggleVoice}
            title={voiceEnabled ? "Mute Voice Coach" : "Unmute Voice Coach"}
            aria-label="Toggle Voice Coach"
          >
            {voiceEnabled ? '🔊' : '🔇'}
          </button>
        </div>

        <div className="ep-coach-bubble-lg" role="status" aria-live="polite">
          <div className="ep-coach-avatar-lg" aria-hidden="true">🤖</div>
          <div className="ep-coach-message">
            {coachMessage || 'Great choice! 👏 Complete your readiness checks above, then press Start.'}
          </div>
        </div>

        {/* S5: Optional inline mood row — non-blocking, no required selection */}
        <div className="ep-inline-mood" role="group" aria-label="How are you feeling? (optional)">
          <div className="ep-inline-mood-label">Feeling? <span style={{ opacity: 0.5, fontSize: '0.7rem' }}>(optional)</span></div>
          <div className="ep-inline-mood-row">
            {MOOD_EMOJIS.map((emoji, i) => (
              <button
                key={i}
                className={`ep-inline-mood-btn${inlineMood === i + 1 ? ' selected' : ''}`}
                onClick={() => onInlineMood(i + 1)}
                aria-label={MOOD_LABELS[i]}
                title={MOOD_LABELS[i]}
                data-testid={`inline-mood-btn-${i + 1}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {/* Muscle map */}
        <div className="ep-muscle-wrap">
          <div className="ep-muscle-label">Muscles Targeted</div>
          <MuscleMap muscleGroups={exercise?.muscle_groups ?? []} />
        </div>

        {/* S5: Countdown overlay when all checks pass */}
        {countdown !== null ? (
          <div className="ep-countdown-wrap" data-testid="auto-countdown">
            <div className="ep-countdown-num">{countdown}</div>
            <div className="ep-countdown-label">Starting…</div>
            <button
              className="ep-btn-text-skip"
              onClick={onCancelCountdown}
              data-testid="cancel-countdown-btn"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            className="ep-btn ep-btn-primary ep-start-cta"
            onClick={onStart}
            disabled={isStarting || (!cameraGranted && !allPassed)}
            data-testid="coach-start-btn"
          >
            {isStarting ? (
              <><div className="ep-spinner-sm" /> Starting…</>
            ) : cameraGranted || allPassed ? (
              '▶ Start Exercise'
            ) : (
              '⏳ Waiting for camera…'
            )}
          </button>
        )}
      </aside>
    )
  }

  // ── Playing / Paused / Complete Phase ──────────────────────────────────────
  if (phase === 'playing' || phase === 'paused' || phase === 'complete') {
    return (
      <aside className="ep-right">
        <div className="ep-panel-header">
          <div className="ep-panel-icon">✨</div>
          <div style={{ flexGrow: 1 }}>
            <div className="ep-panel-title">AI Coach</div>
            <div className="ep-panel-sub">
              {phase === 'paused' ? '⏸ Paused' : '● Live'}
            </div>
          </div>
          <button
            className={`ep-voice-toggle-btn${voiceEnabled ? ' active' : ''}`}
            onClick={onToggleVoice}
            title={voiceEnabled ? "Mute Voice Coach" : "Unmute Voice Coach"}
            aria-label="Toggle Voice Coach"
          >
            {voiceEnabled ? '🔊' : '🔇'}
          </button>
        </div>

        {/* Gemini coaching message */}
        {coachMessage && (
          <div className="ep-coach-bubble-lg">
            <div className="ep-coach-avatar-lg">🤖</div>
            <div className="ep-coach-message">{coachMessage}</div>
          </div>
        )}

        {/* Muscle map */}
        <div className="ep-muscle-wrap">
          <div className="ep-muscle-label">Muscles Targeted</div>
          <MuscleMap muscleGroups={exercise?.muscle_groups ?? []} />
        </div>
      </aside>
    )
  }

  return null
}
