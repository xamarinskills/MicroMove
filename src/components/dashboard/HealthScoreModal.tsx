import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface HealthScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  healthScoreData?: any;
}

export function HealthScoreModal({ isOpen, onClose, healthScoreData }: HealthScoreModalProps) {
  if (!isOpen) return null;

  const score = healthScoreData?.score ?? 82;
  const consistencyPct = healthScoreData?.consistency_pct ?? 85;
  const painAvg = healthScoreData?.pain_avg ?? 2.0;
  const painReliefPct = Math.min(100, Math.max(0, Math.round(((10 - painAvg) / 10) * 100)));
  const streakDays = healthScoreData?.streak_days ?? 6;
  const streakPct = Math.min(100, Math.round((streakDays / 7) * 100));

  const metrics = [
    { label: '🧘 Break Consistency', score: consistencyPct, weight: '45%', color: 'var(--dv2-accent)', desc: 'Based on active days and completed daily targets over the last 7 days.' },
    { label: '🩺 Pain Relief Index', score: painReliefPct, weight: '35%', color: 'var(--dv2-accent-teal)', desc: `Derived from 7-day average logged pain score (${painAvg}/10).` },
    { label: '🔥 Streak Progress', score: streakPct, weight: '20%', color: 'var(--dv2-accent-amber)', desc: `Current streak of ${streakDays} active days towards weekly target.` },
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
              maxWidth: 500,
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'rgba(15, 17, 24, 0.94)',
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
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Health Score Breakdown</h2>
                <div style={{ fontSize: '0.75rem', color: 'var(--dv2-muted)', marginTop: 2 }}>Overall Ergonomic Telemetry</div>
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

            {/* Gauge Hero */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 16, border: '1px solid rgba(255,255,255,0.05)', marginBottom: 20 }}>
              <div style={{ position: 'relative', width: 80, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="none"
                    stroke="var(--dv2-accent-teal)"
                    strokeWidth="6"
                    strokeDasharray={2 * Math.PI * 34}
                    strokeDashoffset={2 * Math.PI * 34 * (1 - score / 100)}
                    strokeLinecap="round"
                    style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%', transition: 'stroke-dashoffset 0.6s ease' }}
                  />
                </svg>
                <div style={{ position: 'absolute', fontSize: '1.3rem', fontWeight: 800, color: 'var(--dv2-text)' }}>
                  {score}
                </div>
              </div>

              <div>
                <div style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 100, background: 'rgba(53,241,200,0.15)', color: 'var(--dv2-accent-teal)', fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                  {score >= 80 ? 'Optimal Health' : score >= 60 ? 'Good Standing' : 'Needs Work'}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--dv2-muted)', lineHeight: 1.4 }}>
                  Your Health Score is a composite ergonomic telemetry calculated daily from break consistency, pain trends, and active streaks.
                </div>
              </div>
            </div>

            {/* Metrics Breakdown List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
              {metrics.map((m, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600 }}>
                    <span>{m.label} <span style={{ color: 'var(--dv2-muted)', fontSize: '0.7rem' }}>({m.weight})</span></span>
                    <span style={{ color: m.color, fontWeight: 700 }}>{m.score}%</span>
                  </div>
                  <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 10, overflow: 'hidden' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${m.score}%` }}
                      transition={{ duration: 0.6, delay: i * 0.08 }}
                      style={{ height: '100%', borderRadius: 10, background: m.color }}
                    />
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--dv2-muted)' }}>{m.desc}</div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div style={{ fontSize: '0.7rem', color: 'var(--dv2-muted)', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, padding: 12, lineHeight: 1.5 }}>
              💡 Complete today's remaining movement breaks to increase your Consistency score and boost your overall Health Score.
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
