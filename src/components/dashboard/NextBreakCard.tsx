import { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api, ROUTES } from '../../lib/api'
import { inv } from '../../lib/queryClient'
import type { NextSession } from '../../types/dashboard.types'

interface Props { session: NextSession | null; onStart?: () => void }

function fmt(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${String(sec).padStart(2, '0')}`
}

export default function NextBreakCard({ session, onStart }: Props) {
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
    return (
      <div className="live-card" style={{ justifyContent: 'center' }}>
        <div className="live-icon">🎉</div>
        <div className="live-body">
          <div className="live-title">All done for today!</div>
          <div className="live-desc">You've completed all scheduled breaks. Great work!</div>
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
