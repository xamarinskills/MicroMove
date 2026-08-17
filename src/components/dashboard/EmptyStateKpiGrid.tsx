// src/components/dashboard/EmptyStateKpiGrid.tsx
import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Play, Activity, Droplets, Target, ArrowUpRight, Sparkles } from 'lucide-react';

export interface EmptyKpiCardData {
  id: string;
  badge: string;
  title: string;
  subtext: string;
  ctaText: string;
  accentColor: string; // e.g. '#10B981', '#6366F1', '#06B6D4', '#F59E0B'
  glowColor: string;
  icon: React.ReactNode;
  type: 'breaks' | 'pain' | 'hydration' | 'focus';
  onAction?: () => void;
}

interface EmptyStateKpiGridProps {
  onLogBreak?: () => void;
  onStartAssessment?: () => void;
  onLogHydration?: () => void;
  onBeginFocus?: () => void;
  className?: string;
}

// ── 3D Interactive Card Component ──────────────────────────────────────────
export function KpiEmptyCard({ card, onAction }: { card: EmptyKpiCardData; onAction?: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  // Mouse position relative to card for 3D tilt & spotlight
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  // Smooth springs for 3D tilt angles (up to 10 degrees)
  const tiltX = useSpring(useTransform(mouseY, [0, 1], [8, -8]), { stiffness: 300, damping: 25 });
  const tiltY = useSpring(useTransform(mouseX, [0, 1], [-8, 8]), { stiffness: 300, damping: 25 });

  const spotlightX = useTransform(mouseX, [0, 1], ['0%', '100%']);
  const spotlightY = useTransform(mouseY, [0, 1], ['0%', '100%']);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <motion.div
      ref={cardRef}
      className="dv2-kpi-card"
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX: tiltX,
        rotateY: tiltY,
        transformStyle: 'preserve-3d',
        perspective: 1000,
        background: isHovered ? '#141824' : 'var(--dv2-card, #0F1118)',
        border: isHovered ? `1px solid ${card.accentColor}55` : '1px solid var(--dv2-glass-border, rgba(255, 255, 255, 0.08))',
        borderRadius: 'var(--dv2-radius-card, 16px)',
        padding: '14px',
        height: '200px',
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        color: 'var(--dv2-text, #F0F2F8)',
        boxShadow: isHovered ? `0 12px 30px rgba(0,0,0,0.5), 0 0 20px ${card.glowColor}` : '0 4px 20px rgba(0,0,0,0.3)',
        transition: 'background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
      }}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* ── Dynamic Mouse Spotlight Glow ── */}
      <motion.div
        style={{
          position: 'absolute',
          inset: -1,
          borderRadius: 16,
          pointerEvents: 'none',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 0.4s ease',
          background: `radial-gradient(200px circle at ${spotlightX.get()} ${spotlightY.get()}, ${card.glowColor}, transparent 80%)`,
        }}
      />

      {/* ── Ambient Background Mesh Glow ── */}
      <div
        style={{
          position: 'absolute',
          right: -20,
          top: -20,
          width: 90,
          height: 90,
          borderRadius: '50%',
          filter: 'blur(30px)',
          background: card.accentColor,
          opacity: isHovered ? 0.35 : 0.15,
          transition: 'opacity 0.3s ease',
          pointerEvents: 'none',
        }}
      />

      {/* ── Card Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div
            className="dv2-kpi-icon-box"
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: card.accentColor,
            }}
          >
            {card.icon}
          </div>
          <span className="dv2-kpi-badge" style={{ fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--dv2-font-mono, monospace)' }}>
            {card.badge}
          </span>
        </div>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: card.accentColor, boxShadow: `0 0 8px ${card.accentColor}` }} />
      </div>

      {/* ── 3D Object Visual Canvas ── */}
      <div
        className="dv2-kpi-canvas-3d"
        style={{
          height: 60,
          width: '100%',
          background: 'rgba(0, 0, 0, 0.35)',
          border: '1px solid rgba(255, 255, 255, 0.04)',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
          margin: '2px 0',
          zIndex: 2,
        }}
      >
        <Visual3DObject type={card.type} isHovered={isHovered} accentColor={card.accentColor} />
      </div>

      {/* ── Card Content ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, zIndex: 2 }}>
        <h3 className="dv2-kpi-title" style={{ fontSize: '0.8rem', fontWeight: 800, margin: 0, lineHeight: 1.2, letterSpacing: '-0.01em', fontFamily: 'var(--dv2-font-display, sans-serif)' }}>
          {card.title}
        </h3>
        <p className="dv2-kpi-subtext" style={{ fontSize: '0.62rem', margin: 0, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {card.subtext}
        </p>
      </div>

      {/* ── Action CTA Button ── */}
      <div style={{ zIndex: 2 }}>
        <button
          onClick={onAction}
          className="dv2-kpi-cta-btn"
          style={{
            width: '100%',
            padding: '6px 10px',
            background: isHovered ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.05)',
            border: `1px solid ${isHovered ? card.accentColor : 'rgba(255, 255, 255, 0.1)'}`,
            borderRadius: 'var(--dv2-radius-pill, 100px)',
            fontSize: '0.68rem',
            fontWeight: 700,
            fontFamily: 'var(--dv2-font-body, sans-serif)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            transition: 'all 0.2s ease',
            boxShadow: isHovered ? `0 0 12px ${card.glowColor}` : 'none',
          }}
        >
          <span>{card.ctaText}</span>
          <ArrowUpRight style={{ width: 12, height: 12, color: card.accentColor }} />
        </button>
      </div>
    </motion.div>
  );
}

// ── Bespoke 3D Animated Canvas / SVG Visuals ─────────────────────────────────
function Visual3DObject({
  type,
  isHovered,
  accentColor,
}: {
  type: EmptyKpiCardData['type'];
  isHovered: boolean;
  accentColor: string;
}) {
  if (type === 'breaks') {
    // 3D Orbital Hourglass & Floating Rings
    return (
      <div style={{ position: 'relative', display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
        {/* Outer Rotating Ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
          style={{ position: 'absolute', width: 48, height: 48, borderRadius: '50%', border: '1px dashed rgba(16, 185, 129, 0.35)' }}
        />
        {/* Inner Counter Ring */}
        <motion.div
          animate={{ rotate: -360, scale: isHovered ? 1.15 : 1 }}
          transition={{ rotate: { duration: 10, repeat: Infinity, ease: 'linear' }, scale: { duration: 0.3 } }}
          style={{ position: 'absolute', width: 34, height: 34, borderRadius: '50%', border: '1px solid rgba(16, 185, 129, 0.5)', boxShadow: isHovered ? '0 0 15px rgba(16, 185, 129, 0.4)' : 'none' }}
        />
        {/* Central Floating Core */}
        <motion.div
          animate={{ y: [-3, 3, -3], rotateY: isHovered ? 180 : 0 }}
          transition={{ y: { duration: 3, repeat: Infinity, ease: 'easeInOut' }, rotateY: { duration: 0.8 } }}
          style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <div style={{ width: 24, height: 24, borderRadius: 6, background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(20, 184, 166, 0.4))', border: '1px solid rgba(16, 185, 129, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles style={{ width: 12, height: 12, color: '#10B981' }} />
          </div>
        </motion.div>
      </div>
    );
  }

  if (type === 'pain') {
    // 3D Tension Wave Mesh & Body Contour
    return (
      <div style={{ position: 'relative', display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
        <svg style={{ height: 40, width: '100%', padding: '0 8px', overflow: 'visible' }} viewBox="0 0 160 40">
          <defs>
            <linearGradient id="painGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6366F1" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#818CF8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#C084FC" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <motion.path
            d="M 10 20 Q 40 5, 80 20 T 150 20"
            fill="none"
            stroke="url(#painGrad)"
            strokeWidth="2.5"
            animate={{
              d: isHovered
                ? [
                    'M 10 20 Q 40 2, 80 20 T 150 20',
                    'M 10 20 Q 40 38, 80 20 T 150 20',
                    'M 10 20 Q 40 2, 80 20 T 150 20',
                  ]
                : 'M 10 20 Q 40 10, 80 20 T 150 20',
            }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <path
            d="M 10 20 Q 40 30, 80 20 T 150 20"
            fill="none"
            stroke="#6366F1"
            strokeOpacity="0.3"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        </svg>
        <motion.div
          animate={{ scale: isHovered ? [1, 1.3, 1] : 1 }}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{ position: 'absolute', width: 14, height: 14, borderRadius: '50%', background: 'rgba(99, 102, 241, 0.3)', border: '1px solid rgba(129, 140, 248, 0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#818CF8', boxShadow: '0 0 8px #818CF8' }} />
        </motion.div>
      </div>
    );
  }

  if (type === 'hydration') {
    // 3D Fluid Morphing Water Droplet
    return (
      <div style={{ position: 'relative', display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
        <motion.div
          animate={{ y: [-3, -12, -3], opacity: [0.3, 0.9, 0.3] }}
          transition={{ duration: 2.5, repeat: Infinity }}
          style={{ position: 'absolute', top: 6, left: 16, width: 4, height: 4, borderRadius: '50%', background: '#38BDF8', boxShadow: '0 0 6px #38BDF8' }}
        />
        <motion.div
          animate={{
            borderRadius: isHovered
              ? ['40% 60% 70% 30% / 40% 50% 60% 50%', '60% 40% 30% 70% / 50% 30% 70% 40%', '40% 60% 70% 30% / 40% 50% 60% 50%']
              : '50% 50% 50% 50% / 60% 60% 40% 40%',
            y: [-2, 2, -2],
            scale: isHovered ? 1.15 : 1,
          }}
          transition={{ borderRadius: { duration: 4, repeat: Infinity, ease: 'easeInOut' }, y: { duration: 3, repeat: Infinity, ease: 'easeInOut' }, scale: { duration: 0.3 } }}
          style={{ width: 32, height: 32, border: '1px solid rgba(56, 189, 248, 0.6)', background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.4), rgba(56, 189, 248, 0.3))', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 15px rgba(6, 182, 212, 0.4)' }}
        >
          <Droplets style={{ width: 14, height: 14, color: '#38BDF8' }} />
        </motion.div>
      </div>
    );
  }

  // type === 'focus' — Geometric Target Aperture Sphere
  return (
    <div style={{ position: 'relative', display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
      <motion.div
        animate={{ scale: isHovered ? [1, 1.2, 1] : 1, rotate: 180 }}
        transition={{ scale: { duration: 2, repeat: Infinity }, rotate: { duration: 20, repeat: Infinity, ease: 'linear' } }}
        style={{ position: 'absolute', width: 44, height: 44, borderRadius: '50%', border: '1px solid rgba(245, 158, 11, 0.4)', borderTopColor: '#F59E0B' }}
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
        style={{ position: 'absolute', width: 30, height: 30, borderRadius: '50%', border: '1px dashed rgba(245, 158, 11, 0.3)' }}
      />
      <motion.div
        animate={{ y: [-2, 2, -2], scale: isHovered ? 1.1 : 1 }}
        transition={{ y: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }, scale: { duration: 0.3 } }}
        style={{ width: 22, height: 22, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.4), rgba(217, 119, 6, 0.4))', border: '1px solid rgba(245, 158, 11, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 12px rgba(245, 158, 11, 0.4)' }}
      >
        <Target style={{ width: 12, height: 12, color: '#F59E0B' }} />
      </motion.div>
    </div>
  );
}

// ── Main Drop-in Section Container ──────────────────────────────────────────
export function EmptyStateKpiGrid({
  onLogBreak,
  onStartAssessment,
  onLogHydration,
  onBeginFocus,
  className = '',
}: EmptyStateKpiGridProps) {
  const cards: EmptyKpiCardData[] = [
    {
      id: 'breaks-empty',
      badge: 'Rest Telemetry',
      title: 'No Rest Recorded',
      subtext: 'Take your first break today to replenish focus.',
      ctaText: 'Log a Quick Break',
      accentColor: '#10B981',
      glowColor: 'rgba(16, 185, 129, 0.15)',
      icon: <Play style={{ width: 12, height: 12 }} />,
      type: 'breaks',
      onAction: onLogBreak,
    },
    {
      id: 'pain-empty',
      badge: 'Body Analytics',
      title: 'No Pain Telemetry',
      subtext: 'Check in body comfort level.',
      ctaText: 'Start Assessment',
      accentColor: '#6366F1',
      glowColor: 'rgba(99, 102, 241, 0.15)',
      icon: <Activity style={{ width: 12, height: 12 }} />,
      type: 'pain',
      onAction: onStartAssessment,
    },
    {
      id: 'hydration-empty',
      badge: 'Vital Intake',
      title: 'Hydration Inactive',
      subtext: 'Track fluid intake for mental acuity.',
      ctaText: 'Log Water Intake',
      accentColor: '#06B6D4',
      glowColor: 'rgba(6, 182, 212, 0.15)',
      icon: <Droplets style={{ width: 12, height: 12 }} />,
      type: 'hydration',
      onAction: onLogHydration,
    },
    {
      id: 'focus-empty',
      badge: 'Cognitive Mode',
      title: 'Focus Offline',
      subtext: 'Start a deep-work session to score focus.',
      ctaText: 'Begin Focus Session',
      accentColor: '#F59E0B',
      glowColor: 'rgba(245, 158, 11, 0.15)',
      icon: <Target style={{ width: 12, height: 12 }} />,
      type: 'focus',
      onAction: onBeginFocus,
    },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, width: '100%' }} className={className}>
      {cards.map((card) => (
        <KpiEmptyCard key={card.id} card={card} onAction={card.onAction} />
      ))}
    </div>
  );
}

export default EmptyStateKpiGrid;
