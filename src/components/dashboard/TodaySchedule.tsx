import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ROUTES } from '../../lib/api'
import { inv } from '../../lib/queryClient'
import type { TodaySession } from '../../types/dashboard.types'

interface Props { sessions: TodaySession[] }

const STATUS_CONFIG = {
  completed: { dot: 'done', label: 'Done', badge: 'sched-status-done' },
  in_progress: { dot: 'now', label: 'Now', badge: 'sched-status-now' },
  scheduled: { dot: 'future', label: '', badge: '' },
  skipped: { dot: 'future', label: 'Skipped', badge: 'sched-status-done' },
  cancelled: { dot: 'future', label: 'Cancelled', badge: 'sched-status-done' },
} as const

type SessionStatus = keyof typeof STATUS_CONFIG

export default function TodaySchedule({ sessions }: Props) {
  const qc = useQueryClient()

  // Filter out any hydration reminder items — hydration is notification-only
  const displaySessions = (sessions || []).filter(s =>
    (s as any).type !== 'hyd' &&
    !s.exercise?.toLowerCase().includes('hydration')
  )

  const { mutate: startSession, isPending: starting, variables: startingId } = useMutation({
    mutationFn: (id: string) => api.patch(ROUTES.DASH.startSession(id), {}),
    onSuccess: () => inv.dashboard(),
  })
  const { mutate: completeSession, isPending: completing, variables: completingId } = useMutation({
    mutationFn: (id: string) => api.patch(ROUTES.DASH.completeSession(id), {}),
    onSuccess: () => inv.dashboard(),
  })

  if (!displaySessions.length) {
    return (
      <div className="upcoming-card">
        <div className="card-title">Today's Schedule</div>
        <div className="card-sub" style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: 2 }}>
          No sessions scheduled yet
        </div>
      </div>
    )
  }

  return (
    <div className="upcoming-card">
      <div className="card-title">Today's Schedule</div>
      <div className="card-sub" style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: 2 }}>
        {displaySessions.length} breaks · All day
      </div>

      <div className="schedule-timeline">
        {displaySessions.map((s, i) => {
          const cfg = STATUS_CONFIG[(s.status as SessionStatus)] ?? STATUS_CONFIG.scheduled
          const isStarting = starting && startingId === s.id
          const isCompleting = completing && completingId === s.id

          // dot content: index+1 for future, ✓ for done, ▶ for in_progress
          const dotContent =
            s.status === 'completed' ? '✓' :
              s.status === 'in_progress' ? '▶' :
                String(i + 1)

          return (
            <div className="sched-item" key={s.id}>
              <div className={`sched-dot ${cfg.dot}`}>{dotContent}</div>
              <div className="sched-body">
                <div className="sched-time">{s.time}</div>
                <div className="sched-ex" style={s.status === 'cancelled' ? { textDecoration: 'line-through', color: 'var(--muted)' } : undefined}>
                  {s.exercise}
                </div>
              </div>

              {s.status === 'completed' && <div className="sched-status-done">Done</div>}
              {s.status === 'in_progress' && <div className="sched-status-now">Now</div>}
              {s.status === 'scheduled' && (
                <button
                  className="live-btn"
                  style={{ padding: '4px 12px', fontSize: '0.72rem' }}
                  disabled={starting}
                  onClick={() => startSession(s.id)}
                >
                  {isStarting ? '…' : 'Start'}
                </button>
              )}
              {s.status === 'in_progress' && (
                <button
                  className="live-btn"
                  style={{ padding: '4px 12px', fontSize: '0.72rem' }}
                  disabled={completing}
                  onClick={() => completeSession(s.id)}
                >
                  {isCompleting ? '…' : 'Done ✓'}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
