import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ChartDay {
  day: string;
  v: number;
  max: number;
  today?: boolean;
  wknd?: boolean;
}

interface CinematicBarChartProps {
  data: ChartDay[];
  targetValue?: number; // default is 5
}

export default function CinematicBarChart({ data, targetValue = 5 }: CinematicBarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Math scale variables
  const maxVal = Math.max(...data.map(d => d.v), targetValue, 1);
  
  // Find the active day (Today, or highest bar if today doesn't exist)
  const todayIdx = data.findIndex(d => d.today);
  const highestIdx = data.reduce((maxIdx, current, idx, arr) => current.v > arr[maxIdx].v ? idx : maxIdx, 0);
  const activeIndex = todayIdx !== -1 ? todayIdx : highestIdx;

  // The active bar is 20% taller than normal.
  // To avoid overflow, we normalize normal bars to 1 / 1.2 (83.3%) of their true ratio,
  // leaving the active bar to stretch to 1.2 * normal height (up to 100%).
  const targetHeightPct = (targetValue / maxVal) * (100 / 1.2);

  return (
    <div className="cinematic-chart-panel premium-card">
      {/* Header */}
      <div className="chart-header-row">
        <div>
          <h3 className="chart-title">Daily Breaks Completed</h3>
          <p className="chart-subtitle">Track your recovery breaks and consistency targets</p>
        </div>

        {/* Legend */}
        <div className="chart-legend-box">
          <div className="legend-item">
            <span className="legend-dot lime-dot"></span>
            <span className="legend-text">Completed</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot muted-dot"></span>
            <span className="legend-text">Below target</span>
          </div>
          <div className="legend-item">
            <span className="legend-star-icon">★</span>
            <span className="legend-text">Today</span>
          </div>
        </div>
      </div>

      {/* Main Chart viewport */}
      <div className="chart-viewport-wrap">
        {/* Horizontal dashed target line */}
        <div 
          className="chart-target-line"
          style={{ bottom: `${targetHeightPct}%` }}
        >
          <span className="target-line-lbl">Target ({targetValue})</span>
        </div>

        {/* Chart columns grid */}
        <div className="chart-columns-grid">
          {data.map((day, idx) => {
            const isActive = idx === activeIndex;
            const isToday = day.today === true;
            const isBelowTarget = day.v < targetValue;
            
            // Calculate height percentage
            const basePct = (day.v / maxVal) * 100;
            const finalHeightPct = isActive ? basePct : basePct / 1.2;

            return (
              <div 
                key={idx}
                className={`chart-col-container ${day.wknd ? 'is-weekend' : ''}`}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {/* Interactive Bar Column */}
                <div className="bar-positioner">
                  {/* Floating Star above active bar */}
                  {isActive && (
                    <motion.span 
                      className="active-bar-star"
                      initial={{ scale: 0, y: 10 }}
                      animate={{ scale: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 300, delay: idx * 0.08 + 0.3 }}
                    >
                      ★
                    </motion.span>
                  )}

                  {/* Tooltip Popup */}
                  <AnimatePresence>
                    {hoveredIndex === idx && (
                      <motion.div 
                        className="bar-tooltip-popup"
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: -4, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                      >
                        <div className="tooltip-inner">
                          <span className="tooltip-value">{day.v} Breaks</span>
                          <span className="tooltip-status">
                            {day.v >= targetValue ? 'Target Met 🎉' : `${targetValue - day.v} below target`}
                          </span>
                        </div>
                        <div className="tooltip-arrow"></div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* The bar element */}
                  <motion.div
                    className={`chart-bar-fill ${isActive ? 'is-active' : 'is-muted'}`}
                    style={{
                      background: isActive 
                        ? 'linear-gradient(180deg, var(--accent) 0%, rgba(var(--accent-rgb, 200, 255, 0), 0.2) 100%)'
                        : 'linear-gradient(180deg, rgba(var(--accent-rgb, 200, 255, 0), 0.8) 0%, rgba(var(--accent-rgb, 200, 255, 0), 0.1) 100%)',
                      boxShadow: isActive ? '0 0 25px rgba(var(--accent-rgb, 200, 255, 0), 0.25)' : 'none',
                      opacity: isBelowTarget && !isActive ? 0.45 : 1.0
                    }}
                    initial={{ height: 0 }}
                    animate={{ height: `${finalHeightPct}%` }}
                    whileHover={{ scale: 1.06 }}
                    transition={{
                      height: { duration: 1.0, ease: 'easeOut', delay: idx * 0.08 },
                      scale: { duration: 0.2, ease: 'easeInOut' }
                    }}
                  />
                </div>

                {/* Day label */}
                <span className={`chart-col-label ${isToday ? 'is-today-lbl' : ''}`}>
                  {day.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
