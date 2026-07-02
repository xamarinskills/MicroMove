import React, { useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import Cursor from '../../components/Cursor'
import { ReadinessPanel } from './panels/ReadinessPanel'
import { PlayerPanel }    from './panels/PlayerPanel'
import { CoachPanel }     from './panels/CoachPanel'
import { FormCorrectionOverlay } from './components/FormCorrectionOverlay'
import { useExerciseSession } from './hooks/useExerciseSession'
import { useFormCorrection }   from './hooks/useFormCorrection'
import { speechEngine } from '../../services/ai/speechEngine'
import './ExercisePlayer.css'

const MOOD_EMOJIS = ['😣', '😕', '😐', '🙂', '😄']
const MOOD_LABELS = ['Terrible', 'Bad', 'Okay', 'Good', 'Great']

export default function ExercisePlayer() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: settings } = useQuery<any>({
    queryKey: ['settings'],
    queryFn: () => api.get('/api/settings'),
    staleTime: 5 * 60_000,
  })

  const [coachMessage, setCoachMessage] = useState(
    'Great choice! 👏 Complete your readiness check, then press Start.'
  )

  const {
    exercise,
    isLoading,
    isError,
    steps,
    primaryMedia,
    totalSecs,

    phase,
    setPhase,

    timeLeft,
    isRunning,
    currentStep,
    startTimer,
    pauseTimer,
    skipToComplete,
    rewind10,

    xpEarned,
    moodBefore,

    beginFlow,
    submitMoodBefore,
    skipReadiness,
    startExercise,
    finishExercise,

    isStarting,
    isCompleting,
  } = useExerciseSession(id ?? null)

  // ── Shared camera + MediaPipe refs (survive phase changes) ─────────────────
  const sharedCameraRef = React.useRef<MediaStream | null>(null)
  const sharedPoseRef   = React.useRef<any>(null)

  // Stop the shared stream on page unmount
  React.useEffect(() => {
    return () => {
      sharedCameraRef.current?.getTracks().forEach(t => t.stop())
      sharedCameraRef.current = null
    }
  }, [])

  const imageUrl = React.useMemo(() => {
    if (!exercise?.slug) return primaryMedia?.url || '';
    try {
      return new URL(`../../assets/exercise-${exercise.slug}.png`, import.meta.url).href
    } catch {
      return primaryMedia?.url || '';
    }
  }, [exercise?.slug, primaryMedia?.url])

  const [modalMood, setModalMood] = useState<number | null>(null)
  const [allPassed, setAllPassed] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(() => !speechEngine.isMuted())

  // ── Real-time form correction (active only during 'playing' phase) ─────────
  const formState = useFormCorrection({
    cameraRef:   sharedCameraRef,
    poseRef:     sharedPoseRef,
    phase,
    isRunning,
    currentStep,
    steps,
    exercise,
    voiceEnabled,
    onCorrectionMessage: setCoachMessage,
  })

  const handleToggleVoice = () => {
    const nextMuted = !speechEngine.isMuted()
    speechEngine.setMuted(nextMuted)
    setVoiceEnabled(!nextMuted)
  }

  React.useEffect(() => {
    if (settings) {
      // Sync preferred language and volume from db settings
      const audioVoice = settings.accessibility?.audio_voice || 'Off'
      const audioVolume = settings.accessibility?.audio_volume ?? 60
      const audioCues = settings.exercises?.audio_cues !== false

      const isMuted = audioVoice === 'Off' || !audioCues
      speechEngine.setVoicePreference(audioVoice, audioVolume)
      speechEngine.setMuted(isMuted)
      setVoiceEnabled(!isMuted)
    }
  }, [settings])

  React.useEffect(() => {
    setModalMood(null)
    setAllPassed(false)
  }, [phase])

  // Voice speech synthesis trigger for coach messages
  React.useEffect(() => {
    if (voiceEnabled && coachMessage) {
      // Don't read the obsolete readiness messages once we've started playing
      if (phase === 'playing' && (
        coachMessage.includes('Perfect posture') || 
        coachMessage.includes('Starting') || 
        coachMessage.includes('ready') || 
        coachMessage.includes('Rechecking') ||
        coachMessage.includes('Camera ready')
      )) {
        return;
      }
      speechEngine.speakCoaching(coachMessage)
    }
  }, [coachMessage, voiceEnabled, phase])

  const lastSpokenStepRef = React.useRef<number | null>(null)

  // Voice speech synthesis trigger for active step instructions
  React.useEffect(() => {
    if (phase !== 'playing' || !isRunning) {
      lastSpokenStepRef.current = null
      return
    }
    if (steps && steps[currentStep] && voiceEnabled) {
      if (lastSpokenStepRef.current === currentStep) return
      lastSpokenStepRef.current = currentStep
      speechEngine.speakStep(currentStep + 1, steps[currentStep].text)
    }
  }, [phase, isRunning, currentStep, steps, voiceEnabled])

  // Stop voice synthesis when paused or exercise finishes/exits playing phase
  React.useEffect(() => {
    if (!isRunning || phase !== 'playing') {
      speechEngine.cancel()
    }
  }, [isRunning, phase])

  // Stop voice synthesis on component unmount
  React.useEffect(() => {
    return () => {
      speechEngine.cancel()
    }
  }, [])

  // ── Loading & Error states ─────────────────────────────────────────────────
  if (isLoading) {
    return (
      <>
        <Cursor enabled={settings?.accessibility?.custom_cursor !== false} />
        <div className="ep-loading-screen">
          <div className="ep-loading-spinner" />
          <span>Loading exercise…</span>
        </div>
      </>
    )
  }

  if (isError || !exercise) {
    return (
      <>
        <Cursor enabled={settings?.accessibility?.custom_cursor !== false} />
        <div className="ep-error-screen">
          <div className="ep-error-icon">⚠️</div>
          <h2>Exercise not found</h2>
          <p>The exercise could not be loaded.</p>
          <Link to="/exercises" className="ep-btn ep-btn-primary">
            Back to Library
          </Link>
        </div>
      </>
    )
  }

  // ── Idle state — show Begin button ────────────────────────────────────────
  if (phase === 'idle') {
    return (
      <>
        <Cursor enabled={settings?.accessibility?.custom_cursor !== false} />
        <div className="ep-idle-screen">
          <div className="ep-idle-card">
            <div className="ep-idle-icon">{exercise.category?.icon ?? '💪'}</div>
            <div className="ep-idle-category">{exercise.category?.name}</div>
            <h1 className="ep-idle-name">{exercise.name}</h1>
            <p className="ep-idle-desc">{exercise.description}</p>

            <div className="ep-idle-meta">
              <span>⏱ {Math.ceil(exercise.duration_sec / 60)} min</span>
              <span>📊 {exercise.difficulty}</span>
              {exercise.metadata?.calories > 0 && (
                <span>🔥 {exercise.metadata.calories} kcal</span>
              )}
            </div>

            {imageUrl && (
              <img
                src={imageUrl}
                alt={exercise.name}
                className="ep-idle-media"
                loading="lazy"
              />
            )}

            <button
              className="ep-btn ep-btn-primary ep-idle-start-btn"
              onClick={beginFlow}
              data-testid="idle-begin-btn"
            >
              Begin Session →
            </button>

            <button
              className="ep-btn-text-skip"
              onClick={() => navigate(-1)}
            >
              ← Go Back
            </button>
          </div>
        </div>
      </>
    )
  }

  // ── Session Summary ────────────────────────────────────────────────────────
  if (phase === 'summary') {
    return (
      <>
        <Cursor enabled={settings?.accessibility?.custom_cursor !== false} />
        <div className="ep-summary-screen">
          <div className="ep-summary-card">
            {/* Header */}
            <div className="ep-summary-confetti" aria-hidden="true">🎊</div>
            <h1 className="ep-summary-title">Session Complete!</h1>
            <p className="ep-summary-subtitle">
              You finished <strong>{exercise.name}</strong>
            </p>

            {/* Stats */}
            <div className="ep-summary-stats">
              <div className="ep-stat-item">
                <div className="ep-stat-value ep-stat-xp">+{xpEarned}</div>
                <div className="ep-stat-label">XP Earned</div>
              </div>
              <div className="ep-stat-item">
                <div className="ep-stat-value">
                  {Math.ceil(exercise.duration_sec / 60)}
                </div>
                <div className="ep-stat-label">Minutes</div>
              </div>
              {exercise.metadata?.calories > 0 && (
                <div className="ep-stat-item">
                  <div className="ep-stat-value">{exercise.metadata.calories}</div>
                  <div className="ep-stat-label">kcal</div>
                </div>
              )}
              <div className="ep-stat-item">
                <div className="ep-stat-value">{steps.length}</div>
                <div className="ep-stat-label">Steps</div>
              </div>
            </div>

            {/* Mood before → after indicator */}
            {moodBefore && (
              <div className="ep-mood-compare">
                <div className="ep-mood-compare-item">
                  <span className="ep-mood-compare-label">Before</span>
                  <span className="ep-mood-compare-val">{['😣','😕','😐','🙂','😄'][moodBefore - 1]}</span>
                </div>
                <div className="ep-mood-compare-arrow">→</div>
                <div className="ep-mood-compare-item">
                  <span className="ep-mood-compare-label">After</span>
                  <span className="ep-mood-compare-val">😄</span>
                </div>
              </div>
            )}

            {/* Badge unlock placeholder */}
            <div className="ep-badge-hint">
              🏅 Check your <Link to="/badges" className="ep-badge-link">Badges</Link> — you may have unlocked something!
            </div>

            {/* Navigation CTAs */}
            <div className="ep-summary-actions">
              <button
                className="ep-btn ep-btn-primary"
                onClick={() => navigate('/exercises')}
                data-testid="summary-next-exercise-btn"
              >
                Continue Next Exercise →
              </button>
              <button
                className="ep-btn ep-btn-secondary"
                onClick={() => navigate('/exercises')}
                data-testid="summary-library-btn"
              >
                Back to Exercise Library
              </button>
              <button
                className="ep-btn-text-skip"
                onClick={() => navigate('/dashboard')}
                data-testid="summary-dashboard-btn"
              >
                Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      </>
    )
  }

  // ── Main 3-panel layout ────────────────────────────────────────────────────
  return (
    <>
      <Cursor enabled={settings?.accessibility?.custom_cursor !== false} />
      <div className="ep-shell" data-phase={phase}>
        {/* Back button */}
        <button
          className="ep-back-btn"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          data-testid="player-back-btn"
        >
          ← Back
        </button>

        {/* Left panel: Readiness check OR live form correction */}
        {phase === 'readiness' ? (
          <ReadinessPanel
            exercise={exercise}
            onReadyToStart={startExercise}
            onSkip={skipReadiness}
            phase={phase}
            currentStep={currentStep}
            steps={steps}
            coachMessage={coachMessage}
            onCoachMessageChange={setCoachMessage}
            allPassed={allPassed}
            onAllPassedChange={setAllPassed}
            cameraRef={sharedCameraRef}
            poseRef={sharedPoseRef}
          />
        ) : (phase === 'playing' || phase === 'paused') ? (
          <FormCorrectionOverlay
            sourceCanvasRef={formState.sourceCanvasRef}
            state={formState}
            phase={phase}
            isRunning={isRunning}
            voiceEnabled={voiceEnabled}
            currentStep={currentStep}
            totalSteps={steps.length}
          />
        ) : (
          <div className="ep-left-placeholder" />
        )}

        {/* Center: Exercise Player */}
        <PlayerPanel
          exercise={exercise}
          steps={steps}
          phase={phase}
          currentStep={currentStep}
          timeLeft={timeLeft}
          totalSecs={totalSecs}
          isRunning={isRunning}
          coachMessage={coachMessage}
          onPlay={startTimer}
          onPause={pauseTimer}
          onSkip={skipToComplete}
          onRewind={rewind10}
        />

        {/* Right: Coach Panel */}
        <CoachPanel
          exercise={exercise}
          steps={steps}
          phase={phase}
          currentStep={currentStep}
          timeLeft={timeLeft}
          totalSecs={totalSecs}
          coachMessage={coachMessage}
          isStarting={isStarting}
          onStart={startExercise}
          onMoodSubmit={submitMoodBefore}
          onMoodAfter={finishExercise}
          allPassed={allPassed}
          voiceEnabled={voiceEnabled}
          onToggleVoice={handleToggleVoice}
        />
      </div>

      {/* ── Mood Picker Centered Popup Modal Overlay ── */}
      {(phase === 'mood_before' || phase === 'complete') && (
        <div className="ep-modal-backdrop" data-testid="mood-modal-backdrop">
          <div className="ep-modal-card">
            <div className="ep-modal-icon">
              {phase === 'mood_before' ? '😊' : '🎉'}
            </div>
            <h2 className="ep-modal-title">
              {phase === 'mood_before' ? 'How are you feeling?' : 'Awesome job!'}
            </h2>
            <p className="ep-modal-question">
              {phase === 'mood_before'
                ? "How's your body feeling right now?"
                : 'How does your body feel now?'}
            </p>

            <div className="ep-modal-mood-row" role="group" aria-label="Mood selection">
              {MOOD_EMOJIS.map((emoji, i) => (
                <button
                  key={i}
                  className={`ep-modal-mood-btn${modalMood === i + 1 ? ' selected' : ''}`}
                  onClick={() => setModalMood(i + 1)}
                  aria-label={MOOD_LABELS[i]}
                  data-testid={phase === 'mood_before' ? `mood-btn-${i + 1}` : `mood-after-btn-${i + 1}`}
                >
                  <span className="ep-modal-mood-emoji">{emoji}</span>
                  <span className="ep-modal-mood-label">{MOOD_LABELS[i]}</span>
                </button>
              ))}
            </div>

            <div className="ep-modal-actions">
              <button
                className="ep-btn ep-btn-primary"
                onClick={() => {
                  if (phase === 'mood_before') {
                    submitMoodBefore(modalMood)
                  } else {
                    finishExercise(modalMood)
                  }
                }}
                disabled={!modalMood}
                data-testid={phase === 'mood_before' ? 'mood-submit-btn' : 'mood-after-submit-btn'}
              >
                {phase === 'mood_before' ? 'Continue →' : 'Save & See Results →'}
              </button>
              <button
                className="ep-btn-text-skip"
                onClick={() => {
                  if (phase === 'mood_before') {
                    submitMoodBefore(null)
                  } else {
                    finishExercise(null)
                  }
                }}
                data-testid={phase === 'mood_before' ? 'mood-skip-btn' : 'mood-after-skip-btn'}
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
