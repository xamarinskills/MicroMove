import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface KineticStatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon: string; // e.g. "🟢", "🔥", etc.
  accentColor: string; // hex color code e.g. "#c8ff00"
  sparklinePoints: number[];
  trendDirection: 'up' | 'down' | 'neutral';
  trendText: string;
  trendColorClass: string; // CSS class for trend color
}

// Utility to convert hex to rgba
function hexToRgba(hex: string, alpha: number): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function KineticStatCard({
  label,
  value,
  unit = '',
  icon,
  accentColor,
  sparklinePoints,
  trendDirection,
  trendText,
  trendColorClass
}: KineticStatCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [sparklineKey, setSparklineKey] = useState(0);

  // Generate sparkline path coordinates
  const N = sparklinePoints.length;
  let pathD = '';
  let finalPoint = { x: 45, y: 11 };

  if (N > 0) {
    const min = Math.min(...sparklinePoints);
    const max = Math.max(...sparklinePoints);
    const range = max - min || 1;

    const coords = sparklinePoints.map((val, i) => {
      // 50px width, 22px height. Leaving 4px boundary for the final coordinate
      const x = (i / (N - 1)) * 42 + 2;
      const y = 20 - ((val - min) / range) * 16 + 1;
      return { x, y };
    });

    pathD = coords.map((c, i) => (i === 0 ? `M ${c.x} ${c.y}` : `L ${c.x} ${c.y}`)).join(' ');
    finalPoint = coords[coords.length - 1];
  }

  // Draw-in animation variants for the sparkline path
  const pathVariants = {
    hidden: { pathLength: 0 },
    visible: {
      pathLength: 1,
      transition: { duration: 1.2, ease: 'easeOut' as const }
    }
  };


  return (
    <motion.div
      className="biopod-card"
      onHoverStart={() => {
        setIsHovered(true);
        setSparklineKey(prev => prev + 1); // Replay draw animation on hover
      }}
      onHoverEnd={() => setIsHovered(false)}
      whileHover={{
        y: -6,
        borderColor: hexToRgba(accentColor, 0.3),
        boxShadow: `0 12px 40px ${hexToRgba(accentColor, 0.12)}`
      }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    >
      {/* Top Glow Bar */}
      <motion.div
        className="biopod-glow-bar"
        style={{
          background: `linear-gradient(90deg, ${accentColor}, transparent)`
        }}
        animate={{ opacity: isHovered ? 1.0 : 0.4 }}
        transition={{ duration: 0.2 }}
      />

      {/* Row 1: Icon + Label */}
      <div className="biopod-row-1">
        <span className="biopod-icon" style={{ color: accentColor }}>
          {icon}
        </span>
        <span className="biopod-label">{label}</span>
      </div>

      {/* Row 2: Value + Sparkline SVG */}
      <div className="biopod-row-2">
        <div className="biopod-val-wrap">
          <span className="biopod-val">{value}</span>
          {unit && <span className="biopod-unit">{unit}</span>}
        </div>

        {/* Dynamic Inline Sparkline SVG */}
        <div className="biopod-sparkline-box">
          {N > 0 && (
            <svg viewBox="0 0 50 22" width="50" height="22" className="biopod-sparkline-svg">
              <defs>
                <linearGradient id={`sparkline-grad-${label}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accentColor} stopOpacity="0.2" />
                  <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Area Gradient Fill */}
              {pathD && (
                <path
                  d={`${pathD} L ${finalPoint.x} 22 L 2 22 Z`}
                  fill={`url(#sparkline-grad-${label})`}
                />
              )}

              {/* Line Stroke */}
              {pathD && (
                <motion.path
                  key={sparklineKey}
                  d={pathD}
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="2"
                  strokeOpacity="0.5"
                  variants={pathVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                />
              )}

              {/* Pulsing Final Data Coordinate Dot */}
              <circle
                cx={finalPoint.x}
                cy={finalPoint.y}
                r="2"
                fill={accentColor}
                className="sparkline-dot-pulse"
                style={{
                  filter: `drop-shadow(0 0 3px ${accentColor})`
                }}
              />
            </svg>
          )}
        </div>
      </div>

      {/* Row 3: Trend comparison */}
      <div className="biopod-row-3">
        <span className={`biopod-trend-tag ${trendColorClass}`}>
          {trendDirection === 'up' ? '↑' : trendDirection === 'down' ? '↓' : '•'}{' '}
          {trendText}
        </span>
        <span className="biopod-trend-sub">vs last week</span>
      </div>
    </motion.div>
  );
}
