import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceDot
} from 'recharts';

interface DataPoint {
  name: string;
  health: number;
  pain: number;
}

interface NarrativeTrendChartProps {
  healthDataPoints: { date?: string; week_label?: string; value: number }[];
  painDataPoints: { date?: string; week_label?: string; value: number }[];
  selectedRange?: '7d' | '30d' | '90d' | '1y';
  onRangeChange?: (range: '7d' | '30d' | '90d' | '1y') => void;
}

export default function NarrativeTrendChart({
  healthDataPoints,
  painDataPoints,
  selectedRange,
  onRangeChange
}: NarrativeTrendChartProps) {
  const [internalTimeRange, setInternalTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('90d');

  const timeRange = selectedRange || internalTimeRange;

  const handleRangeClick = (range: '7d' | '30d' | '90d' | '1y') => {
    if (onRangeChange) {
      onRangeChange(range);
    } else {
      setInternalTimeRange(range);
    }
  };

  // Viewport detection for draw animation
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true });

  // Merge datasets
  const mergeData = () => {
    const map: Record<string, { date: string; health?: number; pain?: number }> = {};

    healthDataPoints.forEach(p => {
      const d = p.date || p.week_label || '';
      if (!map[d]) map[d] = { date: d };
      map[d].health = p.value;
    });

    painDataPoints.forEach(p => {
      const d = p.date || p.week_label || '';
      if (!map[d]) map[d] = { date: d };
      map[d].pain = p.value;
    });

    return Object.values(map).map((item, idx) => {
      const label = item.date
        ? item.date.includes('-')
          ? new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
          : item.date
        : `Pt ${idx + 1}`;
      return {
        name: label,
        health: item.health ?? (item.pain != null ? Math.max(10, Math.min(100, Math.round(100 - item.pain * 8))) : 84),
        pain: item.pain ?? 3.2
      };
    });
  };

  const chartData = mergeData();

  // Find crossover intersection point (visually: health Y aligns with pain Y * 10)
  const findCrossover = (): { x: string; y: number } | null => {
    if (chartData.length < 2) return null;

    for (let i = 0; i < chartData.length - 1; i++) {
      const p1 = chartData[i];
      const p2 = chartData[i + 1];

      const h1 = p1.health;
      const p1Scaled = p1.pain * 10;
      const h2 = p2.health;
      const p2Scaled = p2.pain * 10;

      // Detect health crossing above pain
      if (h1 <= p1Scaled && h2 > p2Scaled) {
        return { x: p2.name, y: h2 };
      }
    }

    // Fallback: first point where health exceeds pain*10
    const match = chartData.find(d => d.health >= d.pain * 10);
    if (match) {
      return { x: match.name, y: match.health };
    }
    return null;
  };

  const crossoverPoint = findCrossover();

  // Custom Celebratory Crossover Pulse Ring Dot
  const CelebratoryDot = (props: any) => {
    const { cx, cy } = props;
    return (
      <g>
        {/* Pulse ring 1 */}
        <motion.circle
          cx={cx}
          cy={cy}
          r={4}
          initial={{ r: 4, opacity: 0.8 }}
          animate={{ r: 18, opacity: 0 }}
          transition={{ repeat: Infinity, duration: 2.0, ease: 'easeOut' }}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        {/* Pulse ring 2 */}
        <motion.circle
          cx={cx}
          cy={cy}
          r={4}
          initial={{ r: 4, opacity: 0.8 }}
          animate={{ r: 28, opacity: 0 }}
          transition={{ repeat: Infinity, duration: 2.0, ease: 'easeOut', delay: 0.6 }}
          fill="none"
          stroke="#00ff88"
          strokeWidth="1"
        />
        {/* Center dot */}
        <circle cx={cx} cy={cy} r={5} fill="var(--accent)" stroke="var(--card-bg, #050508)" strokeWidth="2" />
      </g>
    );
  };

  // Custom static data point dot
  const CustomDot = (props: any) => {
    const { cx, cy, stroke } = props;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={3}
        fill={stroke}
        stroke="var(--card-bg, #050508)"
        strokeWidth="2"
      />
    );
  };

  // Custom Tooltip component
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const healthVal = payload.find((p: any) => p.dataKey === 'health')?.value;
      const painVal = payload.find((p: any) => p.dataKey === 'pain')?.value;

      return (
        <div className="chart-custom-tooltip">
          <div className="tooltip-item health-row">
            <span className="tooltip-dot lime-bg"></span>
            <span className="tooltip-lbl">Health:</span>
            <span className="tooltip-val">{healthVal}/100</span>
          </div>
          <div className="tooltip-item pain-row">
            <span className="tooltip-dot purple-bg"></span>
            <span className="tooltip-lbl">Pain:</span>
            <span className="tooltip-val">{painVal}/10</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="narrative-chart-panel premium-card" ref={containerRef}>
      {/* Header */}
      <div className="chart-header-row">
        <div className="chart-title-box">
          <span className="chart-icon">📈</span>
          <h3 className="chart-title">Health & Pain Trend</h3>
        </div>

        {/* Time range selector */}
        <div className="chart-toggle-group">
          {(['7d', '30d', '90d', '1y'] as const).map(range => {
            const label = range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : range === '90d' ? '90 Days' : '1 Year';
            const isActive = timeRange === range;
            return (
              <button
                key={range}
                className={`toggle-btn ${isActive ? 'is-active' : 'is-inactive'}`}
                onClick={() => handleRangeClick(range)}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="chart-canvas-wrap">
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={chartData} margin={{ top: 20, right: 10, left: -25, bottom: 0 }}>
            <defs>
              {/* Health gradient */}
              <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.12" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
              {/* Pain gradient */}
              <linearGradient id="painGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />

            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              stroke="var(--text-muted, rgba(255, 255, 255, 0.3))"
              style={{ fontSize: '11px' }}
              dy={10}
            />

            {/* Left YAxis: Health Score */}
            <YAxis
              yAxisId="left"
              domain={[0, 100]}
              tickLine={false}
              axisLine={false}
              stroke="var(--text-muted, rgba(255, 255, 255, 0.3))"
              style={{ fontSize: '11px' }}
            />

            {/* Right YAxis: Pain Score */}
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 10]}
              tickLine={false}
              axisLine={false}
              stroke="var(--text-muted, rgba(255, 255, 255, 0.3))"
              style={{ fontSize: '11px' }}
            />

            {/* Hover Tooltip with Crosshair */}
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ stroke: 'rgba(255,255,255,0.06)', strokeWidth: 1, strokeDasharray: '4 4' }}
            />

            {/* Health Score Area */}
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="health"
              stroke="var(--accent)"
              strokeWidth={3}
              fill="url(#healthGrad)"
              dot={<CustomDot />}
              activeDot={{ r: 5, stroke: 'var(--card-bg, #050508)', strokeWidth: 2, fill: 'var(--accent)' }}
              isAnimationActive={isInView}
              animationDuration={2000}
              animationEasing="ease-out"
            />

            {/* Pain Score Area */}
            <Area
              yAxisId="right"
              type="monotone"
              dataKey="pain"
              stroke="#a855f7"
              strokeWidth={3}
              fill="url(#painGrad)"
              dot={<CustomDot />}
              activeDot={{ r: 5, stroke: '#050508', strokeWidth: 2, fill: '#a855f7' }}
              isAnimationActive={isInView}
              animationDuration={2000}
              animationEasing="ease-out"
            />

            {/* Crossover Celebratory Pulse Ring ReferenceDot */}
            {crossoverPoint && (
              <ReferenceDot
                yAxisId="left" // align with Health Y coordinates
                x={crossoverPoint.x}
                y={crossoverPoint.y}
                shape={<CelebratoryDot />}
                {...({ isFront: true } as any)}
              />

            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
