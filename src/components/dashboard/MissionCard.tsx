// src/components/dashboard/MissionCard.tsx
// Today's Mission — shows today's scheduled sessions as a task list with XP.
// Data: data.today_schedule (TodaySession[])

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GlassCard } from '../ui/GlassCard';
import { staggerContainer, staggerItem } from '../../lib/motionTokens';
import type { TodaySession } from '../../types/dashboard.types';

const STATUS_CONFIG: Record<TodaySession['status'], { icon: string; color: string; label: string }> = {
  scheduled:   { icon: '⏳', color: 'var(--dv2-muted)',       label: 'Scheduled'   },
  in_progress: { icon: '▶️', color: 'var(--dv2-accent-teal)', label: 'In Progress' },
  completed:   { icon: '✅', color: 'var(--dv2-accent)',      label: 'Done'        },
  skipped:     { icon: '⏭️', color: 'var(--dv2-accent-amber)',label: 'Skipped'     },
  cancelled:   { icon: '✖️', color: 'var(--dv2-accent-pink)', label: 'Cancelled'   },
};

interface MissionCardProps {
  sessions: TodaySession[];
}

function EmptyMission() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '24px 0', gap: 8,
      fontFamily: 'var(--dv2-font-body)',
    }}>
      <div style={{ fontSize: '2rem', opacity: 0.4 }}>📋</div>
      <div style={{ color: 'var(--dv2-muted)', fontSize: '0.82rem', textAlign: 'center' }}>
        No sessions scheduled today.<br />
        <a href="/schedule" style={{ color: 'var(--dv2-accent)', textDecoration: 'none', fontWeight: 600 }}>
          Set up your schedule →
        </a>
      </div>
    </div>
  );
}

export const MissionCard = React.memo(function MissionCard({ sessions }: MissionCardProps) {
  const reduceMotion = useReducedMotion();

  const completedCount = sessions.filter(s => s.status === 'completed').length;
  const totalXp = completedCount * 10;
  const progressPct = sessions.length > 0 ? (completedCount / sessions.length) * 100 : 0;

  return (
    <GlassCard id="dv2-mission-card" glow="accent" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{
            fontFamily: 'var(--dv2-font-display)',
            fontWeight: 700, fontSize: '1rem',
            color: 'var(--dv2-text)',
            letterSpacing: '-0.02em',
          }}>
            Today's Mission
          </div>
          <div style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.72rem', color: 'var(--dv2-muted)',
            marginTop: 2,
          }}>
            {completedCount}/{sessions.length} complete
          </div>
        </div>
        {/* XP chip */}
        {totalXp > 0 && (
          <motion.div
            animate={!reduceMotion ? { scale: [1, 1.08, 1] } : {}}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              background: 'linear-gradient(135deg, rgba(200,241,53,0.15), rgba(200,241,53,0.06))',
              border: '1px solid rgba(200,241,53,0.3)',
              borderRadius: 'var(--dv2-radius-pill)',
              padding: '4px 12px',
              fontFamily: 'var(--dv2-font-display)',
              fontWeight: 700, fontSize: '0.75rem',
              color: 'var(--dv2-accent)',
            }}
          >
            +{totalXp} XP
          </motion.div>
        )}
      </div>

      {/* Progress bar */}
      {sessions.length > 0 && (
        <div>
          <div style={{
            height: 4, borderRadius: 100,
            background: 'rgba(255,255,255,0.06)',
            overflow: 'hidden',
          }}>
            <motion.div
              initial={reduceMotion ? false : { width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, var(--dv2-accent-teal), var(--dv2-accent))',
                borderRadius: 100,
              }}
            />
          </div>
        </div>
      )}

      {/* Session list */}
      {sessions.length === 0 ? (
        <EmptyMission />
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
        >
          {sessions.slice(0, 5).map((session) => {
            const cfg = STATUS_CONFIG[session.status] ?? STATUS_CONFIG.scheduled;
            const isDone = session.status === 'completed';
            return (
              <motion.div
                key={session.id}
                variants={staggerItem}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 12px',
                  borderRadius: 'var(--dv2-radius-inner)',
                  background: isDone ? 'rgba(200,241,53,0.05)' : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${isDone ? 'rgba(200,241,53,0.12)' : 'var(--dv2-glass-border)'}`,
                  opacity: isDone ? 0.7 : 1,
                }}
              >
                {/* Status icon */}
                <div style={{ fontSize: '1rem', flexShrink: 0 }}>{cfg.icon}</div>

                {/* Exercise name */}
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{
                    fontFamily: 'var(--dv2-font-body)',
                    fontWeight: 600, fontSize: '0.82rem',
                    color: isDone ? 'var(--dv2-muted)' : 'var(--dv2-text)',
                    textDecoration: isDone ? 'line-through' : 'none',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {session.exercise}
                  </div>
                  <div style={{
                    fontFamily: 'var(--dv2-font-body)',
                    fontSize: '0.68rem', color: 'var(--dv2-muted)',
                  }}>
                    {session.time} · {Math.round(session.duration_secs / 60)}min
                  </div>
                </div>

                {/* Status label */}
                <div style={{
                  fontFamily: 'var(--dv2-font-body)',
                  fontSize: '0.65rem', fontWeight: 600,
                  color: cfg.color,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}>
                  {cfg.label}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* View all link */}
      {sessions.length > 5 && (
        <a
          href="/schedule"
          style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.75rem', fontWeight: 600,
            color: 'var(--dv2-accent)',
            textDecoration: 'none',
            textAlign: 'center',
          }}
        >
          +{sessions.length - 5} more sessions →
        </a>
      )}
    </GlassCard>
  );
});

export default MissionCard;
