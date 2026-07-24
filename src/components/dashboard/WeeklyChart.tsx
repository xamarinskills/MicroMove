import { useState } from 'react'
import type { WeeklyProgress } from '../../types/dashboard.types'

interface Props {
  weeklyData: WeeklyProgress[]
  monthlyData?: WeeklyProgress[]
  threeMonthData?: WeeklyProgress[]
  isPremium: boolean
}


export default function WeeklyChart({ weeklyData, monthlyData = [], threeMonthData = [], isPremium }: Props) {
  const [activeTab, setActiveTab] = useState('W')

  const chartData = activeTab === '3M'
    ? threeMonthData
    : activeTab === 'M'
    ? monthlyData
    : weeklyData

  const cardTitle = activeTab === '3M'
    ? '3-Month Breaks Completed'
    : activeTab === 'M'
    ? 'Monthly Breaks Completed'
    : 'Weekly Breaks Completed'

  const targetText = chartData.length > 0
    ? `Target: ${chartData[0]?.target ?? 9} breaks/period`
    : 'Target: 9 breaks/day'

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
          <div className="card-title">{cardTitle}</div>
          <div className="card-sub">{targetText}</div>
        </div>
        <div className="card-actions">
          {['W','M','3M'].map(t => (
            <button key={t} className={`tab-btn ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>{t}</button>
          ))}
        </div>
      </div>

      <div className="bar-chart">
        {isPremium && chartData.length > 0
          ? renderBars(chartData)
          : isPremium
          ? (
            <div style={{ width: '100%', textAlign: 'center', padding: '24px 0', color: 'var(--muted)', fontSize: '0.85rem', gridColumn: '1 / -1' }}>
              No breaks completed yet — finish your first session to see your chart.
            </div>
          )
          : (
            // Free user — honest empty columns under the blur overlay (no fake heights)
            Array.from({ length: 7 }, (_, i) => (
              <div className="bar-col" key={i}>
                <div className="bar-wrap">
                  <div className="bar dim" style={{ height: '4%', opacity: 0.12 }} />
                </div>
                <div className="bar-day" style={{ opacity: 0.2 }}>—</div>
              </div>
            ))
          )
        }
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
