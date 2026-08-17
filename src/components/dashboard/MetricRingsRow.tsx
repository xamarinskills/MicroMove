// src/components/dashboard/MetricRingsRow.tsx
// 4 KPI metric rings — Breaks, Streak, Pain Score, Time Moved.
// Uses CountRing for each. Data comes from DashboardStats.

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GlassCard } from '../ui/GlassCard';
import { CountRing } from '../ui/CountRing';
import { staggerContainer, staggerItem } from '../../lib/motionTokens';
import type { DashboardStats } from '../../types/dashboard.types';

interface MetricRingsRowProps {
  stats: DashboardStats | undefined;
  isLoading: boolean;
}

export const MetricRingsRow = React.memo(function MetricRingsRow({ stats, isLoading }: MetricRingsRowProps) {
  const reduceMotion = useReducedMotion();

  if (isLoading || !stats) {
    return (
      <GlassCard style={{ padding: 20 }}>
        <div style={{
          display: 'flex', gap: 20, justifyContent: 'space-around',
          alignItems: 'center',
        }}>
          {[0,1,2,3].map(i => (
            <div key={i} style={{
              width: 100, height: 100,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.05)',
              animation: 'shimmer 1.5s ease-in-out infinite',
            }} />
          ))}
        </div>
      </GlassCard>
    );
  }

  const metrics = [
    {
      id: 'breaks',
      value: stats.breaks_today,
      max: stats.breaks_target,
      displayValue: stats.breaks_today,
      label: 'Breaks',
      unit: `/${stats.breaks_target} target`,
      color: 'var(--dv2-accent)',
      delta: stats.breaks_delta > 0 ? `+${stats.breaks_delta} vs yesterday` : undefined,
      deltaPositive: stats.breaks_delta >= 0,
    },
    {
      id: 'streak',
      value: Math.min(stats.streak_days, 30) / 30 * 100,
      max: 100,
      displayValue: stats.streak_days,
      label: 'Day Streak',
      unit: 'days',
      color: 'var(--dv2-accent-amber)',
      delta: stats.streak_is_best ? '🏆 Best streak!' : undefined,
      deltaPositive: true,
    },
    {
      id: 'pain',
      value: stats.pain_score === 0 ? 0 : (10 - stats.pain_score) / 10 * 100,
      max: 100,
      displayValue: stats.pain_score.toFixed(1),
      label: 'Pain Score',
      unit: '/10',
      color: stats.pain_score <= 3 ? 'var(--dv2-accent)' :
             stats.pain_score <= 6 ? 'var(--dv2-accent-amber)' :
             'var(--dv2-accent-pink)',
      delta: stats.pain_from > stats.pain_score ? `↓ from ${stats.pain_from}` : undefined,
      deltaPositive: true,
    },
    {
      id: 'time',
      value: stats.time_moved_minutes,
      max: stats.time_goal_minutes,
      displayValue: `${stats.time_moved_minutes}`,
      label: 'Moved',
      unit: `/${stats.time_goal_minutes}min`,
      color: 'var(--dv2-accent-teal)',
      delta: undefined,
      deltaPositive: true,
    },
  ];

  return (
    <GlassCard id="dv2-metric-rings" style={{ padding: '20px 16px' }}>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        {metrics.map((m) => (
          <motion.div key={m.id} variants={staggerItem}>
            <CountRing
              value={m.value}
              max={m.max}
              displayValue={m.displayValue}
              label={m.label}
              unit={m.unit}
              color={m.color}
              size={96}
              strokeWidth={7}
              delta={m.delta}
              deltaPositive={m.deltaPositive}
            />
          </motion.div>
        ))}
      </motion.div>
    </GlassCard>
  );
});

export default MetricRingsRow;
