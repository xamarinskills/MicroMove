// src/components/dashboard/NextBreakStatusCard.tsx
import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Clock,
  Play,
  CheckCircle2,
  Leaf,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { api, ROUTES } from '../../lib/api';

export type BreakStateMode =
  | 'start-early'   // State 1: > 5 mins remaining
  | 'due-soon'      // State 2: 1s to 5 mins remaining
  | 'start-now'      // State 3: 0s / overdue (Hero CTA)
  | 'recovery'      // State 4: >10m overdue / recovery window
  | 'all-done'      // State 5: All breaks completed today
  | 'rest-day'      // State 6: Today is not an active workday
  | 'disabled';     // Fallback / loading

interface NextBreakStatusCardProps {
  session: any;
  todaySchedule?: any[];
  painTracker?: any[];
  breaksToday?: number;
  targetBreaks?: number;
  onStartBreak?: (sess?: any) => void;
  onSnooze?: () => void;
  getExerciseRegionImage?: (exerciseName: string, painTracker: any[]) => string;
}

export function NextBreakStatusCard({
  session,
  todaySchedule = [],
  painTracker = [],
  breaksToday = 0,
  targetBreaks = 5,
  onStartBreak,
  onSnooze,
  getExerciseRegionImage,
}: NextBreakStatusCardProps) {
  const [timeStr, setTimeStr] = useState<string>('--:--');
  const [remainingSecs, setRemainingSecs] = useState<number | null>(null);
  const [isSnoozing, setIsSnoozing] = useState<boolean>(false);
  const [clickRipple, setClickRipple] = useState<{ x: number; y: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const confettiTriggered = useRef<boolean>(false);

  // ── Snooze Handler ──────────────────────────────────────────────────────────
  const handleSnooze = async () => {
    if (!session?.id || isSnoozing) return;
    setIsSnoozing(true);
    try {
      await api.patch(ROUTES.DASH.snoozeSession(session.id), { minutes: 10 });
      if (onSnooze) onSnooze();
    } catch (err) {
      console.error('Failed to snooze session:', err);
    } finally {
      setIsSnoozing(false);
    }
  };

  // ── Real-time Countdown Timer Engine ───────────────────────────────────────
  useEffect(() => {
    if (!session?.scheduled_at) {
      setRemainingSecs(null);
      setTimeStr('--:--');
      return;
    }

    const tick = () => {
      const dateStr = String(session.scheduled_at).replace(' ', 'T');
      const targetTime = new Date(dateStr).getTime();

      if (isNaN(targetTime)) {
        setTimeStr('--:--');
        setRemainingSecs(null);
        return;
      }

      const diff = targetTime - Date.now();
      const secDiff = Math.floor(diff / 1000);
      setRemainingSecs(secDiff);

      if (diff <= 0) {
        setTimeStr('Now!');
        return;
      }

      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);

      if (h > 0) {
        setTimeStr(`${h}h ${m}m ${s}s`);
      } else {
        setTimeStr(`${m}:${String(s).padStart(2, '0')}`);
      }
    };

    tick();
    const timerId = setInterval(tick, 1000);
    return () => clearInterval(timerId);
  }, [session]);

  // ── Determine Current 5-State Mode ─────────────────────────────────────────
  const hasCompletedSessions = Array.isArray(todaySchedule)
    ? todaySchedule.some((s: any) => s.status === 'completed')
    : false;

  let mode: BreakStateMode = 'disabled';

  if (session && remainingSecs !== null) {
    if (remainingSecs > 300) {
      // 1. 🕒 Start Early if countdown > 300s (> 5 mins)
      mode = 'start-early';
    } else if (remainingSecs > 0 && remainingSecs <= 300) {
      // 2. ⏰ Break Due Soon if 0 < Δ ≤ 300s (≤ 5 mins)
      mode = 'due-soon';
    } else if (remainingSecs <= 0 && remainingSecs >= -600) {
      // 3. ▶️ Start Break Now if Δ ≤ 0s (up to 10 mins overdue)
      mode = 'start-now';
    } else if (remainingSecs < -600) {
      // 4. 🌿 Recovery Mode if overdue by > 10 mins (Δ < -600s)
      mode = 'recovery';
    }
  } else if (!session && (breaksToday > 0 || hasCompletedSessions || (targetBreaks > 0 && breaksToday >= targetBreaks))) {
    // 5. 🎉 All Done! if no active upcoming session AND user completed breaks today
    mode = 'all-done';
  } else if (!session && todaySchedule.length === 0 && breaksToday === 0) {
    // 6. 🌿 Rest Day — schedule is empty (inactive workday)
    mode = 'rest-day';
  } else {
    // Disabled fallback: 🚀 Mission Standby if no active session and 0 breaks completed today
    mode = 'disabled';
  }

  // Trigger celebration confetti on State 5 load (once)
  useEffect(() => {
    if (mode === 'all-done' && !confettiTriggered.current) {
      confettiTriggered.current = true;
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10B981', '#34D399', '#F59E0B', '#6366F1'],
      });
    }
  }, [mode]);

  // ── Exercise Details & Image ───────────────────────────────────────────────
  const exerciseName = session?.exercise ?? session?.title ?? '';
  const imageToShow = getExerciseRegionImage
    ? getExerciseRegionImage(exerciseName, painTracker)
    : undefined;

  // ── Button Click Handler with Ripple Animation ─────────────────────────────
  const handleButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (mode === 'disabled') return;

    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setClickRipple({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
      setTimeout(() => setClickRipple(null), 600);
    }

    if (onStartBreak) {
      onStartBreak(session);
    }
  };

  // ── State Config Dictionary ────────────────────────────────────────────────
  const stateConfigs = {
    'start-early': {
      buttonText: '🕒 Start Early',
      subtitle: 'Complete your next break ahead of schedule.',
      accentColor: '#10B981',
      glowColor: 'rgba(16, 185, 129, 0.18)',
      icon: <Clock style={{ width: 14, height: 14, color: '#10B981' }} />,
    },
    'due-soon': {
      buttonText: '⏰ Break Due Soon',
      subtitle: 'Your scheduled movement break is almost here.',
      accentColor: '#F59E0B',
      glowColor: 'rgba(245, 158, 11, 0.22)',
      icon: <Clock style={{ width: 14, height: 14, color: '#F59E0B' }} />,
    },
    'start-now': {
      buttonText: '▶️ Start Break Now',
      subtitle: "It's time to move.",
      accentColor: '#10B981',
      glowColor: 'rgba(16, 185, 129, 0.45)',
      icon: <Play style={{ width: 14, height: 14, color: '#000000', fill: '#000000' }} />,
    },
    'recovery': {
      buttonText: '🌿 Recovery Mode',
      subtitle: 'Recover and prepare for your next movement session.',
      accentColor: '#06B6D4',
      glowColor: 'rgba(6, 182, 212, 0.2)',
      icon: <Leaf style={{ width: 14, height: 14, color: '#06B6D4' }} />,
    },
    'all-done': {
      buttonText: '🎉 All Done!',
      subtitle: "You've completed every scheduled break today. Amazing work!",
      accentColor: '#F59E0B',
      glowColor: 'rgba(245, 158, 11, 0.3)',
      icon: <Sparkles style={{ width: 14, height: 14, color: '#F59E0B' }} />,
    },
    'disabled': {
      buttonText: '🚀 Mission Standby',
      subtitle: 'No active movement session scheduled.',
      accentColor: '#64748B',
      glowColor: 'transparent',
      icon: <ShieldCheck style={{ width: 14, height: 14, color: '#64748B' }} />,
    },
    'rest-day': {
      buttonText: '🌿 Rest Day',
      subtitle: 'Today is not an active workday. Your streak is safe — enjoy the rest!',
      accentColor: '#10B981',
      glowColor: 'rgba(16, 185, 129, 0.08)',
      icon: <Leaf style={{ width: 14, height: 14, color: '#10B981' }} />,
    },
  };

  const currentConfig = stateConfigs[mode];

  return (
    <div
      style={{
        background: 'var(--dv2-card, #0F1118)',
        border: `1px solid ${mode === 'start-now' ? 'rgba(16, 185, 129, 0.3)' : 'var(--dv2-glass-border, rgba(255, 255, 255, 0.08))'}`,
        borderRadius: 'var(--dv2-radius-card, 16px)',
        padding: '20px 24px',
        position: 'relative',
        overflow: 'hidden',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        boxShadow: mode === 'start-now'
          ? '0 10px 40px rgba(16, 185, 129, 0.15), 0 0 20px rgba(0,0,0,0.5)'
          : '0 4px 20px rgba(0, 0, 0, 0.3)',
        transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* ── Background Ambient Glow Mesh ────────────────────────────────────── */}
      <motion.div
        animate={{
          scale: mode === 'start-now' ? [1, 1.2, 1] : [1, 1.08, 1],
          opacity: mode === 'start-now' ? [0.25, 0.45, 0.25] : [0.12, 0.22, 0.12],
        }}
        transition={{ duration: mode === 'start-now' ? 3 : 6, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          top: -40,
          left: -40,
          width: 220,
          height: 220,
          borderRadius: '50%',
          filter: 'blur(50px)',
          background: currentConfig.accentColor,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* ── Card Header ─────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--dv2-text-sub, #A0AAC0)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'var(--dv2-font-mono, monospace)' }}>
            NEXT BREAK IN
          </span>
          {mode === 'start-now' && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 100, background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', fontSize: '0.6rem', fontWeight: 700, color: '#34D399' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 8px #10B981' }} />
              DUE NOW
            </span>
          )}
        </div>

        {/* Snooze Button */}
        <button
          onClick={handleSnooze}
          disabled={isSnoozing || !session || mode === 'all-done' || mode === 'rest-day'}
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: 'var(--dv2-radius-pill, 100px)',
            padding: '6px 14px',
            fontSize: '0.78rem',
            fontWeight: 700,
            color: isSnoozing ? 'var(--dv2-muted, #5A6478)' : 'var(--dv2-text, #F0F2F8)',
            cursor: isSnoozing || !session ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease',
            opacity: isSnoozing || !session ? 0.5 : 1,
          }}
        >
          {isSnoozing ? 'Snoozing...' : 'Snooze 10m'}
        </button>
      </div>

      {/* ── Main Layout: Content & Anatomy Silhouette ────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, zIndex: 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
          {/* Countdown Digit Display */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <motion.div
              key={timeStr}
              initial={{ opacity: 0.8, y: -2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              style={{
                fontSize: '2.4rem',
                fontWeight: 900,
                color: mode === 'start-now' ? '#34D399' : '#FFFFFF',
                fontFamily: 'var(--dv2-font-display, sans-serif)',
                letterSpacing: '-0.03em',
                lineHeight: 1,
              }}
            >
              {session ? timeStr : mode === 'all-done' ? 'All done!' : mode === 'rest-day' ? 'Rest Day 🌿' : '--:--'}
            </motion.div>
          </div>

          {/* Exercise Title */}
          {session && mode !== 'all-done' && (
            <div style={{ fontSize: '0.8rem', color: 'var(--dv2-text-sub, #A0AAC0)' }}>
              Up next: <strong style={{ color: '#34D399', fontWeight: 700 }}>{exerciseName || 'Shoulder Blade Squeeze'}</strong>
            </div>
          )}

          {/* Subtitle Description (Issue 8: >= 12px min readable body) */}
          <AnimatePresence mode="wait">
            <motion.p
              key={mode}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              style={{ fontSize: '0.8rem', color: 'var(--dv2-muted, #8A96AC)', margin: 0, lineHeight: 1.35 }}
            >
              {currentConfig.subtitle}
            </motion.p>
          </AnimatePresence>

          {/* ── Dynamic Action Button ────────────────────────────────────────── */}
          <div style={{ marginTop: 4, position: 'relative' }}>
            {mode === 'disabled' ? (
              <button
                disabled
                style={{
                  width: '100%',
                  padding: '12px 20px',
                  borderRadius: 100,
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: 'var(--dv2-muted, #5A6478)',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: 0.6,
                }}
              >
                <ShieldCheck style={{ width: 16, height: 16, color: '#5A6478' }} />
                <span>🚀 Mission Standby</span>
              </button>
            ) : mode === 'rest-day' ? (
              <button
                disabled
                style={{
                  width: '100%',
                  padding: '12px 20px',
                  borderRadius: 100,
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(16, 185, 129, 0.06))',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  color: '#34D399',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'default',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0 0 16px rgba(16, 185, 129, 0.08)',
                }}
              >
                <Leaf style={{ width: 16, height: 16, color: '#34D399' }} />
                <span>🌿 Streak safe — enjoy your rest</span>
              </button>
            ) : mode === 'all-done' ? (
              <button
                disabled
                style={{
                  width: '100%',
                  padding: '12px 20px',
                  borderRadius: 100,
                  background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(16, 185, 129, 0.2))',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  color: '#F59E0B',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  cursor: 'default',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0 0 20px rgba(245, 158, 11, 0.2)',
                }}
              >
                <CheckCircle2 style={{ width: 16, height: 16, color: '#F59E0B' }} />
                <span>🎉 All Done!</span>
              </button>
            ) : (
              <motion.button
                ref={buttonRef}
                onClick={handleButtonClick}
                disabled={mode === 'disabled'}
                whileHover={mode !== 'disabled' ? { scale: 1.02 } : {}}
                whileTap={mode !== 'disabled' ? { scale: 0.98 } : {}}
                animate={
                  mode === 'start-now'
                    ? { y: [-2, 2, -2] }
                    : mode === 'due-soon'
                    ? { scale: [1, 1.015, 1] }
                    : {}
                }
                transition={
                  mode === 'start-now'
                    ? { y: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' } }
                    : mode === 'due-soon'
                    ? { scale: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' } }
                    : {}
                }
                style={{
                  width: '100%',
                  padding: '12px 22px',
                  borderRadius: 100,
                  position: 'relative',
                  overflow: 'hidden',
                  cursor: mode === 'disabled' ? 'not-allowed' : 'pointer',
                  opacity: mode === 'disabled' ? 0.5 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  fontFamily: 'var(--dv2-font-body, sans-serif)',
                  transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                  // Styling depending on state mode
                  background:
                    mode === 'start-now'
                      ? '#10B981'
                      : mode === 'due-soon'
                      ? 'rgba(245, 158, 11, 0.15)'
                      : mode === 'recovery'
                      ? 'rgba(6, 182, 212, 0.15)'
                      : 'linear-gradient(135deg, #A3E635, #84CC16)',
                  border:
                    mode === 'start-now'
                      ? '2px solid #34D399'
                      : mode === 'due-soon'
                      ? '1px solid rgba(245, 158, 11, 0.5)'
                      : mode === 'recovery'
                      ? '1px solid rgba(6, 182, 212, 0.4)'
                      : '1px solid #BEF264',
                  color: mode === 'start-now' ? '#000000' : mode === 'due-soon' ? '#F59E0B' : mode === 'recovery' ? '#38BDF8' : '#000000',
                  boxShadow:
                    mode === 'start-now'
                      ? '0 0 25px rgba(16, 185, 129, 0.6), 0 8px 20px rgba(0,0,0,0.4)'
                      : mode === 'due-soon'
                      ? '0 0 15px rgba(245, 158, 11, 0.25)'
                      : '0 0 15px rgba(163, 230, 53, 0.3)',
                }}
              >
                {/* Click Ripple Effect */}
                {clickRipple && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0.6 }}
                    animate={{ scale: 4, opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    style={{
                      position: 'absolute',
                      left: clickRipple.x,
                      top: clickRipple.y,
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: 'rgba(255, 255, 255, 0.8)',
                      pointerEvents: 'none',
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                )}

                {/* Shimmer Sheen Effect */}
                <motion.div
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 3, repeat: Infinity, repeatDelay: mode === 'due-soon' ? 7 : 12 }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                    pointerEvents: 'none',
                  }}
                />

                <span style={{ display: 'flex', alignItems: 'center', gap: 6, zIndex: 1 }}>
                  {currentConfig.icon}
                  <span>{currentConfig.buttonText}</span>
                </span>
              </motion.button>
            )}

            {/* State 4 Timer Below Button Requirement */}
            {mode === 'recovery' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  fontSize: '0.68rem',
                  color: '#38BDF8',
                  textAlign: 'center',
                  marginTop: 6,
                  fontWeight: 600,
                  fontFamily: 'var(--dv2-font-mono, monospace)',
                }}
              >
                Next break starts in {timeStr}
              </motion.div>
            )}
          </div>
        </div>

        {/* Anatomy Region Silhouette Image */}
        {imageToShow && (
          <div style={{ width: 140, height: 140, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <img
              src={imageToShow}
              alt="Spine Stress Diagram"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default NextBreakStatusCard;
