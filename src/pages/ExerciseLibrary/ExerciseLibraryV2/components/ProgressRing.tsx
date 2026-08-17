import React from 'react'

interface ProgressRingProps {
  pct: number
  radius?: number
  strokeWidth?: number
  color?: string
  trackColor?: string
}

export default function ProgressRing({
  pct,
  radius = 26,
  strokeWidth = 6,
  color = 'var(--accent, #C8F135)',
  trackColor = 'rgba(15, 23, 42, 0.1)'
}: ProgressRingProps) {
  const circ = 2 * Math.PI * radius
  const cappedPct = Math.min(Math.max(pct, 0), 100)

  // Animates from 0% on mount to create drawing effect
  const [animatedPct, setAnimatedPct] = React.useState(0)
  React.useEffect(() => {
    const t = setTimeout(() => setAnimatedPct(cappedPct), 100)
    return () => clearTimeout(t)
  }, [cappedPct])

  const offset = circ - (animatedPct / 100) * circ

  return (
    <svg width={radius * 2 + strokeWidth * 2} height={radius * 2 + strokeWidth * 2}>
      <circle
        cx={radius + strokeWidth}
        cy={radius + strokeWidth}
        r={radius}
        stroke={trackColor}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <circle
        cx={radius + strokeWidth}
        cy={radius + strokeWidth}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.25, 1, 0.5, 1)' }}
      />
    </svg>
  )
}
