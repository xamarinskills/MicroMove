import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface DailyCount {
  date: string;
  count: number;
  level: number; // 0 | 1 | 2 | 3 | 4
}

interface BioHeatmapProps {
  dailyCounts: DailyCount[];
}

export default function BioHeatmap({ dailyCounts }: BioHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<{
    dateStr: string;
    level: number;
    count: number;
    x: number;
    y: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const leftContentRef = useRef<HTMLDivElement>(null);

  // 1. Map real counts
  const levelMap: Record<string, { level: number; count: number }> = {};
  dailyCounts.forEach(item => {
    if (item.date) {
      levelMap[item.date] = { level: item.level, count: item.count };
    }
  });

  const isGridEmpty =
    Object.keys(levelMap).length === 0 ||
    Object.values(levelMap).every(val => val.level === 0);

  // Pseudo-random generator for mockup demo if no real entries exist
  const getDemoData = (idx: number, dateKey: string) => {
    const hash = (idx * 23 + idx * idx * 7) % 100;
    let level = 0;
    let count = 0;

    if (hash >= 40 && hash < 65) {
      level = 1;
      count = 1;
    } else if (hash >= 65 && hash < 82) {
      level = 2;
      count = 2;
    } else if (hash >= 82 && hash < 93) {
      level = 3;
      count = 4;
    } else if (hash >= 93) {
      level = 4;
      count = 6;
    }

    return { level, count };
  };

  // 2. Generate 168 days Sunday-aligned ending on Saturday of current week
  const generateGridCells = () => {
    const today = new Date();
    const currentDayOfWeek = today.getDay(); // 0 is Sun, 6 is Sat
    const daysToSaturday = 6 - currentDayOfWeek;

    const lastSaturday = new Date(today);
    lastSaturday.setDate(today.getDate() + daysToSaturday);

    const totalDays = 168; // 24 columns * 7 days
    const startDate = new Date(lastSaturday);
    startDate.setDate(lastSaturday.getDate() - totalDays + 1);

    const cells = [];
    for (let i = 0; i < totalDays; i++) {
      const cellDate = new Date(startDate);
      cellDate.setDate(startDate.getDate() + i);

      const year = cellDate.getFullYear();
      const month = String(cellDate.getMonth() + 1).padStart(2, '0');
      const day = String(cellDate.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;

      let level = 0;
      let count = 0;

      const real = levelMap[dateKey];
      if (real) {
        level = real.level;
        count = real.count;
      }

      cells.push({
        idx: i,
        date: cellDate,
        dateStr: dateKey,
        level,
        count
      });
    }

    return cells;
  };

  const cells = generateGridCells();
  const currentWeekCells = cells.slice(-7);
  const activeCurrentWeekCount = currentWeekCells.filter(c => c.level > 0).length;
  const weeklyPct = Math.round((activeCurrentWeekCount / 7) * 100);

  // 3. Axon connection detection helper
  const checkConnectedDown = (idx: number) => {
    const currentCell = cells[idx];
    const isRowEnd = (idx % 7) === 6; // Saturday row

    if (isRowEnd || !currentCell || currentCell.level === 0) return false;

    const nextCell = cells[idx + 1];
    return nextCell && nextCell.level > 0;
  };

  const getLevelLabel = (lvl: number) => {
    switch (lvl) {
      case 0: return 'None';
      case 1: return 'Low';
      case 2: return 'Medium';
      case 3: return 'High';
      case 4: return 'Very High';
      default: return '';
    }
  };

  return (
    <div className="bio-heatmap-panel premium-card" ref={containerRef}>
      {/* Header */}
      <div className="heatmap-header">
        <div className="heatmap-title-box">
          <span className="heatmap-icon">🧬</span>
          <h3 className="heatmap-title">Activity Heatmap — 24 Weeks</h3>

          {/* Info Tooltip Icon */}
          <div className="info-tooltip-trigger">
            <span className="info-icon">ℹ️</span>
            <div className="info-tooltip-bubble">
              Displays daily completed breaks over the last 168 days. Green connections represent consecutive active days.
            </div>
          </div>
        </div>
      </div>

      <div className="heatmap-flex-layout">
        {/* Left: 7x24 Cell contribution grid */}
        <div className="heatmap-left-content" ref={leftContentRef}>
          <div className="heatmap-grid-labels">
            <span>Sun</span>
            <span>Tue</span>
            <span>Thu</span>
            <span>Sat</span>
          </div>

          <div className="heatmap-cells-grid">
            {cells.map((cell, idx) => {
              const isConnected = checkConnectedDown(idx);
              const row = idx % 7;
              const col = Math.floor(idx / 7);
              // Stagger delay cascade
              const delay = (row + col) * 0.02;

              return (
                <motion.div
                  key={cell.dateStr}
                  className={`bio-cell level-${cell.level} ${isConnected ? 'cell-active-connected-down' : ''}`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay, ease: 'easeOut' }}
                  whileHover={{ scale: 1.3, zIndex: 50 }}
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const parentRect = leftContentRef.current?.getBoundingClientRect();
                    if (parentRect) {
                      setHoveredCell({
                        dateStr: cell.date.toLocaleDateString(undefined, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        }),
                        level: cell.level,
                        count: cell.count,
                        x: rect.left - parentRect.left - 60 + rect.width / 2,
                        y: rect.top - parentRect.top - 60
                      });
                    }
                  }}
                  onMouseLeave={() => setHoveredCell(null)}
                />
              );
            })}
          </div>

          {/* Floating dynamic Cell Tooltip */}
          <AnimatePresence>
            {hoveredCell && (
              <motion.div
                className="cell-tooltip-bubble"
                initial={{ opacity: 0, y: 4, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                style={{
                  left: hoveredCell.x,
                  top: hoveredCell.y,
                  transform: 'translate(-50%, -100%)'
                }}
              >
                <div className="cell-tooltip-inner">
                  <span className="ct-date">{hoveredCell.dateStr}</span>
                  <span className="ct-stat">
                    {hoveredCell.count} {hoveredCell.count === 1 ? 'break' : 'breaks'} ({getLevelLabel(hoveredCell.level)})
                  </span>
                </div>
                <div className="ct-arrow"></div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Circular Weekly progress ring */}
        <div className="heatmap-right-content">
          <div className="target-gauge-wrap">
            <svg viewBox="0 0 100 100" className="circular-gauge-svg">
              <circle
                cx="50"
                cy="50"
                r="40"
                className="target-gauge-track"
                strokeWidth="8"
                fill="none"
              />
              <motion.circle
                cx="50"
                cy="50"
                r="40"
                className="target-gauge-progress"
                stroke="var(--accent)"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray="251.2" // 2 * PI * 40
                initial={{ strokeDashoffset: 251.2 }}
                whileInView={{ strokeDashoffset: 251.2 * (1 - (weeklyPct / 100)) }}
                viewport={{ once: true }}
                transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
                style={{ transform: 'rotate(-90deg)', transformOrigin: '50px 50px' }}
              />
            </svg>

            <div className="target-gauge-center">
              <span className="tg-label">Weekly</span>
              <span className="tg-percentage">{weeklyPct}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
