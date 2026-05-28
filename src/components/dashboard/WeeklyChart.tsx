import { useState } from 'react'
import type { WeeklyProgress } from '../../types/dashboard.types'

interface Props { data: WeeklyProgress[]; isPremium: boolean }

const PLACEHOLDER = [55, 78, 89, 100, 67, 20, 20]

export default function WeeklyChart({ data, isPremium }: Props) {
  const [activeTab, setActiveTab] = useState('W')

  const renderBars = (entries: WeeklyProgress[]) =>
    entries.map((d, i) => {
      const pct = d.target > 0 ? Math.round((d.breaks / d.target) * 100) : 0
      const type = d.is_today ? 'today' : pct >= 100 ? 'accent' : 'dim'
      return (
        <div className="bar-col" key={i}>
          <div className="bar-wrap">
            <div
              className={`bar ${type}`}
              style={{
                height: `${Math.max(pct, 4)}%`,
                animationDelay: `${i * 0.05}s`,
                opacity: d.is_future ? 0.3 : 1,
              }}
            >
              <span className="bar-tooltip">
                {d.is_future ? 'Upcoming' : `${d.breaks}/${d.target}`}
              </span>
            </div>
          </div>
          <div className={`bar-day ${d.is_today ? 'today-label' : ''}`} style={d.is_future ? { opacity: 0.4 } : undefined}>
            {d.day}
          </div>
        </div>
      )
    })

  return (
    <div className="dash-card" style={{ position: 'relative', overflow: 'hidden' }}>
      {!isPremium && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 10,
          backdropFilter: 'blur(6px)', background: 'rgba(7,8,13,0.5)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
        }}>
          <span style={{ fontSize: '1.5rem' }}>📊</span>
          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Weekly Stats</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Basic plan required</div>
          <a href="/settings?tab=billing" className="live-btn" style={{ textDecoration: 'none' }}>Upgrade →</a>
        </div>
      )}

      <div className="card-header">
        <div>
          <div className="card-title">Weekly Breaks Completed</div>
          <div className="card-sub">
            {data.length > 0
              ? `Target: ${data[0]?.target ?? 9} breaks/day`
              : 'Target: 9 breaks/day'}
          </div>
        </div>
        <div className="card-actions">
          {['W','M','3M'].map(t => (
            <button key={t} className={`tab-btn ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>{t}</button>
          ))}
        </div>
      </div>

      <div className="bar-chart">
        {isPremium && data.length > 0
          ? renderBars(data)
          : PLACEHOLDER.map((h, i) => (
              <div className="bar-col" key={i}>
                <div className="bar-wrap">
                  <div className="bar dim" style={{ height: `${h}%`, opacity: isPremium ? 1 : 0.3 }} />
                </div>
                <div className="bar-day" style={{ opacity: 0.3 }}>—</div>
              </div>
            ))}
      </div>

      <div className="chart-legend">
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'var(--accent)' }} /> Completed
        </div>
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'rgba(200,241,53,0.2)' }} /> Below target
        </div>
      </div>
    </div>
  )
}
