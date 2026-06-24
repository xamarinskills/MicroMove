import { useEffect, useRef, useState } from 'react'
import type { HealthScore } from '../../types/dashboard.types'

interface Props { score: HealthScore | null }

const CIRC = 2 * Math.PI * 65  // r=65 → 408.4

export default function HealthScoreRing({ score }: Props) {
  const [displayed, setDisplayed] = useState(0)
  const circleRef = useRef<SVGCircleElement>(null)

  useEffect(() => {
    if (!score) return
    const target = typeof score.score === 'number' && !isNaN(score.score) ? score.score : 0
    // Count-up
    let val = 0
    const id = setInterval(() => {
      val += 2
      if (val >= target) { val = target; clearInterval(id) }
      setDisplayed(val)
    }, 20)
    // SVG stroke animation
    if (circleRef.current) {
      const offset = CIRC * (1 - target / 100)
      circleRef.current.style.strokeDashoffset = String(CIRC)
      requestAnimationFrame(() => {
        if (circleRef.current) {
          circleRef.current.style.transition = 'stroke-dashoffset 1.5s cubic-bezier(0.34,1.2,0.64,1)'
          circleRef.current.style.strokeDashoffset = String(offset)
        }
      })
    }
    return () => clearInterval(id)
  }, [score])

  if (!score) {
    return (
      <div className="streak-card" style={{ position: 'relative', overflow: 'hidden' }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="card-title">Health Score</div>
        </div>
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 12, padding: '32px 0',
        }}>
          <div style={{ fontSize: '2.5rem', opacity: 0.3 }}>🔒</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--muted)', textAlign: 'center' }}>
            Upgrade to Basic to unlock your Health Score
          </div>
          <a href="/settings?tab=billing" className="live-btn" style={{ textDecoration: 'none' }}>Upgrade →</a>
        </div>
      </div>
    )
  }

  return (
    <div className="streak-card">
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="card-title">Health Score</div>
          <div className="card-sub">Based on consistency &amp; pain</div>
        </div>
        <div className="score-week-badge">+{score.change_this_week} this week</div>
      </div>

      <div className="score-ring-wrap">
        <svg className="score-svg" viewBox="0 0 160 160">
          <circle className="score-bg" cx="80" cy="80" r="65" />
          <circle className="score-fill-2" cx="80" cy="80" r="65" />
          <circle
            ref={circleRef}
            className="score-fill"
            cx="80" cy="80" r="65"
            style={{ strokeDasharray: CIRC, strokeDashoffset: CIRC }}
          />
        </svg>
        <div className="score-center">
          <div className="score-num" id="healthNum">{displayed}</div>
          <div className="score-label">out of 100</div>
        </div>
      </div>

      <div className="score-breakdown">
        {[
        { label: 'Consistency', value: `${score.consistency_pct}%`,               color: 'var(--accent)'  },
          { label: 'Pain Avg',    value: score.pain_avg?.toFixed(1) ?? '—',          color: 'var(--accent2)' },
          { label: 'Avg/Day',     value: score.avg_breaks_day?.toFixed(1) ?? '—',    color: '#F1A935'        },
          { label: 'Streak',      value: `🔥${score.streak_days ?? '—'}`,            color: 'var(--accent3)' },
        ].map(item => (
          <div className="score-item" key={item.label}>
            <div className="score-item-val" style={{ color: item.color }}>{item.value}</div>
            <div className="score-item-label">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
