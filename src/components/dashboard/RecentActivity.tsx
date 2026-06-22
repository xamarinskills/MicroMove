import type { RecentActivity } from '../../types/dashboard.types'

interface Props { activities: RecentActivity[] }

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 2)   return 'just now'
  if (mins < 60)  return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)   return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days === 1) return 'Yesterday'
  return `${days}d ago`
}

export default function RecentActivity({ activities }: Props) {
  if (!activities.length) {
    return (
      <div className="log-card">
        <div className="card-header">
          <div>
            <div className="card-title">Recent Activity</div>
            <div className="card-sub">Today's completed breaks</div>
          </div>
        </div>
        <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--muted)', fontSize: '0.85rem' }}>
          No activity yet today. Start your first break! 🧘
        </div>
      </div>
    )
  }

  return (
    <div className="log-card">
      <div className="card-header">
        <div>
          <div className="card-title">Recent Activity</div>
          <div className="card-sub">Today's completed breaks</div>
        </div>
        <button className="tab-btn">View All</button>
      </div>

      <div className="log-list">
        {activities.map((a) => (
          <div className="log-item" key={a.id}>
            <div className={`log-icon ${a.icon_color}`}>{a.icon}</div>
            <div className="log-body">
              <div className="log-title">{a.title}</div>
              <div className="log-meta">{a.meta}</div>
            </div>
            <div className="log-time">{relativeTime(a.time_iso || a.time)}</div>
            {a.completed && <div className="log-check">✓</div>}
          </div>
        ))}
      </div>
    </div>
  )
}
