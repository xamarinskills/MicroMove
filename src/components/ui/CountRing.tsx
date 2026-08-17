// src/components/ui/CountRing.tsx
// Reusable SVG stroke ring for metric display.
// Used for 4 KPI metric rings on the dashboard.
// Animates stroke on mount. Respects prefers-reduced-motion.

import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface CountRingProps {
  /** 0–100 percentage to fill */
  value: number;
  /** Max value (for computing stroke offset) */
  max?: number;
  /** Large number displayed in the center */
  displayValue: string | number;
  /** Label below the number */
  label: string;
  /** Sub-label or unit below the main label */
  unit?: string;
  /** Ring color — any CSS color value */
  color?: string;
  /** Ring diameter in pixels */
  size?: number;
  /** Ring stroke width */
  strokeWidth?: number;
  /** Optional delta chip: "+2 today" */
  delta?: string;
  /** Delta positive (green) or negative (red) */
  deltaPositive?: boolean;
}

export const CountRing = React.memo(function CountRing({
  value,
  max = 100,
  displayValue,
  label,
  unit,
  color = 'var(--dv2-accent)',
  size = 100,
  strokeWidth = 8,
  delta,
  deltaPositive = true,
}: CountRingProps) {
  const reduceMotion = useReducedMotion();
  const circleRef = useRef<SVGCircleElement>(null);
  const [displayed, setDisplayed] = useState<string | number>(0);

  const radius = (size - strokeWidth * 2) / 2;
  const circ = 2 * Math.PI * radius;
  const pct = Math.min(Math.max(value / max, 0), 1);
  const offset = circ * (1 - pct);

  useEffect(() => {
    // Count-up animation
    if (reduceMotion) {
      setDisplayed(displayValue);
      return;
    }

    const numericTarget = typeof displayValue === 'number' ? displayValue : parseFloat(String(displayValue)) || 0;
    if (isNaN(numericTarget)) {
      setDisplayed(displayValue);
      return;
    }

    let current = 0;
    const step = numericTarget / 40;
    const id = setInterval(() => {
      current += step;
      if (current >= numericTarget) {
        clearInterval(id);
        setDisplayed(displayValue);
      } else {
        setDisplayed(Math.round(current));
      }
    }, 16);

    // SVG stroke animation
    if (circleRef.current) {
      circleRef.current.style.strokeDashoffset = String(circ);
      requestAnimationFrame(() => {
        if (circleRef.current) {
          circleRef.current.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(0.34,1.2,0.64,1)';
          circleRef.current.style.strokeDashoffset = String(offset);
        }
      });
    }

    return () => clearInterval(id);
  }, [value, displayValue, reduceMotion]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="dv2-count-ring"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        fontFamily: 'var(--dv2-font-body)',
      }}
    >
      {/* SVG Ring */}
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ transform: 'rotate(-90deg)' }}
          aria-hidden="true"
        >
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
          />
          {/* Progress fill */}
          <circle
            ref={circleRef}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={reduceMotion ? offset : circ}
          />
        </svg>

        {/* Center display */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--dv2-font-display)',
              fontWeight: 800,
              fontSize: size > 90 ? '1.4rem' : '1rem',
              lineHeight: 1,
              color: 'var(--dv2-text)',
              letterSpacing: '-0.03em',
            }}
          >
            {displayed}
          </span>
          {unit && (
            <span
              style={{
                fontFamily: 'var(--dv2-font-body)',
                fontSize: '0.6rem',
                color: 'var(--dv2-muted)',
                fontWeight: 500,
                marginTop: 2,
              }}
            >
              {unit}
            </span>
          )}
        </div>
      </div>

      {/* Label */}
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.72rem',
            fontWeight: 600,
            color: 'var(--dv2-text-sub)',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          {label}
        </div>
        {delta && (
          <div
            style={{
              fontSize: '0.65rem',
              fontWeight: 600,
              color: deltaPositive ? 'var(--dv2-accent)' : 'var(--dv2-accent-pink)',
              marginTop: 2,
            }}
          >
            {delta}
          </div>
        )}
      </div>
    </div>
  );
});

export default CountRing;
