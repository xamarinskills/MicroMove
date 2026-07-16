import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SessionRow {
  id: string;
  exercise_name: string;
  category_name: string;
  category_slug: string;
  duration_sec: number;
  completed_at: string;
  pain_zone?: string;
}

interface HolographicDonutProps {
  sessionsList: SessionRow[];
}

export default function HolographicDonut({ sessionsList }: HolographicDonutProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // 1. Calculate dynamic / mockup data
  const aggregateData = () => {
    let breathing = 0;
    let neck = 0;
    let back = 0;
    let legs = 0;
    let mobility = 0;

    sessionsList.forEach(s => {
      const name = (s.category_name || '').toLowerCase();
      if (name.includes('neck') || name.includes('shoulder')) neck++;
      else if (name.includes('back') || name.includes('core')) back++;
      else if (name.includes('leg') || name.includes('circulation')) legs++;
      else if (name.includes('breath') || name.includes('reset') || name.includes('body')) breathing++;
      else mobility++; // fallback
    });

    const isDemo = breathing === 0 && neck === 0 && back === 0 && legs === 0 && mobility === 0;

    if (isDemo) {
      return [
        { name: 'Breathing', count: 6, pct: 35, color: '#c8ff00' },
        { name: 'Neck & Shoulders', count: 1, pct: 6, color: '#00ff88' },
        { name: 'Back & Core', count: 2, pct: 12, color: '#a855f7' },
        { name: 'Legs & Circulation', count: 1, pct: 6, color: '#ff6b35' },
        { name: 'Mobility & Joints', count: 7, pct: 41, color: '#3b82f6' }
      ];
    }

    const total = breathing + neck + back + legs + mobility;
    return [
      { name: 'Breathing', count: breathing, pct: Math.round((breathing / total) * 100), color: '#c8ff00' },
      { name: 'Neck & Shoulders', count: neck, pct: Math.round((neck / total) * 100), color: '#00ff88' },
      { name: 'Back & Core', count: back, pct: Math.round((back / total) * 100), color: '#a855f7' },
      { name: 'Legs & Circulation', count: legs, pct: Math.round((legs / total) * 100), color: '#ff6b35' },
      { name: 'Mobility & Joints', count: mobility, pct: Math.round((mobility / total) * 100), color: '#3b82f6' }
    ];
  };

  const rawSegments = aggregateData();
  const totalBreaks = sessionsList.length === 0 ? 17 : sessionsList.length;

  // 2. Count-up center value
  const [countVal, setCountVal] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const duration = 1500;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3); // Ease-out
      setCountVal(Math.floor(easeProgress * totalBreaks));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, [totalBreaks]);

  // Donut geometry math:
  // Radius r = 81 (outer bound diameter is 180px with 18px strokeWidth: 81 + 18/2 = 90px radius)
  const radius = 81;
  const circ = 2 * Math.PI * radius; // 508.938

  let accumOffset = 0;
  const segments = rawSegments.map(seg => {
    const startOffset = accumOffset;
    const length = (seg.pct / 100) * circ;
    accumOffset += length;
    
    // Subtract 2px for gap separator
    const visibleLength = Math.max(0, length - 2);
    return {
      ...seg,
      startOffset,
      visibleLength
    };
  });

  return (
    <div className="holographic-donut-panel premium-card">
      <div className="donut-header">
        <h3 className="donut-title">Break Category Breakdown</h3>
        <p className="donut-subtitle">Distribution of breaks by body movement zone</p>
      </div>

      <div className="donut-flex-layout">
        {/* Left: Donut SVG ring */}
        <div className="donut-visual-container">
          <svg className="holographic-svg" viewBox="0 0 200 200" width="180" height="180">
            <defs>
              <filter id="holo-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g style={{ transform: 'rotate(-90deg)', transformOrigin: '100px 100px' }}>
              {segments.map((seg, idx) => {
                const isHovered = hoveredIndex === idx;
                return (
                  <motion.circle
                    key={seg.name}
                    cx="100"
                    cy="100"
                    r={isHovered ? 86 : radius}
                    stroke={seg.color}
                    strokeWidth={isHovered ? 22 : 18}
                    fill="none"
                    // geometry: visibleLength dash, then gap to fill the rest
                    strokeDasharray={`${seg.visibleLength} ${circ - seg.visibleLength}`}
                    // offset: push the visible dash forward to its correct starting position
                    strokeDashoffset={circ - seg.startOffset}
                    strokeLinecap="butt"
                    // ── animation: opacity + width only — never touch strokeDashoffset ──
                    initial={{ opacity: 0, strokeWidth: 0 }}
                    animate={{
                      opacity: 1,
                      strokeWidth: isHovered ? 22 : 18,
                      r: isHovered ? 86 : radius,
                    }}
                    transition={{
                      opacity: { duration: 0.55, delay: idx * 0.14, ease: 'easeOut' },
                      strokeWidth: { type: 'spring', stiffness: 320, damping: 22 },
                      r: { type: 'spring', stiffness: 320, damping: 22 },
                    }}
                    filter={isHovered ? 'url(#holo-glow)' : 'none'}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    style={{ cursor: 'pointer' }}
                  />
                );
              })}
            </g>
          </svg>

          {/* Center Text */}
          <div className="donut-center-info" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span className="donut-center-count">{countVal}</span>
            <span className="donut-center-label" style={{ fontSize: '10px', textTransform: 'uppercase', opacity: 0.6, letterSpacing: '0.05em' }}>TOTAL</span>
          </div>
        </div>

        {/* Right: Vertical Legend */}
        <div className="donut-legend-container">
          {segments.map((seg, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <div
                key={seg.name}
                className={`legend-row ${isHovered ? 'is-row-hovered' : ''}`}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <div className="legend-row-left">
                  <span className="legend-row-dot" style={{ backgroundColor: seg.color }}></span>
                  <span className="legend-row-name">{seg.name}</span>
                </div>
                <span className="legend-row-pct font-bold" style={{ color: seg.color }}>
                  {seg.pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
