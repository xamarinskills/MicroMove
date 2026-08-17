// src/components/dashboard/ProgressChart.tsx
// Weekly / Monthly / 6-Month progress chart using Recharts AreaChart.
// Uses placeholder data for Monthly/6M until backend is ready.
// TODO: Replace PLACEHOLDER_MONTHLY and PLACEHOLDER_6M with real API data
// when backend adds those fields to /api/dashboard response.

import React, { useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { GlassCard } from '../ui/GlassCard';
import type { WeeklyProgress } from '../../types/dashboard.types';

// ── Placeholder data (structured identically to real API format) ──────────
// TODO: Replace with real data from /api/dashboard when backend supports it
const PLACEHOLDER_MONTHLY = [
  { label: 'Wk 1', breaks: 32, target: 45 },
  { label: 'Wk 2', breaks: 41, target: 45 },
  { label: 'Wk 3', breaks: 38, target: 45 },
  { label: 'Wk 4', breaks: 45, target: 45 },
];
const PLACEHOLDER_6M = [
  { label: 'Jan', breaks: 80,  target: 135 },
  { label: 'Feb', breaks: 98,  target: 135 },
  { label: 'Mar', breaks: 112, target: 135 },
  { label: 'Apr', breaks: 125, target: 135 },
  { label: 'May', breaks: 130, target: 135 },
  { label: 'Jun', breaks: 118, target: 135 },
];

interface ChartPoint {
  label: string;
  breaks: number;
  target: number;
}

type Period = 'W' | 'M' | '6M';

interface ProgressChartProps {
  weeklyData: WeeklyProgress[];
  monthlyData?: unknown[];
  threeMonthData?: unknown[];
}

export const ProgressChart = React.memo(function ProgressChart({
  weeklyData,
}: ProgressChartProps) {
  const [period, setPeriod] = useState<Period>('W');

  // Map weekly data to chart format
  const weeklyPoints: ChartPoint[] = weeklyData.map(d => ({
    label: d.day,
    breaks: d.breaks,
    target: d.target,
  }));

  const chartData: ChartPoint[] =
    period === 'M'  ? PLACEHOLDER_MONTHLY :
    period === '6M' ? PLACEHOLDER_6M :
    weeklyPoints;

  const chartColor =
    period === '6M' ? 'var(--dv2-accent-teal)' :
    period === 'M'  ? 'var(--dv2-accent-amber)' :
    'var(--dv2-accent)';

  const chartColorHex =
    period === '6M' ? '#35F1C8' :
    period === 'M'  ? '#F1A935' :
    '#C8F135';

  const periodLabel =
    period === '6M' ? '6-Month Progress' :
    period === 'M'  ? 'Monthly Progress'  :
    'Weekly Progress';

  const isPlaceholder = period !== 'W';

  return (
    <GlassCard id="dv2-progress-chart" style={{ padding: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <div style={{
            fontFamily: 'var(--dv2-font-display)',
            fontWeight: 700, fontSize: '1rem',
            color: 'var(--dv2-text)', letterSpacing: '-0.02em',
          }}>
            {periodLabel}
          </div>
          <div style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.72rem', color: 'var(--dv2-muted)', marginTop: 2,
          }}>
            {isPlaceholder ? 'Sample data · real data coming soon' : `Target: ${weeklyData[0]?.target ?? 9} breaks/day`}
          </div>
        </div>

        {/* Period tabs */}
        <div style={{ display: 'flex', gap: 4 }}>
          {(['W', 'M', '6M'] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              style={{
                padding: '4px 10px',
                borderRadius: 'var(--dv2-radius-pill)',
                border: period === p
                  ? `1px solid ${chartColor}`
                  : '1px solid var(--dv2-glass-border)',
                background: period === p ? `${chartColorHex}18` : 'transparent',
                color: period === p ? chartColor : 'var(--dv2-muted)',
                fontFamily: 'var(--dv2-font-body)',
                fontWeight: 600, fontSize: '0.72rem',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      {chartData.length > 0 ? (
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id={`chartGrad-${period}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={chartColorHex} stopOpacity={0.3} />
                <stop offset="95%" stopColor={chartColorHex} stopOpacity={0}   />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.04)"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: '#5A6478', fontSize: 10, fontFamily: 'Inter, sans-serif' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#5A6478', fontSize: 10, fontFamily: 'Inter, sans-serif' }}
              axisLine={false}
              tickLine={false}
              domain={[0, 'auto']}
            />
            <Tooltip
              contentStyle={{
                background: '#161924',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 10,
                fontSize: 11,
                fontFamily: 'Inter, sans-serif',
              }}
              itemStyle={{ color: '#F0F2F8' }}
              labelStyle={{ color: '#5A6478', marginBottom: 4 }}
            />
            <Area
              type="monotone"
              dataKey="breaks"
              stroke={chartColorHex}
              strokeWidth={2.5}
              fill={`url(#chartGrad-${period})`}
              dot={{ fill: chartColorHex, r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: chartColorHex, strokeWidth: 2, stroke: '#13161F' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div style={{
          height: 180, display: 'flex', alignItems: 'center',
          justifyContent: 'center', flexDirection: 'column', gap: 8,
          color: '#5A6478', fontSize: '0.82rem',
          fontFamily: 'Inter, sans-serif',
        }}>
          <span style={{ fontSize: '1.5rem', opacity: 0.4 }}>📊</span>
          No data yet. Complete your first session to start tracking!
        </div>
      )}

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: chartColor }} />
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '0.7rem', color: '#5A6478' }}>
            Breaks Completed
          </span>
        </div>
        {isPlaceholder && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.65rem', color: '#5A6478', fontStyle: 'italic' }}>
              * Sample data shown
            </span>
          </div>
        )}
      </div>
    </GlassCard>
  );
});

export default ProgressChart;
