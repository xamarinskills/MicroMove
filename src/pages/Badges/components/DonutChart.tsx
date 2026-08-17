import { useEffect, useRef } from 'react';

interface RingData {
  radius: number;
  strokeWidth: number;
  pct: number;        // 0–1
  color: string;
  label: string;
  count: number;
}

interface Props {
  rings: RingData[];
  centerCount: number;
  centerLabel?: string;
  size?: number;
  triggered?: boolean;
}

export default function DonutChart({ rings, centerCount, centerLabel = 'Total Badges', size = 320, triggered = false }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const half = size / 2;

  useEffect(() => {
    if (!triggered || !svgRef.current) return;
    rings.forEach((ring, i) => {
      const circumference = 2 * Math.PI * ring.radius;
      const target = circumference - circumference * Math.min(ring.pct, 1);
      const el = svgRef.current!.querySelector<SVGCircleElement>(`[data-ring="${i}"]`);
      if (el) {
        el.style.strokeDasharray = `${circumference}`;
        el.style.strokeDashoffset = `${target}`;
      }
    });
  }, [triggered]);

  return (
    <div className="donut-chart-wrap" style={{ position: 'relative', width: size, height: size }}>
      <svg ref={svgRef} viewBox={`0 0 ${size} ${size}`} width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {rings.map((ring, i) => {
          const circumference = 2 * Math.PI * ring.radius;
          return (
            <circle
              key={i}
              data-ring={i}
              cx={half}
              cy={half}
              r={ring.radius}
              fill="none"
              stroke={ring.color}
              strokeWidth={ring.strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference}
              style={{ transition: `stroke-dashoffset 1.8s cubic-bezier(0.16,1,0.3,1) ${i * 0.15}s` }}
            />
          );
        })}
        {/* Background ghost rings */}
        {rings.map((ring, i) => (
          <circle
            key={`bg-${i}`}
            cx={half}
            cy={half}
            r={ring.radius}
            fill="none"
            stroke="var(--donut-track, rgba(255,255,255,0.06))"
            strokeWidth={ring.strokeWidth}
          />
        ))}
      </svg>

      {/* Center text */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
        }}
      >
        <span className="donut-center-num">{centerCount}</span>
        <span className="donut-center-lbl">{centerLabel}</span>
      </div>

      {/* Ring labels */}
      <div className="donut-legend">
        {rings.map((ring, i) => (
          <div key={i} className="donut-legend-item">
            <span className="donut-legend-dot" style={{ background: ring.color }} />
            <span className="donut-legend-label">{ring.label}</span>
            <span className="donut-legend-count" style={{ color: ring.color }}>{ring.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
