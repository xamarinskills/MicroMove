import { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api, ROUTES } from '../../lib/api'
import { inv } from '../../lib/queryClient'
import type { NextSession } from '../../types/dashboard.types'

interface Props {
  session: NextSession | null
  onStart?: () => void
  breaksToday?: number
  breaksTarget?: number
}

function fmt(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${String(sec).padStart(2, '0')}`
}

export default function NextBreakCard({ session, onStart, breaksToday, breaksTarget }: Props) {
  const [secs, setSecs] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!session) return
    const tick = () => {
      const now = Date.now()
      const target = new Date(session.scheduled_at).getTime()
      const remaining = Math.max(0, Math.floor((target - now) / 1000))
      const totalWindow = session.duration_secs ?? 3600
      const elapsed = totalWindow - remaining
      setSecs(remaining)
      setProgress(Math.min(100, (elapsed / totalWindow) * 100))
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [session])

  const timerColor =
    secs < 10 ? '#ef4444' : secs < 60 ? '#F1A935' : 'var(--accent)'

  const { mutate: startSession, isPending } = useMutation({
    mutationFn: () => api.patch(ROUTES.DASH.startSession(session!.id), {}),
    onSuccess: () => { inv.dashboard(); onStart?.() },
  })

  if (!session) {
    const today = breaksToday ?? 5
    const target = breaksTarget ?? 5
    const isGoalMet = today >= target

    return (
      <div className="live-card" style={{ justifyContent: 'center' }}>
        <div className="live-icon">{isGoalMet ? '🎉' : '🧘'}</div>
        <div className="live-body">
          <div className="live-title">
            {isGoalMet ? 'All done for today!' : 'Keep it going!'}
          </div>
          <div className="live-desc">
            {isGoalMet
              ? `You've completed ${today} breaks today and met your daily target. Great work!`
              : `You've completed ${today} of ${target} breaks today. Start an ad-hoc break or schedule more to reach your goal.`}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="live-card">
      <div className="live-icon">🧘</div>
      <div className="live-body">
        <div className="live-badge">
          <div className="live-dot" />
          Next Break In
        </div>
        <div className="live-title">{session.title}</div>
        <div className="live-desc">{session.description}</div>
      </div>
      <div className="live-right">
        <div className="live-timer" style={{ color: timerColor }}>{fmt(secs)}</div>
        <div className="live-prog">
          <div className="live-prog-fill" style={{ width: `${progress}%`, transition: 'width 1s linear' }} />
        </div>
        <button
          className="live-btn"
          onClick={() => startSession()}
          disabled={isPending}
        >
          {isPending ? 'Starting…' : 'Start Early →'}
        </button>
      </div>
    </div>
  )
}
