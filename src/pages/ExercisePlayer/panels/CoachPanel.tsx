import React from 'react'
import { MuscleMap } from '../components/MuscleMap'
import type { Exercise, ExerciseStep } from '../../../hooks/useExercises'
import type { SessionPhase } from '../hooks/useExerciseSession'

interface CoachPanelProps {
  exercise:       Exercise | undefined
  steps:          ExerciseStep[]
  phase:          SessionPhase
  currentStep:    number
  timeLeft:       number
  totalSecs:      number
  coachMessage:   string
  isStarting:     boolean
  onStart:        () => void
  onMoodSubmit:   (mood: number | null) => void
  onMoodAfter:    (mood: number | null) => void
  allPassed:      boolean
  voiceEnabled:   boolean
  onToggleVoice:  () => void
}

const MOOD_EMOJIS = ['😣', '😕', '😐', '🙂', '😄']
const MOOD_LABELS = ['Terrible', 'Bad', 'Okay', 'Good', 'Great']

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
}: CoachPanelProps) {

  const [selectedMood, setSelectedMood] = React.useState<number | null>(null)
  const [afterMood, setAfterMood]       = React.useState<number | null>(null)

  // ── Readiness Phase ────────────────────────────────────────────────────────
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

        <div className="ep-coach-bubble-lg">
          <div className="ep-coach-avatar-lg">🤖</div>
          <div className="ep-coach-message">
            Great choice! 👏 Follow along with me. I'll guide you every step of the way.
          </div>
        </div>

        {/* Muscle map */}
        <div className="ep-muscle-wrap">
          <div className="ep-muscle-label">Muscles Targeted</div>
          <MuscleMap muscleGroups={exercise?.muscle_groups ?? []} />
        </div>

        <button
          className="ep-btn ep-btn-primary ep-start-cta"
          onClick={onStart}
          disabled={!allPassed || isStarting}
          data-testid="coach-start-btn"
        >
          {isStarting ? (
            <><div className="ep-spinner-sm" /> Starting…</>
          ) : allPassed ? (
            '▶ Start Exercise'
          ) : (
            '⏳ Waiting for AI Coach…'
          )}
        </button>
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
