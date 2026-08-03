import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { api } from '../../lib/api';
import './PainImprovements.css';

export interface PainImprovementItem {
  body_part: string;
  emoji: string;
  previous_score: number;
  current_score: number;
  improvement_percentage: number;
  trend: 'down' | 'up' | 'stable';
  recommendation: string;
}

export interface PainImprovementsResponse {
  body_recovery: PainImprovementItem[];
  tip?: string;
}

export default function PainImprovements() {
  const { data, isLoading, isError, refetch } = useQuery<PainImprovementsResponse>({
    queryKey: ['body-recovery-improvements'],
    queryFn: () => api.get<PainImprovementsResponse>('/api/progress/body-recovery'),
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="pain-improvements-card premium-card">
        <div className="pain-header animate-pulse">
          <div className="h-5 w-40 bg-white/10 rounded" />
          <div className="h-3 w-32 bg-white/5 rounded mt-2" />
        </div>
        <div className="space-y-4 my-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 bg-white/5 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="pain-improvements-card premium-card error-state">
        <div className="error-content">
          <span className="error-icon">⚠️</span>
          <p>Failed to load pain improvement metrics.</p>
          <button onClick={() => refetch()} className="retry-btn">
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const items = data?.body_recovery || [];
  const tip = data?.tip || "🎯 Tip: Complete targeted micro-breaks daily to accelerate recovery across all body zones.";

  return (
    <div className="pain-improvements-card premium-card">
      {/* Header */}
      <div className="pain-header">
        <h3 className="pain-title">😌 Pain Improvements</h3>
        <p className="pain-subtitle">Since you started · Jan → Mar</p>
      </div>

      {/* List Rows */}
      <div className="pain-list">
        {items.map((item, idx) => {
          // Calculate progress fill percentage (higher improvement = longer green fill)
          const fillPercentage = Math.min(100, Math.max(10, item.improvement_percentage));

          return (
            <motion.div
              key={item.body_part}
              className="pain-item-row"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, duration: 0.4 }}
            >
              <div className="pain-item-top">
                <div className="pain-item-label">
                  <span className="pain-emoji">{item.emoji}</span>
                  <span className="pain-name">{item.body_part}</span>
                </div>

                <div className="pain-item-scores">
                  <span className="prev-score">{item.previous_score.toFixed(1)}</span>
                  <span className="curr-score">{item.current_score.toFixed(1)}</span>
                  <span className="pct-pill">↓{item.improvement_percentage}%</span>
                </div>
              </div>

              {/* Gradient Progress Bar Track */}
              <div className="pain-bar-track">
                <motion.div
                  className="pain-bar-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${fillPercentage}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut', delay: idx * 0.08 }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Dynamic Tip Box */}
      <div className="pain-tip-box">
        <p className="pain-tip-text">{tip}</p>
      </div>
    </div>
  );
}
