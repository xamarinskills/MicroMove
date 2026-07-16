// src/components/dashboard/ActivityTimeline.tsx
// Recent Activity — premium timeline with animated connector line.
// Replaces the old RecentActivity component in the new design.

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GlassCard } from '../ui/GlassCard';
import { staggerContainer, staggerItem } from '../../lib/motionTokens';
import type { RecentActivity } from '../../types/dashboard.types';

interface ActivityTimelineProps {
  activities: RecentActivity[];
}

function EmptyTimeline() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '24px 0', gap: 8,
    }}>
      <div style={{ fontSize: '2rem', opacity: 0.3 }}>📭</div>
      <div style={{
        fontFamily: 'var(--dv2-font-body)',
        color: 'var(--dv2-muted)', fontSize: '0.82rem', textAlign: 'center',
      }}>
        No activity yet.<br />Complete your first session!
      </div>
    </div>
  );
}

export const ActivityTimeline = React.memo(function ActivityTimeline({ activities }: ActivityTimelineProps) {
  const reduceMotion = useReducedMotion();

  return (
    <GlassCard id="dv2-activity-timeline" style={{ padding: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <div style={{
            fontFamily: 'var(--dv2-font-display)',
            fontWeight: 700, fontSize: '1rem',
            color: 'var(--dv2-text)', letterSpacing: '-0.02em',
          }}>Recent Activity</div>
          <div style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.72rem', color: 'var(--dv2-muted)', marginTop: 2,
          }}>Your latest wellness actions</div>
        </div>
        <a
          href="/progress"
          style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.72rem', fontWeight: 600,
            color: 'var(--dv2-accent)', textDecoration: 'none',
          }}
        >
          View all →
        </a>
      </div>

      {activities.length === 0 ? (
        <EmptyTimeline />
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          style={{ display: 'flex', flexDirection: 'column', position: 'relative' }}
        >
          {/* Vertical connector line */}
          <div style={{
            position: 'absolute',
            left: 15, top: 16, bottom: 16,
            width: 1,
            background: 'linear-gradient(to bottom, var(--dv2-accent)44, transparent)',
            pointerEvents: 'none',
          }} />

          {activities.slice(0, 6).map((activity, idx) => (
            <motion.div
              key={activity.id}
              variants={staggerItem}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 12,
                paddingBottom: idx < activities.length - 1 ? 16 : 0,
                position: 'relative',
              }}
            >
              {/* Icon bubble */}
              <div style={{
                width: 30, height: 30, flexShrink: 0,
                borderRadius: '50%',
                background: activity.completed
                  ? 'rgba(200,241,53,0.12)'
                  : 'rgba(255,255,255,0.05)',
                border: `1px solid ${activity.completed
                  ? 'rgba(200,241,53,0.25)'
                  : 'var(--dv2-glass-border)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.8rem',
                zIndex: 1,
                boxShadow: activity.completed
                  ? '0 0 10px rgba(200,241,53,0.15)'
                  : 'none',
              }}>
                {activity.icon}
              </div>

              {/* Content */}
              <div style={{ flex: 1, paddingTop: 4 }}>
                <div style={{
                  fontFamily: 'var(--dv2-font-body)',
                  fontWeight: 600, fontSize: '0.82rem',
                  color: 'var(--dv2-text)',
                }}>
                  {activity.title}
                </div>
                <div style={{
                  fontFamily: 'var(--dv2-font-body)',
                  fontSize: '0.7rem', color: 'var(--dv2-muted)',
                  marginTop: 1,
                }}>
                  {activity.meta}
                </div>
              </div>

              {/* Time */}
              <div style={{
                fontFamily: 'var(--dv2-font-mono)',
                fontSize: '0.65rem', fontWeight: 700,
                color: 'var(--dv2-muted)',
                paddingTop: 6, flexShrink: 0,
              }}>
                {activity.time}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </GlassCard>
  );
});

export default ActivityTimeline;
