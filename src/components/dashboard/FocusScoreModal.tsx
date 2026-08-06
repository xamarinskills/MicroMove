import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFocusScore } from '../../hooks/useDashboard';

interface FocusScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FocusScoreModal({ isOpen, onClose }: FocusScoreModalProps) {
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'six_months'>('today');
  const { data: breakdown, isLoading } = useFocusScore(period);

  if (!isOpen) return null;

  const score = breakdown?.focus_score ?? 88;
  const color = breakdown?.color ?? '#C8F135';
  const categoryLabel = breakdown?.category_label ?? 'Excellent Focus';
  const metrics = breakdown?.metrics ?? {
    break_completion_pct: 90,
    on_time_breaks_pct: 80,
    exercise_completion_pct: 100,
    hydration_pct: 60,
    eye_care_pct: 100,
    streak_pct: 100,
  };
  const weights = breakdown?.weights ?? {
    break_completion: 40,
    on_time_breaks: 20,
    exercise_completion: 15,
    hydration: 10,
    eye_care: 10,
    streak: 5,
  };

  const metricRows = [
    { label: '🧘 Break Completion', pct: metrics.break_completion_pct, weight: weights.break_completion, color: 'var(--dv2-accent)' },
    { label: '⏰ On-Time Completion', pct: metrics.on_time_breaks_pct, weight: weights.on_time_breaks, color: 'var(--dv2-accent-amber)' },
    { label: '🏋️ Exercise Routine', pct: metrics.exercise_completion_pct, weight: weights.exercise_completion, color: 'var(--dv2-accent-purple)' },
    { label: '💧 Hydration Progress', pct: metrics.hydration_pct, weight: weights.hydration, color: 'var(--dv2-accent-teal)' },
    { label: '👁️ Eye Care Routine', pct: metrics.eye_care_pct, weight: weights.eye_care, color: '#35F1C8' },
    { label: '🔥 Daily Streak', pct: metrics.streak_pct, weight: weights.streak, color: 'var(--dv2-accent-pink)' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
          />

          {/* Modal Card */}
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 520,
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'rgba(15, 17, 24, 0.92)',
              backdropFilter: 'blur(24px) saturate(180%)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 24,
              padding: 24,
              boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
              color: 'var(--dv2-text)',
              fontFamily: 'var(--dv2-font-body)',
              zIndex: 1001,
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Focus Score Breakdown</h2>
                <div style={{ fontSize: '0.75rem', color: 'var(--dv2-muted)', marginTop: 2 }}>Wellness Habit Consistency</div>
              </div>
              <button
                onClick={onClose}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10,
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--dv2-muted)',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  outline: 'none',
                }}
              >
                ✕
              </button>
            </div>

            {/* Period Selector Tabs */}
            <div style={{ display: 'flex', gap: 6, background: 'rgba(255,255,255,0.04)', padding: 4, borderRadius: 12, marginBottom: 20 }}>
              {(['today', 'week', 'month', 'six_months'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    borderRadius: 8,
                    border: 'none',
                    background: period === p ? 'rgba(255,255,255,0.12)' : 'transparent',
                    color: period === p ? 'var(--dv2-text)' : 'var(--dv2-muted)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {p === 'today' ? 'Today' : p === 'week' ? 'Week' : p === 'month' ? 'Month' : '6 Months'}
                </button>
              ))}
            </div>

            {/* Hero Score Gauge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 16, border: '1px solid rgba(255,255,255,0.05)', marginBottom: 20 }}>
              <div style={{ position: 'relative', width: 84, height: 84, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="84" height="84" viewBox="0 0 84 84">
                  <circle cx="42" cy="42" r="36" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                  <circle
                    cx="42"
                    cy="42"
                    r="36"
                    fill="none"
                    stroke={color}
                    strokeWidth="7"
                    strokeDasharray={2 * Math.PI * 36}
                    strokeDashoffset={2 * Math.PI * 36 * (1 - score / 100)}
                    strokeLinecap="round"
                    style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%', transition: 'stroke-dashoffset 0.6s ease' }}
                  />
                </svg>
                <div style={{ position: 'absolute', fontSize: '1.4rem', fontWeight: 800, color: 'var(--dv2-text)' }}>
                  {isLoading ? '...' : `${score}%`}
                </div>
              </div>

              <div>
                <div style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 100, background: `${color}20`, color, fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                  {categoryLabel}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--dv2-muted)', lineHeight: 1.4 }}>
                  {breakdown?.recommendation || 'Great consistency! Keep completing your scheduled breaks on time.'}
                </div>
              </div>
            </div>

            {/* Metric Bars List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
              {metricRows.map((row, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600 }}>
                    <span>{row.label} <span style={{ color: 'var(--dv2-muted)', fontSize: '0.68rem' }}>({row.weight}% weight)</span></span>
                    <span style={{ color: row.color, fontWeight: 700 }}>{row.pct}%</span>
                  </div>
                  <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 10, overflow: 'hidden' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${row.pct}%` }}
                      transition={{ duration: 0.6, delay: i * 0.05 }}
                      style={{ height: '100%', borderRadius: 10, background: row.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Formula Explanation Footer */}
            <div style={{ fontSize: '0.7rem', color: 'var(--dv2-muted)', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, padding: 12, lineHeight: 1.5 }}>
              💡 <strong>How Focus Score is Calculated:</strong> Focus Score evaluates wellness consistency using 6 weighted metrics: Break Completion (40%), On-Time Reminders (20%), Exercise Routines (15%), Hydration (10%), Eye Care (10%), and Streak (5%).
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
