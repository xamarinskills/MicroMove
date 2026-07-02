import React from 'react'
import type { Exercise, ExerciseStep } from '../../../hooks/useExercises'
import type { SessionPhase } from '../hooks/useExerciseSession'
import { speechEngine } from '../../../services/ai/speechEngine'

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

// SVG countdown ring
const RADIUS = 28
const CIRC   = 2 * Math.PI * RADIUS

function CountdownRing({ pct, label }: { pct: number; label: string }) {
  const offset = CIRC * (1 - pct)
  return (
    <div className="ep-coach-ring-wrap">
      <svg width="72" height="72" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={RADIUS} className="ep-ring-track" />
        <circle
          cx="36" cy="36" r={RADIUS}
          className="ep-ring-fill"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          transform="rotate(-90 36 36)"
        />
      </svg>
      <div className="ep-coach-ring-label">{label}</div>
    </div>
  )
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
  const pct = totalSecs > 0 ? timeLeft / totalSecs : 1

  const [diagStatus, setDiagStatus] = React.useState<string | null>(null)

  const runAudioTest = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setDiagStatus("❌ Web Speech API is not supported in this browser.")
      return
    }

    setDiagStatus("🔊 Testing... Please listen.")
    window.speechSynthesis.cancel()

    setTimeout(() => {
      try {
        const utterance = new SpeechSynthesisUtterance("Audio test successful.")
        
        const voices = window.speechSynthesis.getVoices()
        const enVoices = voices.filter(v => v.lang.startsWith('en') && !v.name.toLowerCase().includes('siri'))
        const premiumKeywords = ['neural', 'natural', 'google', 'premium', 'samantha', 'daniel', 'david', 'hazel', 'zira']
        
        let selectedVoice = null
        for (const kw of premiumKeywords) {
          const match = enVoices.find(v => v.name.toLowerCase().includes(kw))
          if (match) {
            selectedVoice = match
            break
          }
        }
        if (!selectedVoice && enVoices.length > 0) {
          selectedVoice = enVoices[0]
        }
        if (selectedVoice) {
          utterance.voice = selectedVoice
        }

        utterance.onstart = () => {
          setDiagStatus("✅ Audio output detected! If you still don't hear sound, check your system volume or output device.")
        }

        utterance.onerror = (e: any) => {
          console.error("Audio test error:", e)
          if (e.error === 'not-allowed') {
            setDiagStatus("❌ Blocked: Autoplay or Sound permission is denied. Please click the site settings icon in the URL bar (lock or sliders) and allow 'Sound' and 'Autoplay'.")
          } else if (e.error === 'synthesis-unavailable') {
            setDiagStatus("❌ Blocked: Speech synthesis is currently unavailable or disabled by Brave Shields.")
          } else {
            setDiagStatus(`❌ Error: ${e.error || 'Unknown error occurred'}. Check your browser settings.`)
          }
        }

        window.speechSynthesis.speak(utterance)
      } catch (err: any) {
        setDiagStatus(`❌ Exception: ${err.message || err}`)
      }
    }, 150)
  }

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

        {speechEngine.isBrave() && voiceEnabled && (
          <div className="ep-brave-notice" style={{
            margin: '12px 16px 0',
            padding: '12px 14px',
            background: 'rgba(255, 107, 0, 0.08)',
            border: '1px solid rgba(255, 107, 0, 0.25)',
            borderRadius: '8px',
            fontSize: '0.8rem',
            color: '#ff8c3a',
            lineHeight: '1.4'
          }}>
            <div style={{ marginBottom: '8px' }}>
              🦁 <strong>Brave Browser User:</strong> If voice coaching is silent, click the <strong>Brave Shield (Lion icon)</strong> in the address bar and toggle the main <strong>Shields up for this site</strong> switch to <strong>OFF</strong>.
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                onClick={runAudioTest}
                style={{
                  background: '#ff8c3a',
                  color: '#1a1a24',
                  border: 'none',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.75rem'
                }}
              >
                🔊 Test Voice
              </button>
              {diagStatus && (
                <span style={{ fontSize: '0.75rem', color: '#ffb580' }}>
                  {diagStatus}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="ep-coach-bubble-lg">
          <div className="ep-coach-avatar-lg">🤖</div>
          <div className="ep-coach-message">
            Great choice! 👏 Follow along with me. I'll guide you every step of the way.
          </div>
        </div>

        <div className="ep-coach-divider">
          <span>— {exercise?.name ?? 'Exercise'} —</span>
        </div>

        <div className="ep-coach-description">
          {exercise?.description ?? 'Get ready for your exercise.'}
        </div>

        <CountdownRing pct={1} label="1:00 READY" />

        <div className="ep-steps-list">
          <div className="ep-steps-title">Steps</div>
          {steps.map((step, i) => (
            <div key={i} className="ep-step-row ep-step-upcoming">
              <span className="ep-step-num">{i + 1}</span>
              <span className="ep-step-text">{step.text}</span>
            </div>
          ))}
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
    const step = steps[currentStep]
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

        {speechEngine.isBrave() && voiceEnabled && (
          <div className="ep-brave-notice" style={{
            margin: '12px 16px 0',
            padding: '12px 14px',
            background: 'rgba(255, 107, 0, 0.08)',
            border: '1px solid rgba(255, 107, 0, 0.25)',
            borderRadius: '8px',
            fontSize: '0.8rem',
            color: '#ff8c3a',
            lineHeight: '1.4'
          }}>
            <div style={{ marginBottom: '8px' }}>
              🦁 <strong>Brave Browser User:</strong> If voice coaching is silent, click the <strong>Brave Shield (Lion icon)</strong> in the address bar and toggle the main <strong>Shields up for this site</strong> switch to <strong>OFF</strong>.
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                onClick={runAudioTest}
                style={{
                  background: '#ff8c3a',
                  color: '#1a1a24',
                  border: 'none',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.75rem'
                }}
              >
                🔊 Test Voice
              </button>
              {diagStatus && (
                <span style={{ fontSize: '0.75rem', color: '#ffb580' }}>
                  {diagStatus}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Gemini coaching message */}
        {coachMessage && (
          <div className="ep-coach-bubble-lg">
            <div className="ep-coach-avatar-lg">🤖</div>
            <div className="ep-coach-message">{coachMessage}</div>
          </div>
        )}

        <div className="ep-coach-divider">
          <span>— Posture Reset —</span>
        </div>

        <CountdownRing pct={pct} label={fmt(timeLeft)} />

        <div className="ep-coach-description">{exercise?.description}</div>

        <div className="ep-steps-list">
          <div className="ep-steps-title">Steps</div>
          {steps.map((s, i) => (
            <div
              key={i}
              className={`ep-step-row${i === currentStep ? ' ep-step-active' : i < currentStep ? ' ep-step-done' : ' ep-step-upcoming'}`}
            >
              <span className="ep-step-num">{i + 1}</span>
              <span className="ep-step-text">{s.text}</span>
              {i < currentStep && <span className="ep-step-check">✓</span>}
            </div>
          ))}
        </div>

        <div className="ep-step-current-label">
          Step {currentStep + 1} of {steps.length}
          {step && (
            <span className="ep-step-current-text"> — {step.text}</span>
          )}
        </div>
      </aside>
    )
  }

  return null
}
