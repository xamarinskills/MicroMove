import { useEffect, useRef, useState } from 'react'
import type { PainTrend } from '../../types/dashboard.types'

interface Props { trend: PainTrend[]; isBasicPlus: boolean }

function buildPath(points: { x: number; y: number }[], W: number, H: number) {
  if (points.length < 2) return { line: '', area: '' }
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  const area = `${line} L${points[points.length - 1].x},${H} L${points[0].x},${H} Z`
  return { line, area }
}

export default function PainChart({ trend, isBasicPlus }: Props) {
  const [activeTab, setActiveTab] = useState('30d')
  const tabs = ['30d', '90d']
  const pathRef = useRef<SVGPathElement>(null)
  const W = 400; const H = 120

  const filteredTrend = trend.filter(t => {
    if (!t.date) return false
    const logDate = new Date(t.date)
    const baseDate = trend.length > 0 ? new Date(trend[trend.length - 1].date) : new Date()
    const cutoff = new Date(baseDate)
    cutoff.setHours(0, 0, 0, 0)
    if (activeTab === '30d') {
      cutoff.setDate(cutoff.getDate() - 30)
    } else {
      cutoff.setDate(cutoff.getDate() - 90)
    }
    return logDate >= cutoff
  })

  const maxScore = 10
  const points = filteredTrend.map((t, i) => ({
    x: filteredTrend.length > 1 ? (i / (filteredTrend.length - 1)) * W : W / 2,
    y: H - (t.score / maxScore) * H,
  }))
  const { line, area } = buildPath(points, W, H)

  const labels = filteredTrend.length > 0
    ? [filteredTrend[0].date, filteredTrend[Math.floor(filteredTrend.length / 2)]?.date ?? '', filteredTrend[filteredTrend.length - 1].date].map(d => {
        if (!d) return ''
        const dt = new Date(d)
        return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      })
    : ['—', '—', '—']

  useEffect(() => {
    const el = pathRef.current
    if (!el || !isBasicPlus) return
    const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 1000
    el.style.strokeDasharray = String(len)
    el.style.strokeDashoffset = String(len)
    requestAnimationFrame(() => {
      el.style.transition = 'stroke-dashoffset 2s ease 0.5s'
      el.style.strokeDashoffset = '0'
    })
  }, [filteredTrend, isBasicPlus])

  return (
    <div className="dash-card" style={{ position: 'relative', overflow: 'hidden' }}>
      {!isBasicPlus && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 10,
          backdropFilter: 'blur(6px)', background: 'rgba(7,8,13,0.5)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
        }}>
          <span style={{ fontSize: '1.5rem' }}>📉</span>
          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Pain Trend Chart</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Basic plan required</div>
          <a href="/settings?tab=billing" className="live-btn" style={{ textDecoration: 'none' }}>Upgrade →</a>
        </div>
      )}

      <div className="card-header">
        <div>
          <div className="card-title">Pain Reduction Over Time</div>
          <div className="card-sub">Self-reported pain score (0 = no pain, 10 = severe)</div>
        </div>
        <div className="card-actions">
          {tabs.map(t => (
            <button
              key={t}
              className={`tab-btn ${activeTab === t ? 'active' : ''}`}
              onClick={() => setActiveTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="pain-chart-wrap">
        {filteredTrend.length > 1 ? (
          <svg className="pain-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent3)" stopOpacity="0.3" />
                <stop offset="100%" stopColor="var(--accent3)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {area && <path className="pain-area" d={area} />}
            {line && <path ref={pathRef} className="pain-line" d={line} />}
            <g className="pain-dots">
              {points.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="4" fill="var(--accent3)"
                  style={{ animationDelay: `${0.5 + i * 0.1}s` }} />
              ))}
            </g>
          </svg>
        ) : (
          <div style={{
            height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.82rem', color: 'var(--muted)', gap: 8, border: '1px dashed var(--border)', borderRadius: '12px'
          }}>
            <span>📉</span>
            <span>No pain logs yet. Submit a score in the Pain Tracker below!</span>
          </div>
        )}
      </div>

      <div className="pain-x-axis">
        {labels.map((l, i) => <span key={i}>{l}</span>)}
      </div>

      {filteredTrend.length > 1 && (() => {
        const first = filteredTrend[0].score
        const last = filteredTrend[filteredTrend.length - 1].score
        let insightMsg: string
        if (last < first) {
          insightMsg = `📉 Down from ${first.toFixed(1)} to ${last.toFixed(1)} — great progress!`
        } else if (last > first) {
          insightMsg = `📈 Up from ${first.toFixed(1)} to ${last.toFixed(1)} — consider logging more sessions.`
        } else {
          insightMsg = `➡️ Stable at ${last.toFixed(1)} — maintain your current routine!`
        }
        return <div className="pain-insight">{insightMsg}</div>
      })()}

    </div>
  )
}
