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

  // Smooth springs for 3D tilt angles (up to 12 degrees)
  const tiltX = useSpring(useTransform(mouseY, [0, 1], [10, -10]), { stiffness: 300, damping: 25 });
  const tiltY = useSpring(useTransform(mouseX, [0, 1], [-10, 10]), { stiffness: 300, damping: 25 });

  // Spotlight position in percentage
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
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX: tiltX,
        rotateY: tiltY,
        transformStyle: 'preserve-3d',
        perspective: 1000,
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0F1118] p-3.5 backdrop-blur-xl transition-colors duration-300 hover:border-white/20 hover:bg-[#161924] shadow-xl h-[200px] w-full box-border"
    >
      {/* ── Dynamic Mouse Spotlight Glow ── */}
      <motion.div
        className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(220px circle at ${spotlightX.get()} ${spotlightY.get()}, ${card.glowColor}, transparent 80%)`,
        }}
      />

      {/* ── Ambient Background Mesh Glow ── */}
      <div
        className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl opacity-20 transition-opacity duration-500 group-hover:opacity-40"
        style={{ background: card.accentColor }}
      />

      {/* ── Card Header ── */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div
            className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-white/5 backdrop-blur-md transition-transform duration-300 group-hover:scale-110"
            style={{ color: card.accentColor }}
          >
            {card.icon}
          </div>
          <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            {card.badge}
          </span>
        </div>
        <span className="flex h-1.5 w-1.5 rounded-full bg-slate-600/60 ring-2 ring-slate-800/40 group-hover:bg-emerald-400 group-hover:ring-emerald-500/20 transition-all duration-300" />
      </div>

      {/* ── 3D Object Visual Canvas ── */}
      <div className="relative z-10 my-1 flex h-14 w-full items-center justify-center overflow-hidden rounded-lg border border-white/5 bg-black/30 backdrop-blur-sm">
        <Visual3DObject type={card.type} isHovered={isHovered} accentColor={card.accentColor} />
      </div>

      {/* ── Card Content ── */}
      <div className="relative z-10 flex flex-col gap-0.5">
        <h3 className="text-xs font-bold tracking-tight text-white group-hover:text-slate-100 transition-colors">
          {card.title}
        </h3>
        <p className="text-[10px] leading-tight text-slate-400 line-clamp-1">
          {card.subtext}
        </p>
      </div>

      {/* ── Action CTA Button ── */}
      <div className="relative z-10 mt-1">
        <button
          onClick={onAction}
          className="relative flex w-full items-center justify-center gap-1.5 overflow-hidden rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-all duration-300 hover:border-white/20 hover:bg-white/10 active:scale-[0.98]"
        >
          {/* Shimmer Sheen */}
          <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
          <span>{card.ctaText}</span>
          <ArrowUpRight className="h-3 w-3 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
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
      <div className="relative flex h-full w-full items-center justify-center">
        {/* Outer Rotating Ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
          className="absolute h-20 w-20 rounded-full border border-dashed border-emerald-500/30"
        />
        {/* Inner Counter Ring */}
        <motion.div
          animate={{ rotate: -360, scale: isHovered ? 1.15 : 1 }}
          transition={{ rotate: { duration: 10, repeat: Infinity, ease: 'linear' }, scale: { duration: 0.3 } }}
          className="absolute h-14 w-14 rounded-full border border-emerald-400/40"
          style={{ boxShadow: isHovered ? '0 0 20px rgba(16, 185, 129, 0.3)' : 'none' }}
        />
        {/* Central Floating Hourglass Core */}
        <motion.div
          animate={{ y: [-4, 4, -4], rotateY: isHovered ? 180 : 0 }}
          transition={{ y: { duration: 3, repeat: Infinity, ease: 'easeInOut' }, rotateY: { duration: 0.8 } }}
          className="relative flex items-center justify-center"
        >
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-400/20 to-teal-600/30 backdrop-blur-md flex items-center justify-center border border-emerald-400/40 shadow-lg">
            <Sparkles className="h-4 w-4 text-emerald-400 animate-pulse" />
          </div>
        </motion.div>
      </div>
    );
  }

  if (type === 'pain') {
    // 3D Tension Wave Mesh & Body Contour
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        {/* Pulsing Acoustic Tension Mesh */}
        <svg className="h-24 w-full px-4 overflow-visible" viewBox="0 0 200 80">
          <defs>
            <linearGradient id="painGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6366F1" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#818CF8" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#C084FC" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <motion.path
            d="M 10 40 Q 50 10, 100 40 T 190 40"
            fill="none"
            stroke="url(#painGrad)"
            strokeWidth="3"
            animate={{
              d: isHovered
                ? [
                    'M 10 40 Q 50 5, 100 40 T 190 40',
                    'M 10 40 Q 50 75, 100 40 T 190 40',
                    'M 10 40 Q 50 5, 100 40 T 190 40',
                  ]
                : 'M 10 40 Q 50 20, 100 40 T 190 40',
            }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M 10 40 Q 50 60, 100 40 T 190 40"
            fill="none"
            stroke="#6366F1"
            strokeOpacity="0.3"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        </svg>
        {/* Central Pulse Node */}
        <motion.div
          animate={{ scale: isHovered ? [1, 1.3, 1] : 1 }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="absolute h-5 w-5 rounded-full bg-indigo-500/30 border border-indigo-400/60 backdrop-blur-md flex items-center justify-center"
        >
          <div className="h-2 w-2 rounded-full bg-indigo-400 shadow-[0_0_10px_#818CF8]" />
        </motion.div>
      </div>
    );
  }

  if (type === 'hydration') {
    // 3D Fluid Morphing Water Droplet
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        {/* Floating Particles */}
        <motion.div
          animate={{ y: [-6, -18, -6], opacity: [0.2, 0.8, 0.2] }}
          transition={{ duration: 3, repeat: Infinity }}
          className="absolute top-4 left-10 h-1.5 w-1.5 rounded-full bg-cyan-400/80 shadow-[0_0_8px_#38BDF8]"
        />
        <motion.div
          animate={{ y: [-4, -14, -4], opacity: [0.3, 0.9, 0.3] }}
          transition={{ duration: 2.4, repeat: Infinity, delay: 0.5 }}
          className="absolute bottom-4 right-10 h-2 w-2 rounded-full bg-cyan-300/80 shadow-[0_0_10px_#38BDF8]"
        />

        {/* Morphing Water Fluid Droplet */}
        <motion.div
          animate={{
            borderRadius: isHovered
              ? ['40% 60% 70% 30% / 40% 50% 60% 50%', '60% 40% 30% 70% / 50% 30% 70% 40%', '40% 60% 70% 30% / 40% 50% 60% 50%']
              : '50% 50% 50% 50% / 60% 60% 40% 40%',
            y: [-3, 3, -3],
            scale: isHovered ? 1.15 : 1,
          }}
          transition={{ borderRadius: { duration: 4, repeat: Infinity, ease: 'easeInOut' }, y: { duration: 3, repeat: Infinity, ease: 'easeInOut' }, scale: { duration: 0.3 } }}
          className="h-14 w-14 border border-cyan-300/50 bg-gradient-to-tr from-cyan-600/40 via-sky-400/30 to-teal-300/20 backdrop-blur-lg flex items-center justify-center shadow-[0_0_25px_rgba(6,182,212,0.35)]"
        >
          <Droplets className="h-6 w-6 text-cyan-300 filter drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
        </motion.div>
      </div>
    );
  }

  // type === 'focus' — Geometric Target Aperture Sphere
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      {/* Expanding Aperture Rings */}
      <motion.div
        animate={{ scale: isHovered ? [1, 1.25, 1] : 1, rotate: 180 }}
        transition={{ scale: { duration: 2, repeat: Infinity }, rotate: { duration: 20, repeat: Infinity, ease: 'linear' } }}
        className="absolute h-18 w-18 rounded-full border border-amber-500/30 border-t-amber-400/80"
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
        className="absolute h-12 w-12 rounded-full border border-dashed border-amber-400/40"
      />
      {/* Core Target Crosshair */}
      <motion.div
        animate={{ y: [-3, 3, -3], scale: isHovered ? 1.1 : 1 }}
        transition={{ y: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }, scale: { duration: 0.3 } }}
        className="h-9 w-9 rounded-full bg-gradient-to-br from-amber-500/30 to-orange-600/30 border border-amber-400/60 backdrop-blur-md flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.3)]"
      >
        <Target className="h-5 w-5 text-amber-400" />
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
      subtext: 'Take your first break today to replenish focus and lower mental strain.',
      ctaText: 'Log a Quick Break',
      accentColor: '#10B981',
      glowColor: 'rgba(16, 185, 129, 0.15)',
      icon: <Play className="h-4 w-4" />,
      type: 'breaks',
      onAction: onLogBreak,
    },
    {
      id: 'pain-empty',
      badge: 'Body Analytics',
      title: 'No Pain Telemetry',
      subtext: 'Complete a 30-second body check-in to start tracking comfort levels.',
      ctaText: 'Start Assessment',
      accentColor: '#6366F1',
      glowColor: 'rgba(99, 102, 241, 0.15)',
      icon: <Activity className="h-4 w-4" />,
      type: 'pain',
      onAction: onStartAssessment,
    },
    {
      id: 'hydration-empty',
      badge: 'Vital Intake',
      title: 'Hydration Inactive',
      subtext: 'Track fluid intake to keep physical resilience and mental acuity high.',
      ctaText: 'Log Water Intake',
      accentColor: '#06B6D4',
      glowColor: 'rgba(6, 182, 212, 0.15)',
      icon: <Droplets className="h-4 w-4" />,
      type: 'hydration',
      onAction: onLogHydration,
    },
    {
      id: 'focus-empty',
      badge: 'Cognitive Mode',
      title: 'Focus Metric Offline',
      subtext: 'Start a deep-work timer or sync your calendar to generate focus scores.',
      ctaText: 'Begin Focus Session',
      accentColor: '#F59E0B',
      glowColor: 'rgba(245, 158, 11, 0.15)',
      icon: <Target className="h-4 w-4" />,
      type: 'focus',
      onAction: onBeginFocus,
    },
  ];

  return (
    <section className={`w-full py-4 ${className}`}>
      {/* Section Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Wellness Metrics • Pending Initialization
          </h2>
        </div>
        <span className="text-[11px] font-mono text-slate-500">4 Inactive Sensors</span>
      </div>

      {/* 4 Card Responsive Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <KpiEmptyCard key={card.id} card={card} onAction={card.onAction} />
        ))}
      </div>
    </section>
  );
}

export default EmptyStateKpiGrid;
