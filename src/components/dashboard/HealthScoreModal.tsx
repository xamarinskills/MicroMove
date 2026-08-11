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
    { label: '🧘 Break Consistency', score: consistencyPct, weight: '45%', color: 'var(--accent, var(--dv2-accent, #c8ff00))', desc: 'Based on active days and completed daily targets over the last 7 days.' },
    { label: '🩺 Pain Relief Index', score: painReliefPct, weight: '35%', color: 'var(--accent2, var(--dv2-accent-teal, #35f1c8))', desc: `Derived from 7-day average logged pain score (${painAvg}/10).` },
    { label: '🔥 Streak Progress', score: streakPct, weight: '20%', color: 'var(--accent3, var(--dv2-accent-amber, #f1a935))', desc: `Current streak of ${streakDays} active days towards weekly target.` },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="hsm-backdrop" onClick={onClose}>
          {/* Modal Card */}
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="hsm-card"
          >
            {/* Header */}
            <div className="hsm-header">
              <div>
                <h2 className="hsm-title">Health Score Breakdown</h2>
                <div className="hsm-subtitle">Overall Ergonomic Telemetry</div>
              </div>
              <button
                onClick={onClose}
                className="hsm-close-btn"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Gauge Hero */}
            <div className="hsm-hero">
              <div className="hsm-gauge-wrap">
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="34" className="hsm-gauge-bg" />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    className="hsm-gauge-fill"
                    strokeDasharray={2 * Math.PI * 34}
                    strokeDashoffset={2 * Math.PI * 34 * (1 - score / 100)}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="hsm-score-num">
                  {score}
                </div>
              </div>

              <div>
                <div className="hsm-status-pill">
                  {score >= 80 ? 'Optimal Health' : score >= 60 ? 'Good Standing' : 'Needs Work'}
                </div>
                <div className="hsm-hero-desc">
                  Your Health Score is a composite ergonomic telemetry calculated daily from break consistency, pain trends, and active streaks.
                </div>
              </div>
            </div>

            {/* Metrics Breakdown List */}
            <div className="hsm-metrics-list">
              {metrics.map((m, i) => (
                <div key={i} className="hsm-metric-item">
                  <div className="hsm-metric-header">
                    <span>{m.label} <span className="hsm-metric-weight">({m.weight})</span></span>
                    <span style={{ color: m.color, fontWeight: 700 }}>{m.score}%</span>
                  </div>
                  <div className="hsm-metric-track">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${m.score}%` }}
                      transition={{ duration: 0.6, delay: i * 0.08 }}
                      className="hsm-metric-fill"
                      style={{ background: m.color }}
                    />
                  </div>
                  <div className="hsm-metric-desc">{m.desc}</div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="hsm-footer-tip">
              💡 Complete today's remaining movement breaks to increase your Consistency score and boost your overall Health Score.
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
