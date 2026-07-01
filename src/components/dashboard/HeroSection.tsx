// src/components/dashboard/HeroSection.tsx
// Dashboard Hero — the cinematic top section.
// Renders: greeting, health score orb, hero character, stat strip, next session countdown.
// All data comes from useDashboard() passed as props.
// NOTE: Lottie animations removed from hero orb — pure CSS pulse used instead.
// Re-introduce LottiePlayer once Vite/lottie-react ESM interop is resolved.

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { springToken, transitionHero, staggerContainer, staggerItem } from '../../lib/motionTokens';
import type { DashboardData } from '../../types/dashboard.types';
import heroCharacter from '../../assets/hero-character.png';

// ── Health Score Orb ─────────────────────────────────────────────────────────
const CIRC = 2 * Math.PI * 54; // r=54

function HealthOrb({ score }: { score: number | null }) {
  const reduceMotion = useReducedMotion();
  const circleRef = useRef<SVGCircleElement>(null);
  const [displayed, setDisplayed] = useState(0);
  const safeScore = typeof score === 'number' && !isNaN(score) ? score : 0;

  useEffect(() => {
    if (reduceMotion) { setDisplayed(safeScore); return; }
    let val = 0;
    const id = setInterval(() => {
      val += 2;
      if (val >= safeScore) { val = safeScore; clearInterval(id); }
      setDisplayed(val);
    }, 16);
    if (circleRef.current) {
      const offset = CIRC * (1 - safeScore / 100);
      circleRef.current.style.strokeDashoffset = String(CIRC);
      requestAnimationFrame(() => {
        if (circleRef.current) {
          circleRef.current.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(0.34,1.2,0.64,1)';
          circleRef.current.style.strokeDashoffset = String(offset);
        }
      });
    }
    return () => clearInterval(id);
  }, [safeScore, reduceMotion]);

  const orbColor =
    safeScore >= 80 ? 'var(--dv2-accent)' :
    safeScore >= 60 ? 'var(--dv2-accent-teal)' :
    safeScore >= 40 ? 'var(--dv2-accent-amber)' :
    'var(--dv2-accent-pink)';

  return (
    <div className="dv2-hero-orb" style={{ position: 'relative', width: 132, height: 132 }}>
      {/* Ambient glow */}
      <div style={{
        position: 'absolute', inset: -12,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${orbColor}22 0%, transparent 70%)`,
        animation: reduceMotion ? 'none' : 'dv2OrbPulse 3s ease-in-out infinite',
        pointerEvents: 'none',
      }} />

      {/* CSS pulse inside ring — replaces Lottie animation */}
      <div style={{
        position: 'absolute', inset: 28, zIndex: 2, pointerEvents: 'none',
        borderRadius: '50%',
        background: `radial-gradient(circle, ${orbColor}33 0%, transparent 70%)`,
        animation: reduceMotion ? 'none' : 'dv2OrbPulse 2s ease-in-out infinite',
      }} />

      <svg width={132} height={132} viewBox="0 0 132 132" style={{ transform: 'rotate(-90deg)', position: 'relative', zIndex: 3 }}>
        {/* Outer track */}
        <circle cx={66} cy={66} r={54} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={8} />
        {/* Glow trail */}
        <circle cx={66} cy={66} r={54} fill="none" stroke={`${orbColor}33`} strokeWidth={12}
          strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - safeScore / 100)} strokeLinecap="round" />
        {/* Main arc */}
        <circle
          ref={circleRef}
          cx={66} cy={66} r={54} fill="none"
          stroke={orbColor}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={reduceMotion ? CIRC * (1 - safeScore / 100) : CIRC}
        />
      </svg>

      {/* Center number */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 4,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{
          fontFamily: 'var(--dv2-font-display)',
          fontWeight: 800, fontSize: '1.75rem',
          lineHeight: 1, letterSpacing: '-0.04em',
          color: 'var(--dv2-text)',
        }}>{displayed}</span>
        <span style={{
          fontFamily: 'var(--dv2-font-body)',
          fontSize: '0.6rem', color: 'var(--dv2-muted)',
          fontWeight: 500, letterSpacing: '0.08em',
          textTransform: 'uppercase', marginTop: 2,
        }}>Health</span>
      </div>
    </div>
  );
}

// ── Countdown Timer ───────────────────────────────────────────────────────────
function NextBreakTimer({ scheduledAt }: { scheduledAt: string | null }) {
  const [timeStr, setTimeStr] = useState('--:--');

  useEffect(() => {
    if (!scheduledAt) return;
    const tick = () => {
      const diff = new Date(scheduledAt).getTime() - Date.now();
      if (diff <= 0) { setTimeStr('Now!'); return; }
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeStr(`${m}:${String(s).padStart(2, '0')}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [scheduledAt]);

  return (
    <span style={{
      fontFamily: 'var(--dv2-font-mono)',
      fontWeight: 800, fontSize: '1.4rem',
      letterSpacing: '-0.02em',
      color: 'var(--dv2-accent)',
    }}>
      {timeStr}
    </span>
  );
}

// ── Stat Pill ─────────────────────────────────────────────────────────────────
function StatPill({ icon, value, label, color }: { icon: string; value: string | number; label: string; color?: string }) {
  return (
    <motion.div variants={staggerItem} style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      gap: 2, padding: '10px 18px',
      background: 'rgba(255,255,255,0.04)',
      borderRadius: 'var(--dv2-radius-inner)',
      border: '1px solid var(--dv2-glass-border)',
      minWidth: 80, flex: '1 1 auto',
    }}>
      <span style={{ fontSize: '1.1rem' }}>{icon}</span>
      <span style={{
        fontFamily: 'var(--dv2-font-display)',
        fontWeight: 800, fontSize: '1.1rem',
        letterSpacing: '-0.03em', lineHeight: 1,
        color: color ?? 'var(--dv2-text)',
      }}>{value}</span>
      <span style={{
        fontFamily: 'var(--dv2-font-body)',
        fontSize: '0.62rem', color: 'var(--dv2-muted)',
        fontWeight: 500, letterSpacing: '0.06em',
        textTransform: 'uppercase',
      }}>{label}</span>
    </motion.div>
  );
}

// ── Main Hero ─────────────────────────────────────────────────────────────────
interface HeroSectionProps {
  data: DashboardData | undefined;
}

export function HeroSection({ data }: HeroSectionProps) {
  const reduceMotion = useReducedMotion();
  const [heroGlow, setHeroGlow] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setHeroGlow(true), 600);
    return () => clearTimeout(t);
  }, []);

  const user = data?.user;
  const stats = data?.stats;
  const nextSession = data?.next_session ?? null;
  const healthScore = data?.health_score?.score ?? null;

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Good Morning' :
    greetingHour < 17 ? 'Good Afternoon' :
    'Good Evening';

  const displayName = user?.display_name?.split(' ')[0] ?? 'there';

  return (
    <motion.section
      id="dv2-hero"
      className="dv2-hero-section"
      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transitionHero}
      style={{
        position: 'relative',
        borderRadius: 'var(--dv2-radius-card)',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #0D1117 0%, #111720 50%, #0D1117 100%)',
        border: '1px solid var(--dv2-glass-border)',
        boxShadow: 'var(--dv2-shadow-card)',
        padding: '32px',
        marginBottom: 20,
        minHeight: 220,
        display: 'flex',
        alignItems: 'center',
        gap: 24,
      }}
    >
      {/* Background glow blob */}
      <div aria-hidden="true" style={{
        position: 'absolute', top: -60, right: 200,
        width: 320, height: 320,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(200,241,53,0.06) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div aria-hidden="true" style={{
        position: 'absolute', bottom: -40, right: 80,
        width: 200, height: 200,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(53,241,200,0.04) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* ── Left: Greeting + Stat Orb ── */}
      <div style={{ flex: '1 1 auto', zIndex: 1 }}>
        {/* Greeting */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...transitionHero, delay: 0.1 }}
          style={{ marginBottom: 8 }}
        >
          <div style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.75rem', fontWeight: 600,
            color: 'var(--dv2-accent)',
            letterSpacing: '0.12em', textTransform: 'uppercase',
            marginBottom: 4,
          }}>
            {greeting} 👋
          </div>
          <h1 style={{
            fontFamily: 'var(--dv2-font-display)',
            fontSize: 'clamp(1.5rem, 3vw, 2.25rem)',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
            color: 'var(--dv2-text)',
            margin: 0,
          }}>
            {displayName}
          </h1>
          <div style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.875rem',
            color: 'var(--dv2-text-sub)',
            marginTop: 4,
          }}>
            {nextSession
              ? `Next break in `
              : "You're all caught up today 🎉"}
            {nextSession && <NextBreakTimer scheduledAt={nextSession.scheduled_at} />}
          </div>
        </motion.div>

        {/* Stat pills row */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          style={{
            display: 'flex', flexWrap: 'wrap', gap: 8,
            marginTop: 20,
          }}
        >
          <StatPill
            icon="🔥"
            value={stats?.streak_days ?? 0}
            label="Day Streak"
            color="var(--dv2-accent-amber)"
          />
          <StatPill
            icon="✅"
            value={stats ? `${stats.breaks_today}/${stats.breaks_target}` : '—'}
            label="Breaks"
            color="var(--dv2-accent)"
          />
          <StatPill
            icon="⏱️"
            value={stats ? `${stats.time_moved_minutes}m` : '—'}
            label="Moved"
            color="var(--dv2-accent-teal)"
          />
          <StatPill
            icon="😌"
            value={stats?.pain_score ?? '—'}
            label="Pain Score"
            color={stats && stats.pain_score <= 3 ? 'var(--dv2-accent)' : 'var(--dv2-accent-pink)'}
          />
        </motion.div>
      </div>

      {/* ── Center: Health Score Orb ── */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...springToken, delay: 0.2 }}
        style={{ zIndex: 1, flexShrink: 0 }}
      >
        <HealthOrb score={healthScore} />
        <div style={{
          textAlign: 'center', marginTop: 8,
          fontFamily: 'var(--dv2-font-body)',
          fontSize: '0.7rem', fontWeight: 600,
          color: 'var(--dv2-muted)',
          letterSpacing: '0.08em', textTransform: 'uppercase',
        }}>
          Health Score
        </div>
      </motion.div>

      {/* ── Right: Hero Character ── */}
      <motion.div
        className="dv2-hero-character-wrap"
        initial={reduceMotion ? false : { opacity: 0, x: 20, scale: 0.95 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        transition={{ ...transitionHero, delay: 0.15 }}
        style={{
          position: 'relative', flexShrink: 0, zIndex: 1,
          width: 160, alignSelf: 'flex-end',
        }}
      >
        {/* Glow under character */}
        {heroGlow && (
          <div style={{
            position: 'absolute', bottom: 0, left: '50%',
            transform: 'translateX(-50%)',
            width: 100, height: 20,
            background: 'radial-gradient(ellipse, rgba(200,241,53,0.3) 0%, transparent 70%)',
            filter: 'blur(8px)',
            pointerEvents: 'none',
          }} />
        )}
        <img
          src={heroCharacter}
          alt="MicroMove character"
          style={{
            width: '100%',
            objectFit: 'contain',
            display: 'block',
            filter: heroGlow ? 'drop-shadow(0 0 20px rgba(200,241,53,0.2))' : 'none',
            transition: 'filter 1s ease',
          }}
          loading="eager"
        />
      </motion.div>
    </motion.section>
  );
}

export default HeroSection;
