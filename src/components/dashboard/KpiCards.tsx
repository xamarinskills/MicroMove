import { useEffect, useRef, useState } from 'react'
import { CheckSquare, Flame, Activity, Timer } from 'lucide-react'
import type { DashboardStats } from '../../types/dashboard.types'

interface Props { stats: DashboardStats | undefined; isLoading: boolean }

function useCountUp(target: number, duration = 800) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!target) return
    let start: number | null = null
    const step = (ts: number) => {
      if (!start) start = ts
      const prog = Math.min((ts - start) / duration, 1)
      setVal(Math.floor(prog * target))
      if (prog < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration])
  return val
}

function KpiCard({
  label, icon, value, unit, delta, deltaType, barWidth, barColor, valColor,
}: {
  label: string; icon: React.ReactNode; value: number; unit: string
  delta: string; deltaType: 'up' | 'down'
  barWidth: number; barColor: string; valColor?: string
}) {
  const counted = useCountUp(value)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = barRef.current
    if (!el) return
    const id = setTimeout(() => {
      el.style.width = '0'
      requestAnimationFrame(() => {
        el.style.transition = 'width 1.4s cubic-bezier(0.4,0,0.2,1)'
        el.style.width = `${barWidth}%`
      })
    }, 200)
    return () => clearTimeout(id)
  }, [barWidth])

  return (
    <div className="kpi-card">
      <div className="kpi-header">
        <div className="kpi-label">{label}</div>
        <div
          className="kpi-icon"
          style={{
            color: barColor,
            borderColor: `${barColor}33`,
            ['--icon-hover-bg' as any]: `${barColor}15`
          }}
        >
          {icon}
        </div>
      </div>
      <div className="kpi-val" style={valColor ? { color: valColor } : undefined}>
        {Number.isInteger(value) ? counted : value.toFixed(1)}
        <span className="unit">{unit}</span>
      </div>
      <div className={`kpi-delta ${deltaType}`}>{delta}</div>
      <div className="kpi-bar">
        <div className="kpi-bar-fill" ref={barRef} style={{ background: barColor }} />
      </div>
    </div>
  )
}

export default function KpiCards({ stats, isLoading }: Props) {
  if (isLoading || !stats) {
    return (
      <div className="kpi-row">
        {[0,1,2,3].map(i => (
          <div className="kpi-card" key={i} style={{ opacity: 0.4 }}>
            <div style={{ height: 80, background: 'var(--border)', borderRadius: 8 }} />
          </div>
        ))}
      </div>
    )
  }

  const painBarWidth = Math.round((1 - stats.pain_score / 10) * 100)

  const cards = [
    {
      label: 'Breaks Today',
      icon: <CheckSquare size={20} />,
      value: stats.breaks_today,
      unit: `/${stats.breaks_target}`,
      delta: stats.breaks_delta >= 0
        ? `↑ ${stats.breaks_delta} more than yesterday`
        : `↓ ${Math.abs(stats.breaks_delta)} fewer than yesterday`,
      deltaType: stats.breaks_delta >= 0 ? 'up' : 'down' as 'up'|'down',
      barWidth: Math.round((stats.breaks_today / stats.breaks_target) * 100),
      barColor: 'var(--accent)',
    },
    {
      label: 'Streak',
      icon: <Flame size={20} />,
      value: stats.streak_days,
      unit: 'd',
      delta: stats.streak_is_best ? '↑ Personal best!' : `↑ Keep it up!`,
      deltaType: 'up' as 'up'|'down',
      barWidth: Math.min(100, Math.round((stats.streak_days / 30) * 100)),
      barColor: '#F1A935',
    },
    {
      label: 'Pain Score',
      icon: <Activity size={20} />,
      value: stats.pain_score,
      unit: '/10',
      delta: `↓ From ${stats.pain_from.toFixed(1)} last month`,
      deltaType: 'up' as 'up'|'down',
      barWidth: painBarWidth,
      barColor: 'var(--accent)',
      valColor: 'var(--accent)',
    },
    {
      label: 'Time Moved',
      icon: <Timer size={20} />,
      value: stats.time_moved_minutes,
      unit: 'min',
      delta: `↑ On track for ${stats.time_goal_minutes}min goal`,
      deltaType: 'up' as 'up'|'down',
      barWidth: Math.round((stats.time_moved_minutes / stats.time_goal_minutes) * 100),
      barColor: 'var(--accent2)',
    },
  ]

  return (
    <div className="kpi-row">
      {cards.map(c => <KpiCard key={c.label} {...c} />)}
    </div>
  )
}
