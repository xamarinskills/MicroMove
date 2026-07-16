// src/components/dashboard/RecentBadgesRow.tsx
// Horizontally scrollable badge row.
// Makes its own API call to /api/badges/user (separate from main dashboard query).
// Designed to be easily swapped with real data — shape is documented.

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import { api, ROUTES } from '../../lib/api';
import { GlassCard } from '../ui/GlassCard';
import { staggerContainer, staggerItem, springToken } from '../../lib/motionTokens';

// ── Badge shape from /api/badges/user ─────────────────────────────────────────
interface UserBadge {
  badge_id:       string;
  badge_name:     string;
  badge_slug:     string;
  description:    string;
  emoji:          string;
  category:       string;
  difficulty:     'bronze' | 'silver' | 'gold' | 'platinum';
  gradient_start: string;
  gradient_end:   string;
  accent_color:   string;
  earned_at:      string;  // ISO timestamp
  xp_reward:      number;
}

interface BadgeApiResponse {
  badges: UserBadge[];
  total_earned: number;
}

const DIFFICULTY_GLOW: Record<string, string> = {
  bronze:   'rgba(205,127,50,0.3)',
  silver:   'rgba(192,192,192,0.3)',
  gold:     'rgba(200,241,53,0.3)',
  platinum: 'rgba(53,241,200,0.3)',
};

function BadgeHex({ badge }: { badge: UserBadge }) {
  const reduceMotion = useReducedMotion();
  const isRecent = Date.now() - new Date(badge.earned_at).getTime() < 7 * 24 * 60 * 60 * 1000;

  return (
    <motion.div
      variants={staggerItem}
      whileHover={!reduceMotion ? { y: -4, scale: 1.06 } : undefined}
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, cursor: 'pointer' }}
      title={`${badge.badge_name}: ${badge.description}`}
    >
      {/* Hexagonal badge shape via CSS clip-path */}
      <div style={{
        position: 'relative',
        width: 56, height: 64,
        clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
        background: `linear-gradient(135deg, ${badge.gradient_start}, ${badge.gradient_end})`,
        boxShadow: isRecent ? `0 0 16px ${DIFFICULTY_GLOW[badge.difficulty]}` : 'none',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: '1.4rem', lineHeight: 1 }}>{badge.emoji}</span>

        {/* "NEW" pip for recently earned */}
        {isRecent && (
          <div style={{
            position: 'absolute', top: -2, right: -2,
            width: 14, height: 14, borderRadius: '50%',
            background: 'var(--dv2-accent)',
            border: '2px solid var(--dv2-card)',
            boxShadow: '0 0 6px var(--dv2-accent)',
            clipPath: 'none',
          }} />
        )}
      </div>

      {/* Badge name */}
      <div style={{
        fontFamily: 'var(--dv2-font-body)',
        fontSize: '0.6rem', fontWeight: 600,
        color: 'var(--dv2-text-sub)',
        textAlign: 'center',
        maxWidth: 64,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}>
        {badge.badge_name}
      </div>
    </motion.div>
  );
}

export const RecentBadgesRow = React.memo(function RecentBadgesRow() {
  const reduceMotion = useReducedMotion();

  const { data, isLoading, isError } = useQuery<BadgeApiResponse>({
    queryKey: ['badges-user-recent'],
    queryFn: () => api.get<BadgeApiResponse>(ROUTES.BADGE.user),
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const badges = data?.badges?.slice(0, 8) ?? [];
  const totalEarned = data?.total_earned ?? 0;

  if (isLoading) {
    return (
      <GlassCard style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {[0,1,2,3,4].map(i => (
            <div key={i} style={{
              width: 56, height: 64,
              clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
              background: 'rgba(255,255,255,0.06)',
              animation: 'shimmer 1.5s ease-in-out infinite',
            }} />
          ))}
        </div>
      </GlassCard>
    );
  }

  if (isError || badges.length === 0) {
    return (
      <GlassCard style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{
              fontFamily: 'var(--dv2-font-display)',
              fontWeight: 700, fontSize: '0.95rem',
              color: 'var(--dv2-text)', letterSpacing: '-0.02em',
            }}>Achievements</div>
            <div style={{
              fontFamily: 'var(--dv2-font-body)',
              fontSize: '0.72rem', color: 'var(--dv2-muted)', marginTop: 2,
            }}>
              Complete sessions to earn badges
            </div>
          </div>
          <a href="/badges" style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.72rem', fontWeight: 600,
            color: 'var(--dv2-accent)', textDecoration: 'none',
          }}>Browse All →</a>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard id="dv2-badges-row" style={{ padding: '16px 20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 28, height: 28, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.2rem',
            filter: 'drop-shadow(0 0 6px rgba(241,169,53,0.5))',
          }}>🔥</div>
          <div>
            <div style={{
              fontFamily: 'var(--dv2-font-display)',
              fontWeight: 700, fontSize: '0.95rem',
              color: 'var(--dv2-text)', letterSpacing: '-0.02em',
            }}>Achievements</div>
            <div style={{
              fontFamily: 'var(--dv2-font-body)',
              fontSize: '0.7rem', color: 'var(--dv2-muted)',
            }}>
              {totalEarned} badge{totalEarned !== 1 ? 's' : ''} earned
            </div>
          </div>
        </div>
        <a href="/badges" style={{
          fontFamily: 'var(--dv2-font-body)',
          fontSize: '0.72rem', fontWeight: 600,
          color: 'var(--dv2-accent)', textDecoration: 'none',
        }}>View All →</a>
      </div>

      {/* Scrollable badge row */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        style={{
          display: 'flex', gap: 16, overflowX: 'auto',
          paddingBottom: 4,
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        {badges.map(badge => (
          <BadgeHex key={badge.badge_id} badge={badge} />
        ))}
      </motion.div>
    </GlassCard>
  );
});

export default RecentBadgesRow;
