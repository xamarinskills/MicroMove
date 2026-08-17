import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import { GlassCard } from '../ui/GlassCard';
import { api } from '../../lib/api';
import { staggerContainer, staggerItem } from '../../lib/motionTokens';
import aiIcon from '../../assets/ai-icon.svg';
import type { PainTrackerEntry } from '../../types/dashboard.types';

interface AIInsightCardProps {
  painTracker: PainTrackerEntry[];
  healthScore: number | null;
}

interface ServerInsight {
  type: string;
  icon: string;
  title: string;
  desc: string;
}

const TREND_CONFIG = {
  improving: { label: 'Improving', color: 'var(--dv2-accent)',       icon: '↓' },
  neutral:   { label: 'Stable',    color: 'var(--dv2-accent-amber)',  icon: '→' },
  worsening: { label: 'Worsening', color: 'var(--dv2-accent-pink)',   icon: '↑' },
};

function RiskBar({ entry }: { entry: PainTrackerEntry }) {
  const reduceMotion = useReducedMotion();
  const trend = TREND_CONFIG[entry.trend] ?? TREND_CONFIG.neutral;
  const riskPct = Math.max(0, Math.min(100, entry.score_now * 10));

  return (
    <motion.div variants={staggerItem} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: '0.9rem' }}>{entry.icon}</span>
          <span style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.78rem', fontWeight: 600,
            color: 'var(--dv2-text)',
          }}>{entry.name}</span>
        </div>
        <span style={{
          fontFamily: 'var(--dv2-font-body)',
          fontSize: '0.68rem', fontWeight: 600,
          color: trend.color,
        }}>
          {trend.icon} {trend.label}
        </span>
      </div>

      {/* Risk bar */}
      <div style={{
        height: 6, borderRadius: 100,
        background: 'rgba(255,255,255,0.06)',
        overflow: 'hidden',
      }}>
        <motion.div
          initial={reduceMotion ? false : { width: 0 }}
          animate={{ width: `${riskPct}%` }}
          transition={{ duration: 0.7, ease: [0.25, 1, 0.5, 1], delay: 0.1 }}
          style={{
            height: '100%', borderRadius: 100,
            background: riskPct > 60
              ? 'linear-gradient(90deg, var(--dv2-accent-amber), var(--dv2-accent-pink))'
              : 'linear-gradient(90deg, var(--dv2-accent-teal), var(--dv2-accent))',
          }}
        />
      </div>

      <div style={{
        fontFamily: 'var(--dv2-font-body)',
        fontSize: '0.65rem', color: 'var(--dv2-muted)',
        display: 'flex', justifyContent: 'space-between',
      }}>
        <span>Before: {entry.score_before}/10</span>
        <span>Now: {entry.score_now}/10</span>
        <span style={{ color: 'var(--dv2-accent)' }}>{entry.reduction_pct}% better</span>
      </div>
    </motion.div>
  );
}

export const AIInsightCard = React.memo(function AIInsightCard({ painTracker, healthScore }: AIInsightCardProps) {
  const hasData = painTracker.length > 0;

  // ── 5.2: Fetch real AI Insights from backend ──────────────────────────────
  const { data: insightsData, isLoading: isInsightsLoading } = useQuery<ServerInsight[]>({
    queryKey: ['ai-insights'],
    queryFn: async () => {
      const res = await api.get<{ data: ServerInsight[] }>('/api/progress/ai-insights');
      return res.data || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minute cache
  });

  const primaryInsight = insightsData && insightsData.length > 0 ? insightsData[0] : null;

  const fallbackText =
    !hasData
      ? "Log your pain levels to unlock AI body analysis."
      : healthScore && healthScore >= 75
      ? "Your body is recovering well. Keep up the consistency!"
      : "Focus on your upper back and neck today — high tension detected.";

  return (
    <GlassCard id="dv2-ai-insight" glow="teal" style={{ padding: 20 }}>
      {/* Header with AI icon */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <div style={{
          width: 36, height: 36,
          background: 'linear-gradient(135deg, rgba(53,241,200,0.15), rgba(53,241,200,0.05))',
          border: '1px solid rgba(53,241,200,0.2)',
          borderRadius: 10,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <img src={aiIcon} alt="AI" style={{ width: 20, height: 20, opacity: 0.9 }} />
        </div>
        <div>
          <div style={{
            fontFamily: 'var(--dv2-font-display)',
            fontWeight: 700, fontSize: '0.95rem',
            color: 'var(--dv2-text)', letterSpacing: '-0.02em',
          }}>Body Insight</div>
          <div style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.7rem', color: 'var(--dv2-accent-teal)',
            fontWeight: 500,
          }}>AI-Powered Analysis</div>
        </div>
      </div>

      {/* AI summary text */}
      <div style={{
        fontFamily: 'var(--dv2-font-body)',
        fontSize: '0.82rem', color: 'var(--dv2-text-sub)',
        lineHeight: 1.5,
        padding: '10px 14px',
        background: 'rgba(53,241,200,0.05)',
        border: '1px solid rgba(53,241,200,0.1)',
        borderRadius: 'var(--dv2-radius-inner)',
        marginBottom: 16,
      }}>
        {isInsightsLoading ? (
          <span>✨ Analyzing body data…</span>
        ) : primaryInsight ? (
          <div>
            <div style={{ fontWeight: 600, color: 'var(--dv2-text)', marginBottom: 2 }}>
              {primaryInsight.icon} {primaryInsight.title}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--dv2-muted)' }}>
              {primaryInsight.desc}
            </div>
          </div>
        ) : (
          <span>💡 {fallbackText}</span>
        )}
      </div>

      {/* Pain zone bars */}
      {hasData ? (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          {painTracker.slice(0, 4).map(entry => (
            <RiskBar key={entry.id} entry={entry} />
          ))}
        </motion.div>
      ) : (
        <div style={{
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 8, padding: '16px 0',
        }}>
          <div style={{ fontSize: '2rem', opacity: 0.3 }}>🧠</div>
          <div style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.78rem', color: 'var(--dv2-muted)', textAlign: 'center',
          }}>
            Complete sessions and log pain scores<br />to unlock body zone analysis.
          </div>
          <a href="/pain-conditions" style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.75rem', fontWeight: 600,
            color: 'var(--dv2-accent-teal)', textDecoration: 'none',
          }}>
            Track Pain →
          </a>
        </div>
      )}
    </GlassCard>
  );
});

export default AIInsightCard;
