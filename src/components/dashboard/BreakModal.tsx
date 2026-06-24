// src/components/dashboard/BreakModal.tsx
// Full-screen guided break modal.
// SVG ring countdown, step-by-step exercise progression, mood logging, complete mutation.
// PRESERVED CLASS NAMES: .mo .mo.open .tm .mc .mbr .mbd .mld .me .mn2 .mcat
//   .rw .rs .rt .rf .rc2 .rt2 .rl .mst .msp .msp.cur .msp.dn
//   .ctrls .cb .cs .cp .ck .dv .dv.sh .dc .dt .ds

import { useEffect, useRef, useState, useCallback } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api, ROUTES } from '../../lib/api'
import { inv } from '../../lib/queryClient'
import type { NextSession } from '../../types/dashboard.types'
import { useFocusTrap } from '../../hooks/useFocusTrap'

// ── SVG Ring constants ────────────────────────────────────────────────────────
const RADIUS  = 54
const CIRC    = 2 * Math.PI * RADIUS   // ≈ 339.3

// ── Mood options ──────────────────────────────────────────────────────────────
const MOODS = [
  { value: 5, emoji: '😄', label: 'Great'   },
  { value: 4, emoji: '🙂', label: 'Good'    },
  { value: 3, emoji: '😐', label: 'OK'      },
  { value: 2, emoji: '😕', label: 'Meh'     },
  { value: 1, emoji: '😣', label: 'Painful' },
]

// ── Props ─────────────────────────────────────────────────────────────────────
interface Props {
  session:  NextSession
  isOpen:   boolean
  onClose:  () => void
  onNext:   () => void
}

// ── Helper: ring stroke colour based on time remaining ───────────────────────
function ringColor(pct: number): string {
  if (pct > 0.5)  return 'var(--accent,#00d4aa)'
  if (pct > 0.25) return '#F1A935'
  return '#ef4444'
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function BreakModal({ session, isOpen, onClose, onNext }: Props) {
  // Load settings query cache
  const { data: settings } = useQuery<any>({
    queryKey: ['settings'],
    queryFn: () => api.get<any>('/api/settings'),
    staleTime: 60_000,
  });
  // Total seconds: prefer session.duration_min if present, else fall back to 90
  const totalSecs = (session as any).duration_min != null
    ? Math.round((session as any).duration_min * 60)
    : 90

  // Build step list from exercises[] if available, else use session title as one step
  const steps: string[] = ((session as any).exercises ?? [])
    .map((e: { exercise_name: string }) => e.exercise_name)
    .filter(Boolean)

  if (!steps.length) steps.push(session.title)

  const secsPerStep = Math.floor(totalSecs / steps.length)

  // ── State ──────────────────────────────────────────────────────────────────
  const [timeLeft,    setTimeLeft]    = useState(totalSecs)
  const [isRunning,   setIsRunning]   = useState(false)
  const [isDone,      setIsDone]      = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [moodAfter,   setMoodAfter]   = useState<number | null>(null)
  const [showDone,    setShowDone]    = useState(false)

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  useFocusTrap(modalRef, isOpen, onClose)

  // Derived
  const pct       = timeLeft / totalSecs
  const svgOffset = CIRC * (1 - pct)   // matches spec: CIRC*(1-timeLeft/totalSecs)
  const stroke    = ringColor(pct)

  // ── Timer ──────────────────────────────────────────────────────────────────
  const clearTimer = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
  }, [])

  useEffect(() => {
    if (!isRunning) { clearTimer(); return }

    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearTimer()
          setIsRunning(false)
          setIsDone(true)
          setShowDone(true)
          return 0
        }
        // Advance step when crossing each step threshold
        const elapsed    = totalSecs - (prev - 1)
        const nextStep   = Math.min(Math.floor(elapsed / secsPerStep), steps.length - 1)
        setCurrentStep(nextStep)
        return prev - 1
      })
    }, 1000)

    return clearTimer
  }, [isRunning, clearTimer, totalSecs, secsPerStep, steps.length])

  // Reset when modal opens/session changes
  useEffect(() => {
    setTimeLeft(totalSecs)
    setIsRunning(false)
    setIsDone(false)
    setCurrentStep(0)
    setMoodAfter(null)
    setShowDone(false)
  }, [session.id, totalSecs, isOpen])

  // Native Text-to-Speech (TTS) Voice Coaching
  useEffect(() => {
    if (!isOpen || !isRunning) {
      window.speechSynthesis?.cancel();
      return;
    }

    const audioVoice = settings?.accessibility?.audio_voice || 'Off';
    if (audioVoice === 'Off') {
      window.speechSynthesis?.cancel();
      return;
    }

    const textToSpeak = steps[currentStep];
    if (!textToSpeak) return;

    window.speechSynthesis?.cancel(); // cancel any active speech

    const utterance = new SpeechSynthesisUtterance(textToSpeak);

    // Map audioVoice to corresponding SpeechSynthesis voice locale
    let lang = 'en-US';
    if (audioVoice.includes('EN-GB')) lang = 'en-GB';
    else if (audioVoice.includes('EN-AU')) lang = 'en-AU';

    utterance.lang = lang;

    if (window.speechSynthesis) {
      const voices = window.speechSynthesis.getVoices();
      const matchingVoice = voices.find(v => v.lang.toLowerCase().replace('_', '-') === lang.toLowerCase());
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }
    }

    // Set volume based on settings volume preference (default to 60%)
    const volumeScale = (settings?.preferences?.volume ?? 60) / 100;
    utterance.volume = volumeScale;

    window.speechSynthesis?.speak(utterance);

    return () => {
      window.speechSynthesis?.cancel();
    };
  }, [isOpen, isRunning, currentStep, settings, steps]);

  // ── Complete mutation ──────────────────────────────────────────────────────
  const { mutate: completeBreak, isPending: completing } = useMutation({
    mutationFn: () => api.patch(ROUTES.DASH.completeSession(session.id), {
      mood_after:    moodAfter,
      completed_at:  new Date().toISOString(),
    }),
    onSuccess: () => {
      inv.dashboard()
      onClose()
      // Simple DOM toast (avoids adding a toast library dependency)
      const toast = document.createElement('div')
      toast.className = 'break-toast'
      toast.textContent = 'Break complete! 🎉'
      toast.style.cssText = `
        position:fixed;bottom:32px;left:50%;transform:translateX(-50%);
        background:var(--accent,#00d4aa);color:#000;font-weight:700;
        padding:12px 28px;border-radius:100px;z-index:10000;
        animation:slideUp .4s cubic-bezier(.34,1.56,.64,1);
        font-size:.9rem;box-shadow:0 4px 20px rgba(0,212,170,.4);
      `
      document.body.appendChild(toast)
      setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity .3s'; setTimeout(() => toast.remove(), 320) }, 3000)
    },
  })

  // Format mm:ss
  const mins    = Math.floor(timeLeft / 60)
  const secs    = timeLeft % 60
  const display = `${mins}:${secs.toString().padStart(2, '0')}`

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div ref={modalRef} className={`mo${isOpen ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label="Break session modal">
      <div className="tm">
        <button className="mc" onClick={onClose} aria-label="Close modal">✕</button>

        {/* Exercise view */}
        {!showDone && (
          <div id="exV">
            <div className="mbr">
              <div className="mld"></div>
              <div className="mbd">
                {steps.length} exercise{steps.length !== 1 ? 's' : ''} · {Math.ceil(totalSecs / 60)} min
              </div>
            </div>

            <span className="me">🧘</span>

            <div className="mn2">{session.title}</div>
            <div className="mcat">{session.description}</div>

            <div className="rw">
              <svg className="rs" viewBox="0 0 180 180">
                <circle className="rt" cx="90" cy="90" r="80"
                  fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="10" />
                <circle className="rf" cx="90" cy="90" r="80"
                  fill="none" stroke={stroke} strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="502"
                  strokeDashoffset={502 * (1 - pct)}
                  style={{ transition: 'stroke-dashoffset .9s linear, stroke .5s ease' }}
                />
              </svg>
              <div className="rc2">
                <div className="rt2" style={{ color: stroke, transition: 'color .5s ease' }}>{display}</div>
                <div className="rl">{isRunning ? 'In Progress' : timeLeft === totalSecs ? 'Ready' : 'Paused'}</div>
              </div>
            </div>

            {/* Step progression pills */}
            <div className="mst">
              {steps.map((step, i) => (
                <div
                  key={i}
                  className={`msp${i === currentStep ? ' cur' : ''}${i < currentStep ? ' dn' : ''}`}
                >
                  <div className="sn">{i < currentStep ? '✓' : i + 1}</div>
                  {step}
                </div>
              ))}
            </div>

            <div className="ctrls">
              <button
                className="cb cs"
                onClick={() => setIsRunning(r => !r)}
                aria-label={isRunning ? 'Pause break' : 'Start break'}
              >
                {isRunning ? '⏸ Pause' : timeLeft === totalSecs ? '▶ Start' : '▶ Resume'}
              </button>
              <button className="cb ck" onClick={onNext} aria-label="Skip to next break" title="Skip">
                ⏭
              </button>
            </div>
          </div>
        )}

        {/* Done overlay */}
        <div className={`dv${showDone ? ' sh' : ''}`}>
          <div className="dc">🎉</div>
          <div className="dt">Nailed it!</div>
          <div className="ds">{session.title} complete! +1 break · Streak safe 🔥</div>

          {/* Mood picker */}
          <div style={{ margin: '16px 0' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: 12 }}>How do you feel?</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              {MOODS.map(m => (
                <button
                  key={m.value}
                  className={`ck${moodAfter === m.value ? ' sel' : ''}`}
                  onClick={() => setMoodAfter(m.value)}
                  aria-label={m.label}
                  title={m.label}
                  style={{
                    fontSize: '1.6rem',
                    background: moodAfter === m.value ? 'var(--accent,#00d4aa)' : 'var(--surface,#1a1d2e)',
                    border: `2px solid ${moodAfter === m.value ? 'var(--accent,#00d4aa)' : 'var(--border,rgba(255,255,255,.08))'}`,
                    borderRadius: 12,
                    padding: '10px 14px',
                    cursor: 'pointer',
                    transition: 'all .2s ease',
                  }}
                >
                  {m.emoji}
                </button>
              ))}
            </div>
          </div>

          <div className="da">
            <button
              className="dab dp2"
              disabled={completing}
              onClick={() => completeBreak()}
              aria-label="Complete Break"
            >
              {completing ? 'Saving…' : 'Complete Break ✓'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
