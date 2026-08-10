import React, { useMemo, useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, animate as fmAnimate, useInView } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import { useScheduleSettings } from '../../hooks/useScheduleSettings';
import { useDashboard } from '../../hooks/useDashboard';
import { SaveActionDock } from '../../components/SaveActionDock';
import { toast } from '../../components/ToastProvider';
import './Schedule.css';

/* ─── Section 3: Animated Notification Card ─── */
interface NotifCardProps {
  emoji: string;
  activeEmoji: string;
  name: string;
  freq: string;
  iconClass: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  emojiAnimation?: 'bounce' | 'blink' | 'splash' | 'breathe' | 'spin';
}

function AnimatedNotifCard({ emoji, activeEmoji, name, freq, iconClass, enabled, onToggle, emojiAnimation = 'bounce' }: NotifCardProps) {
  const [hovered, setHovered] = useState(false);

  const emojiVariants: Record<string, object> = {
    bounce: {
      animate: { y: [0, -6, 0, -3, 0] },
      transition: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
    },
    blink: {
      animate: { scaleY: [1, 0.1, 1, 0.1, 1] },
      transition: { duration: 2, repeat: Infinity, ease: 'easeInOut', times: [0, 0.42, 0.5, 0.92, 1] },
    },
    splash: {
      animate: { scale: [1, 1.3, 0.9, 1.1, 1], rotate: [0, -8, 8, -4, 0] },
      transition: { duration: 0.7, ease: [0.25, 1, 0.5, 1] },
    },
    breathe: {
      animate: { scale: [1, 1.18, 1], rotate: [0, 3, 0] },
      transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
    },
    spin: {
      animate: { rotate: [0, 360] },
      transition: { duration: 1.2, repeat: Infinity, ease: 'linear' },
    },
  };

  const ev = emojiVariants[emojiAnimation];

  /* 3 particle spans when hovered+enabled */
  const particles = ['💦', '✨', '⚡'];

  return (
    <motion.div
      className={`notif-card fm-notif-card ${enabled ? 'enabled' : ''}`}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileHover={{
        y: -3,
        scale: 1.015,
        boxShadow: enabled
          ? '0 0 24px rgba(var(--accent-rgb, 200, 241, 53), 0.12), 0 8px 24px rgba(0,0,0,0.15)'
          : '0 8px 24px rgba(0,0,0,0.08)',
        transition: { duration: 0.22, ease: [0.25, 1, 0.5, 1] },
      }}
      whileTap={{ scale: 0.985 }}
      style={{ position: 'relative', overflow: 'hidden' }}
    >
      {/* Volt-green left border reveal */}
      <motion.div
        className="notif-border-reveal"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: hovered ? 1 : 0 }}
        transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
        style={{ transformOrigin: 'top' }}
      />

      {/* Emoji icon with active animation */}
      <div className={`notif-icon ${iconClass}`} style={{ position: 'relative', overflow: 'visible' }}>
        <motion.span
          key={enabled ? 'active' : 'idle'}
          style={{ display: 'inline-block', fontSize: '1.1rem', willChange: 'transform' }}
          {...(enabled ? { animate: (ev as any).animate, transition: (ev as any).transition } : {})}
        >
          {enabled ? activeEmoji : emoji}
        </motion.span>

        {/* Micro-particle burst when toggled ON */}
        <AnimatePresence>
          {enabled && hovered && (emojiAnimation === 'splash' || emojiAnimation === 'bounce') && particles.slice(0, 3).map((p, i) => (
            <motion.span
              key={`p-${i}`}
              initial={{ opacity: 1, x: 0, y: 0, scale: 0.5 }}
              animate={{
                opacity: 0,
                x: (i - 1) * 18,
                y: -20 - i * 6,
                scale: 1,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, delay: i * 0.08, ease: [0.25, 1, 0.5, 1] }}
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                fontSize: '0.65rem',
                pointerEvents: 'none',
                zIndex: 10,
              }}
            >
              {p}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      <div className="notif-body">
        <motion.div
          className="notif-name"
          animate={{ x: hovered ? 2 : 0, color: hovered && enabled ? '#EDEEF3' : '' }}
          transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
        >
          {name}
        </motion.div>
        <motion.div
          className="notif-freq"
          animate={{ color: hovered && enabled ? 'rgba(var(--accent-rgb, 200, 241, 53), 0.7)' : '' }}
          transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
        >
          {freq}
        </motion.div>
      </div>

      <label className="toggle" onClick={e => e.stopPropagation()}>
        <input type="checkbox" checked={enabled} onChange={e => onToggle(e.target.checked)} />
        <span className="toggle-slider"></span>
      </label>
    </motion.div>
  );
}

/* ─── Section 6: Animated Stat Card with counter roll ─── */
interface StatCardProps {
  label: string;
  value: number;
  goal: number;
  goalLabel?: string;
  iconNode: React.ReactNode;
  particleColor?: string;
  isStreak?: boolean;
}

function AnimatedStatCard({ label, value, goal, goalLabel, iconNode, particleColor = 'rgba(var(--accent-rgb, 200, 241, 53), 0.7)', isStreak }: StatCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => String(Math.round(v)).padStart(2, '0'));
  const circumference = 113.1;
  const progress = Math.min(1, value / goal);

  useEffect(() => {
    if (inView) {
      const ctrl = fmAnimate(count, value, { duration: 1.1, ease: [0.25, 1, 0.5, 1] });
      return () => ctrl.stop();
    }
  }, [inView, value]);

  const sparks = isStreak && value >= 5 ? ['s1', 's2', 's3'] : [];

  return (
    <motion.div
      ref={ref}
      className="wh-summary-card fm-stat-card"
      initial={{ opacity: 0, y: 18 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1] }}
      whileHover={{
        y: -4,
        scale: 1.03,
        boxShadow: `0 0 28px ${particleColor.replace('0.7', '0.18')}, 0 8px 24px rgba(0,0,0,0.4)`,
        borderColor: particleColor.replace('0.7', '0.45'),
        transition: { duration: 0.22, ease: [0.25, 1, 0.5, 1] },
      }}
    >
      <div className="wh-summary-label">{label}</div>
      <motion.div className="wh-summary-value">{rounded}</motion.div>
      <div className="wh-summary-goal">{goalLabel || `/${goal} GOAL`}</div>
      <div className={`wh-summary-icon-wrap${isStreak ? ' streak-wrap' : ''}`}>
        {isStreak && sparks.length > 0 && (
          <div className="flame-particles">
            {sparks.map(s => <span key={s} className={`spark ${s}`}></span>)}
          </div>
        )}
        {iconNode}
        {!isStreak && (
          <svg className="wh-progress-svg" viewBox="0 0 48 48" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            <circle className="wh-progress-bg" cx="24" cy="24" r="18" />
            <motion.circle
              className="wh-progress-bar"
              cx="24" cy="24" r="18"
              initial={{ strokeDashoffset: circumference }}
              animate={inView ? { strokeDashoffset: circumference - progress * circumference } : {}}
              transition={{ duration: 1.2, ease: [0.25, 1, 0.5, 1], delay: 0.2 }}
            />
          </svg>
        )}
      </div>
    </motion.div>
  );
}
/* ─────────────────────────────────────────────────────────────────────────
   BreakIntervalSection — Premium Elecctro/NetEase UI skin
   All logic props passed in; zero internal state added.
───────────────────────────────────────────────────────────────────────── */
interface BreakIntervalSectionProps {
  value: number;
  onValueChange: (v: number) => void;
  allowSnooze: boolean;
  onAllowSnoozeChange: (v: boolean) => void;
  snoozeMin: number;
  onSnoozeModeChange: (v: number) => void;
  snoozeMax: number;
  onSnoozeMaxChange: (v: number) => void;
  handleMouseMove: (e: React.MouseEvent<any>) => void;
}

const PRESETS: { min: number; label: string; sub: string; emojiLeft: string; emojiRight: string; emojiAnim: string; glowColor: string }[] = [
  { min: 20, label: 'Every 20 min', sub: 'Intense prompts', emojiLeft: '🏃‍♂️', emojiRight: '🏃‍♀️', emojiAnim: 'run', glowColor: 'rgba(200,241,53,0.25)' },
  { min: 30, label: 'Every 30 min', sub: 'Recommended 👍', emojiLeft: '', emojiRight: '👍', emojiAnim: 'bounce', glowColor: 'rgba(200,241,53,0.25)' },
  { min: 45, label: 'Every 45 min', sub: 'Default ✅', emojiLeft: '', emojiRight: '✅', emojiAnim: 'scale', glowColor: 'rgba(200,241,53,0.25)' },
  { min: 60, label: 'Every 60 min', sub: 'Light mode 💡', emojiLeft: '💡', emojiRight: '💡', emojiAnim: 'pulse', glowColor: 'rgba(255,220,0,0.35)' },
  { min: 90, label: 'Every 90 min', sub: 'Minimal ✨', emojiLeft: '', emojiRight: '⭐', emojiAnim: 'spin360', glowColor: 'rgba(200,241,53,0.25)' },
];

function PresetChip({
  preset,
  isActive,
  onClick,
}: {
  preset: typeof PRESETS[0];
  isActive: boolean;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [ripple, setRipple] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  const handleClick = () => {
    setRipple(true);
    setTimeout(() => setRipple(false), 600);
    onClick();
  };

  // Magnetic pull effect
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const onMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 60) {
      mx.set(dx * 0.22);
      my.set(dy * 0.22);
    }
  };

  const onMouseLeave = () => {
    setHovered(false);
    mx.set(0);
    my.set(0);
  };

  // Per-preset emoji animation variants
  const emojiVariants: Record<string, { animate: any; transition: any }> = {
    run: { animate: { x: hovered ? [0, 4, -2, 4, 0] : 0 }, transition: { duration: 0.5, repeat: hovered ? Infinity : 0 } },
    bounce: { animate: { y: hovered ? [0, -7, 0, -4, 0] : 0 }, transition: { duration: 0.7, repeat: hovered ? Infinity : 0, ease: 'easeInOut' } },
    scale: { animate: { scale: hovered ? [1, 1.3, 1] : 1 }, transition: { duration: 0.5, repeat: hovered ? Infinity : 0 } },
    pulse: { animate: { opacity: isActive ? [1, 0.5, 1] : 1 }, transition: { duration: 1.2, repeat: isActive ? Infinity : 0 } },
    spin360: { animate: { rotateY: hovered ? 360 : 0 }, transition: { duration: 0.6, ease: 'easeInOut' } },
    vibrate: { animate: { rotate: hovered ? [-2, 2, -1, 1, 0] : 0 }, transition: { duration: 0.35, repeat: hovered ? Infinity : 0 } },
  };

  const ev = emojiVariants[preset.emojiAnim] ?? emojiVariants.bounce;

  return (
    <motion.button
      ref={ref}
      className={`bi-preset-chip ${isActive ? 'active' : ''}`}
      style={{
        x: mx,
        y: my,
        position: 'relative',
        overflow: 'hidden',
        border: isActive && preset.min === 60 ? `1px solid ${preset.glowColor}` : undefined,
        boxShadow: isActive && preset.min === 60 ? `0 0 18px ${preset.glowColor}, 0 0 36px rgba(255,220,0,0.12)` : undefined,
        willChange: 'transform, filter',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={onMouseLeave}
      onMouseMove={onMouseMove}
      onClick={handleClick}
      whileTap={{ scale: 0.96 }}
      animate={{
        scale: hovered ? 1.04 : 1,
        y: hovered ? -3 : 0,
      }}
      transition={{ type: 'spring', stiffness: 300, damping: 18 }}
      id={`bi-preset-${preset.min}`}
    >
      {/* Surge ripple on click */}
      <AnimatePresence>
        {ripple && (
          <motion.span
            className="bi-ripple"
            initial={{ scaleX: 0, opacity: 0.7 }}
            animate={{ scaleX: 1.6, opacity: 0 }}
            exit={{}}
            transition={{ duration: 0.55, ease: [0.175, 0.885, 0.32, 1.275] }}
          />
        )}
      </AnimatePresence>

      {/* Pulsing glow ring on active 60-min */}
      {isActive && preset.min === 60 && (
        <span className="bi-pulse-glow" />
      )}

      <span className="bi-chip-inner">
        {preset.emojiLeft && (
          <motion.span className="bi-chip-emoji" animate={ev.animate} transition={ev.transition}>
            {preset.emojiLeft}
          </motion.span>
        )}
        <span className="bi-chip-text">
          <span className="bi-chip-name">{preset.label}</span>
          <span className="bi-chip-sub">{preset.sub}</span>
        </span>
        {preset.emojiRight && (
          <motion.span className="bi-chip-emoji" animate={ev.animate} transition={ev.transition}>
            {preset.emojiRight}
          </motion.span>
        )}
      </span>
    </motion.button>
  );
}

function BreakIntervalSection({
  value,
  onValueChange,
  allowSnooze,
  onAllowSnoozeChange,
  snoozeMin,
  onSnoozeModeChange,
  snoozeMax,
  onSnoozeMaxChange,
  handleMouseMove,
}: BreakIntervalSectionProps) {
  // Kinetic counter — animates the displayed number when value changes
  const displayVal = useMotionValue(value);
  const rounded = useTransform(displayVal, (v) => Math.round(v));
  const [displayNumber, setDisplayNumber] = useState(value);

  useEffect(() => {
    const controls = fmAnimate(displayVal, value, {
      duration: 0.35,
      ease: [0.175, 0.885, 0.32, 1.275],
    });
    const unsub = rounded.on('change', (v) => setDisplayNumber(Math.round(v)));
    return () => { controls.stop(); unsub(); };
  }, [value]);

  const pct = ((value - 20) / (90 - 20)) * 100;

  // Tick markers along the slider track
  const ticks = [20, 30, 40, 50, 60, 75, 90];

  return (
    <div
      className="scard animate-stagger bi-card"
      style={{ animationDelay: '120ms' } as React.CSSProperties}
      onMouseMove={handleMouseMove}
    >
      <div className="scard-head">
        <div>
          <div className="scard-title">
            <motion.span
              className="scard-icon"
              whileHover={{ filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.4))' }}
              transition={{ duration: 0.2 }}
            >
              ☕
            </motion.span>{' '}
            Break Interval
          </div>
          <div className="scard-sub">How often MicroMove nudges you to move</div>
        </div>

        {/* Digital readout — top right */}
        <div className="bi-readout">
          <AnimatePresence mode="popLayout">
            <motion.span
              key={displayNumber}
              className="bi-readout-num"
              initial={{ y: -14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 14, opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.175, 0.885, 0.32, 1.275] }}
            >
              {displayNumber}
            </motion.span>
          </AnimatePresence>
          <span className="bi-readout-unit">minutes</span>
        </div>
      </div>

      <div className="scard-body">
        {/* ── Liquid Neon Slider ── */}
        <div className="bi-slider-wrap">
          <div className="bi-slider-track-container">
            {/* Background rail */}
            <div className="bi-rail" />

            {/* Filled neon track with liquid wave ripples */}
            <div
              className="bi-fill"
              style={{ width: `${pct}%` }}
            >
              {/* Dual-layered SVG wave to simulate shifting liquid light */}
              <div className="bi-wave-container">
                <svg className="bi-wave-svg wave1" viewBox="0 0 200 20" preserveAspectRatio="none">
                  <path d="M 0 10 Q 25 4, 50 10 T 100 10 T 150 10 T 200 10 L 200 20 L 0 20 Z" fill="rgba(239, 68, 68, 0.35)" />
                </svg>
                <svg className="bi-wave-svg wave2" viewBox="0 0 200 20" preserveAspectRatio="none">
                  <path d="M 0 10 Q 25 16, 50 10 T 100 10 T 150 10 T 200 10 L 200 20 L 0 20 Z" fill="rgba(239, 68, 68, 0.2)" />
                </svg>
              </div>
            </div>

            {/* Multi-layered radiant thumb with spring physics */}
            <motion.div
              className="bi-thumb"
              style={{ left: `${pct}%` }}
              whileHover="hover"
              whileTap="active"
              initial="default"
              id="bi-thumb-handle"
            >
              <motion.span
                className="bi-thumb-core"
                variants={{
                  default: { scale: 1 },
                  hover: { scale: 1.1 },
                  active: { scale: 1.15 }
                }}
                transition={{ type: 'spring', stiffness: 250, damping: 12 }}
              />
              <motion.span
                className="bi-thumb-ring"
                variants={{
                  default: { scale: 1 },
                  hover: { scale: 1.2 },
                  active: { scale: 1.25 }
                }}
                transition={{ type: 'spring', stiffness: 250, damping: 12 }}
              />
              <motion.span
                className="bi-thumb-glow"
                variants={{
                  default: { scale: 1, opacity: 0.3 },
                  hover: { scale: 1.35, opacity: 0.55 },
                  active: { scale: 1.45, opacity: 0.7 }
                }}
                transition={{ type: 'spring', stiffness: 250, damping: 12 }}
              />
              <span className="bi-thumb-aura" />
            </motion.div>

            {/* Transparent native input on top for drag interaction */}
            <input
              type="range"
              min="20"
              max="90"
              value={value}
              onChange={(e) => onValueChange(Number(e.target.value))}
              className="bi-native-input"
              style={{ '--pct': `${pct}%` } as any}
              id="break-interval-slider"
            />
          </div>

          {/* 📏 Inch-scale Timeline Ruler Ticks */}
          <div className="bi-ruler">
            {Array.from({ length: 90 - 20 + 1 }, (_, index) => {
              const t = 20 + index;
              const tp = ((t - 20) / (90 - 20)) * 100;
              const isMajor = [20, 30, 40, 50, 60, 75, 90].includes(t);
              const isMedium = !isMajor && t % 5 === 0;
              const tickType = isMajor ? 'major' : isMedium ? 'medium' : 'minor';
              const isActive = t <= value;

              return (
                <div
                  key={t}
                  className={`bi-ruler-tick ${tickType} ${isActive ? 'active' : ''}`}
                  style={{ left: `${tp}%`, cursor: 'pointer' }}
                  onClick={() => onValueChange(t)}
                  title={`Set interval to ${t} min`}
                />
              );
            })}
          </div>

          {/* Milestone labels */}
          <div className="bi-ticks">
            {ticks.map((t) => {
              const tp = ((t - 20) / (90 - 20)) * 100;
              const isActive = t === value;
              return (
                <span
                  key={t}
                  className={`bi-tick-label ${isActive ? 'active' : ''}`}
                  style={{ left: `${tp}%`, cursor: 'pointer' }}
                  onClick={() => onValueChange(t)}
                  title={`Set interval to ${t} min`}
                >
                  {t} min
                </span>
              );
            })}
          </div>
        </div>

        {/* ── Quick Presets ── */}
        <div className="bi-presets-header">
          <span className="row-label">QUICK PRESETS</span>
          <span className="bi-rocket">🚀</span>
        </div>

        <div className="bi-preset-row">
          {PRESETS.map((preset) => (
            <PresetChip
              key={preset.min}
              preset={preset}
              isActive={value === preset.min}
              onClick={() => onValueChange(preset.min)}
            />
          ))}
          {/* Custom chip */}
          <motion.button
            type="button"
            className={`bi-preset-chip ${![20, 30, 45, 60, 90].includes(value) ? 'active' : ''}`}
            id="bi-preset-custom"
            onClick={() => onValueChange(value)}
            whileTap={{ scale: 0.95 }}
            whileHover={{ scale: 1.04, y: -3 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
          >
            <span className="bi-chip-inner">
              <motion.span
                className="bi-chip-emoji"
                whileHover={{ rotate: [-1, 1, -1, 0] }}
                transition={{ duration: 0.3, repeat: Infinity }}
              >🛠️</motion.span>
              <span className="bi-chip-text">
                <span className="bi-chip-name">Custom</span>
                <span className="bi-chip-sub">Set manually ✨</span>
              </span>
              <motion.span
                className="bi-chip-emoji"
                whileHover={{ rotate: [1, -1, 1, 0] }}
                transition={{ duration: 0.3, repeat: Infinity }}
              >🛠️</motion.span>
            </span>
          </motion.button>
        </div>

        {/* ── Snooze Options (unchanged functional layout) ── */}
        <div className="row-label" style={{ marginTop: 22 }}>Snooze options</div>
        <div className="toggle-wrap">
          <div className="toggle-left">
            <div className="toggle-label">Allow snoozing</div>
            <div className="toggle-desc">Let yourself delay a break when in the middle of a thought</div>
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={allowSnooze}
              onChange={(e) => onAllowSnoozeChange(e.target.checked)}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>
        <div className="snooze-row">
          <span style={{ fontSize: '.72rem', color: 'var(--muted)' }}>Snooze by:</span>
          {[5, 10, 15].map((min) => (
            <button
              key={min}
              className={`snooze-chip ${snoozeMin === min ? 'active' : ''}`}
              onClick={() => onSnoozeModeChange(min)}
            >
              {min} min
            </button>
          ))}
        </div>
        <div className="toggle-wrap" style={{ marginTop: 6 }}>
          <div className="toggle-left">
            <div className="toggle-label">Max snoozes per break</div>
            <div className="toggle-desc">After limit reached, the break fires anyway</div>
          </div>
          <div className="pill-row">
            {[1, 2, 3, 99].map((num) => (
              <button
                key={num}
                className={`pill ${snoozeMax === num ? 'active' : ''}`}
                onClick={() => onSnoozeMaxChange(num)}
              >
                {num === 99 ? '∞' : `${num}×`}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


export default function Schedule() {
  const queryClient = useQueryClient();
  const [schedulePage, setSchedulePage] = useState(0);

  const {
    local,
    isDirty,
    isLoading,
    error,
    updateField,
    updatePref,
    save,
    reset,
    resetToDefaults,
    isSaving
  } = useScheduleSettings();

  React.useEffect(() => {
    const handleResetDefaults = () => {
      resetToDefaults();
    };
    window.addEventListener('trigger-reset-defaults', handleResetDefaults);
    return () => {
      window.removeEventListener('trigger-reset-defaults', handleResetDefaults);
    };
  }, [resetToDefaults]);

  const previewDate = useMemo(() => {
    return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
  };

  const { data: dashboardData } = useDashboard();

  const { previewItems, previewSummary, workHoursFormatted } = useMemo(() => {
    if (!local) return { previewItems: [], previewSummary: { ex: 0, hyd: 0, eye: 0, skipped: 0 }, workHoursFormatted: '0.0' };

    const startVal = local.work_start || '09:00';
    const endVal = local.work_end || '18:00';
    const [sh, sm] = startVal.split(':').map(Number);
    const [eh, em] = endVal.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;

    // If database-backed schedule exists, map it!
    const dbSchedule = dashboardData?.today_schedule;
    if (dbSchedule && dbSchedule.length > 0) {
      const items = dbSchedule.map((s: any) => {
        // Parse time from s.time (e.g. "09:00 AM") — this value is already in the
        // user's local timezone as produced by the backend. Never use s.time_iso with
        // getHours() because that returns UTC hours, not local hours.
        let min = startMin;
        if (s.time) {
          const parts = s.time.match(/(\d+):(\d+)\s*(AM|PM)/i);
          if (parts) {
            let h = Number(parts[1]);
            const m = Number(parts[2]);
            const pm = parts[3].toUpperCase() === 'PM';
            if (pm && h < 12) h += 12;
            if (!pm && h === 12) h = 0;
            min = h * 60 + m;
          }
        }

        let type = 'ex';
        const nameLower = (s.exercise || '').toLowerCase();
        if (nameLower.includes('hydration') || nameLower.includes('water') || nameLower.includes('glass')) {
          type = 'hyd';
        } else if (nameLower.includes('eye') || nameLower.includes('20-20-20')) {
          type = 'eye';
        } else if (nameLower.includes('posture')) {
          type = 'pos';
        } else if (s.status === 'skipped') {
          type = 'dnd';
        }

        return {
          type,
          min,
          name: s.exercise || 'Movement Break',
          sub: s.status === 'completed' ? 'Completed break · 90s' : s.status === 'skipped' ? 'Skipped' : 'Scheduled break · 90s',
          status: s.status // Preserve DB status
        };
      });

      // Sort items by time
      items.sort((a: any, b: any) => a.min - b.min);

      const exCount = items.filter((i: any) => i.type === 'ex').length;
      const hydCount = items.filter((i: any) => i.type === 'hyd').length;
      const eyeCount = items.filter((i: any) => i.type === 'eye').length;
      const skipped = items.filter((i: any) => i.status === 'skipped').length;
      const workHours = ((endMin - startMin) / 60).toFixed(1);

      return {
        previewItems: items,
        previewSummary: { ex: exCount, hyd: hydCount, eye: eyeCount, skipped },
        workHoursFormatted: workHours
      };
    }

    // FALLBACK: Simulate client-side preview list if no DB schedule exists yet
    const interval = Number(local.break_interval_min) || 45;
    const items: Array<{ type: string, min: number, name: string, sub: string }> = [];

    if (local.notif_pos) items.push({ type: 'pos', min: startMin + 5, name: 'Posture Check', sub: 'Is your screen at eye level?' });
    if (local.notif_morn) items.push({ type: 'ex', min: startMin, name: 'Morning Warm-Up', sub: '3-min sequence · Neck + Back + Wrist' });

    const exerciseNames = ['Chin Tucks + Shoulder Rolls', 'Wrist Extensor Stretch', 'Seated Cat-Cow', 'Hip Flexor Lunge', 'Ankle Pumps + Calf Raises', 'Wall Angels', 'Glute Squeezes', '4-7-8 Deep Breathing', 'Seated Twist', 'Neck Side Stretch'];
    const dndStart = 11 * 60, dndEnd = 12 * 60; // 11 AM - 12 PM meeting

    let ei = 0;
    let t = startMin + interval;
    while (t < endMin) {
      const isDND = t >= dndStart && t <= dndEnd;
      if (local.notif_ex) {
        items.push({
          type: isDND ? 'dnd' : 'ex',
          min: t,
          name: isDND ? 'Skipped — Meeting detected' : exerciseNames[ei % exerciseNames.length],
          sub: isDND ? 'DND / Calendar block 11:00–12:00' : 'Exercise break · ~90 sec'
        });
      }
      ei++;
      t += interval;
    }

    if (local.notif_hyd) {
      let ht = startMin + 90;
      while (ht < endMin) { items.push({ type: 'hyd', min: ht, name: 'Hydration Reminder', sub: 'Drink a full glass of water 💧' }); ht += 90; }
    }

    if (local.notif_eye) {
      let et = startMin + 30;
      while (et < endMin) { items.push({ type: 'eye', min: et, name: 'Eye Break · 20-20-20', sub: 'Look 20ft away for 20 seconds 👁️' }); et += 30; }
    }

    if (local.notif_pos) items.push({ type: 'pos', min: startMin + Math.floor((endMin - startMin) * 0.6), name: 'Posture Check', sub: 'Feet flat? Back supported?' });
    if (local.notif_eod) items.push({ type: 'eod', min: endMin, name: 'End-of-Day Summary', sub: 'Breaks completed · streak · pain score' });

    items.sort((a, b) => a.min - b.min);

    const filtered: typeof items = [];
    let lastMin = -99;
    items.forEach(item => {
      if (item.min - lastMin >= 5) {
        filtered.push(item);
        lastMin = item.min;
      }
    });

    const exCount = filtered.filter(i => i.type === 'ex').length;
    const hydCount = filtered.filter(i => i.type === 'hyd').length;
    const eyeCount = filtered.filter(i => i.type === 'eye').length;
    const skipped = filtered.filter(i => i.type === 'dnd').length;
    const workHours = ((endMin - startMin) / 60).toFixed(1);

    return {
      previewItems: filtered,
      previewSummary: { ex: exCount, hyd: hydCount, eye: eyeCount, skipped },
      workHoursFormatted: workHours
    };
  }, [local, dashboardData]);

  const { workZoneStyle, timelineDots, hourLabels } = useMemo(() => {
    if (!local) return { workZoneStyle: { left: '0%', width: '0%' }, timelineDots: [], hourLabels: [] };

    const startVal = local.work_start || '09:00';
    const endVal = local.work_end || '18:00';
    const [sh, sm] = startVal.split(':').map(Number);
    const [eh, em] = endVal.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;

    const dayStart = 7 * 60, dayEnd = 19 * 60, span = dayEnd - dayStart;

    const wLeft = Math.max(0, ((startMin - dayStart) / span) * 100);
    const wWidth = Math.min(100 - wLeft, ((endMin - startMin) / span) * 100);
    const workZoneStyle = { left: `${wLeft}%`, width: `${wWidth}%` };

    const interval = Number(local.break_interval_min) || 45;
    const dndStart = 11 * 60, dndEnd = 12 * 60;

    const dots: Array<{ pct: number, isDnd: boolean, timeMin: number }> = [];
    let t = startMin + interval;
    while (t < endMin) {
      if (t >= dayStart && t <= dayEnd) {
        const pct = ((t - dayStart) / span) * 100;
        const isDnd = t >= dndStart && t <= dndEnd;
        dots.push({ pct, isDnd, timeMin: t });
      }
      t += interval;
    }

    const labels: Array<{ pct: number, label: string }> = [];
    for (let h = 7; h <= 19; h += 1) {
      const pct = ((h * 60 - dayStart) / span) * 100;
      const label = h >= 12 ? (h === 12 ? '12p' : `${h - 12}p`) : `${h}a`;
      labels.push({ pct, label });
    }

    return { workZoneStyle, timelineDots: dots, hourLabels: labels };
  }, [local]);

  const formatTime = (totalMin: number) => {
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  // Active days always live in preferences.active_days (server-side source of truth).
  // The recurrence_rules path was a dead code branch — API never populates it.
  const selectedDays = useMemo(() => {
    return local?.preferences?.active_days || [];
  }, [local]);

  const toggleDay = (day: string) => {
    if (!local) return;
    const active: string[] = local.preferences?.active_days || [];
    const updated = active.includes(day)
      ? active.filter((d: string) => d !== day)
      : [...active, day];
    updatePref('active_days', updated);
  };

  const formatTimeToShow = (timeStr: string) => {
    if (!timeStr) return '12:00 AM';
    const [hStr, mStr] = timeStr.split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  const currentMinutes = useMemo(() => {
    if (!local) return 540; // Default 9:00 AM (540 mins)
    const startVal = local.work_start || '09:00';
    const endVal = local.work_end || '18:00';
    const [sh, sm] = startVal.split(':').map(Number);
    const [eh, em] = endVal.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;

    const n = new Date();
    const realMins = n.getHours() * 60 + n.getMinutes();

    // If current time falls inside active work hours, return real minutes.
    // Otherwise, simulate a mid-day time (40% through work hours) for preview layout integrity.
    if (realMins >= startMin && realMins <= endMin) {
      return realMins;
    }
    return Math.floor(startMin + (endMin - startMin) * 0.4);
  }, [local]);

  const nearestDotIndex = useMemo(() => {
    let nearestIndex = -1;
    let minDiff = Infinity;
    timelineDots.forEach((dot, index) => {
      if (dot.timeMin !== undefined) {
        const diff = Math.abs(dot.timeMin - currentMinutes);
        if (diff < minDiff) {
          minDiff = diff;
          nearestIndex = index;
        }
      }
    });
    return nearestIndex;
  }, [timelineDots, currentMinutes]);

  const [activePicker, setActivePicker] = React.useState<'start' | 'end' | null>(null);

  const hoursList = useMemo(() => ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'], []);
  const minutesList = useMemo(() => {
    const list = [];
    for (let i = 0; i < 60; i++) {
      list.push(String(i).padStart(2, '0'));
    }
    return list;
  }, []);

  const currentReminderIndex = useMemo(() => {
    let nearestIndex = -1;
    let minDiff = Infinity;
    previewItems.forEach((item, index) => {
      if (item.type !== 'dnd') {
        const diff = Math.abs(item.min - currentMinutes);
        if (diff < minDiff) {
          minDiff = diff;
          nearestIndex = index;
        }
      }
    });
    return nearestIndex;
  }, [previewItems, currentMinutes]);

  const parseTimeStr = (timeStr: string) => {
    if (!timeStr) return { hour: '09', minute: '00', ampm: 'AM' };
    const [hStr, mStr] = timeStr.split(':');
    let h = Number(hStr);
    const m = Number(mStr);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    const hour = String(h).padStart(2, '0');
    const minute = String(m).padStart(2, '0');
    return { hour, minute, ampm };
  };

  const joinTimeStr = (hour: string, minute: string, ampm: string) => {
    let h = Number(hour);
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${minute}`;
  };

  const handleTimeSelect = (type: 'start' | 'end', part: 'hour' | 'minute' | 'ampm', value: string) => {
    const field = type === 'start' ? 'work_start' : 'work_end';
    const currentTimeStr = local[field] || (type === 'start' ? '09:00' : '18:00');
    const { hour, minute, ampm } = parseTimeStr(currentTimeStr);

    let newHour = hour;
    let newMinute = minute;
    let newAmpm = ampm;

    if (part === 'hour') newHour = value;
    if (part === 'minute') newMinute = value;
    if (part === 'ampm') newAmpm = value;

    const selectedTimeStr = joinTimeStr(newHour, newMinute, newAmpm);

    // Convert string times to minutes of the day to perform math/clamping
    const timeToMinutes = (tStr: string): number => {
      const [hStr, mStr] = tStr.split(':');
      return Number(hStr) * 60 + Number(mStr);
    };

    const minutesToTime = (mins: number): string => {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    };

    let selectedMins = timeToMinutes(selectedTimeStr);
    const minStartMins = 6 * 60;  // 6:00 AM = 360 mins
    const maxEndMins = 21 * 60;   // 9:00 PM = 1260 mins
    const minGap = 90;

    if (type === 'start') {
      // 1. Clamp starts between 6:00 AM and 9:00 PM - 20 min (8:40 PM)
      if (selectedMins < minStartMins) selectedMins = minStartMins;
      if (selectedMins > maxEndMins - minGap) selectedMins = maxEndMins - minGap;

      const finalStartStr = minutesToTime(selectedMins);
      updateField('work_start', finalStartStr);

      // 2. Adjust end time to maintain minimum 20 min gap if start gets too close
      const currentEndStr = local.work_end || '18:00';
      const endMins = timeToMinutes(currentEndStr);
      if (endMins - selectedMins < minGap) {
        updateField('work_end', minutesToTime(selectedMins + minGap));
      }
    } else {
      // 1. Clamp ends between 6:00 AM + 20 min (6:20 AM) and 9:00 PM
      if (selectedMins < minStartMins + minGap) selectedMins = minStartMins + minGap;
      if (selectedMins > maxEndMins) selectedMins = maxEndMins;

      const finalEndStr = minutesToTime(selectedMins);
      updateField('work_end', finalEndStr);

      // 2. Adjust start time to maintain minimum 20 min gap if end gets too close
      const currentStartStr = local.work_start || '09:00';
      const startMins = timeToMinutes(currentStartStr);
      if (selectedMins - startMins < minGap) {
        updateField('work_start', minutesToTime(selectedMins - minGap));
      }
    }
  };

  // Scroll active cells into view when picker opens
  React.useEffect(() => {
    if (activePicker) {
      const timer = setTimeout(() => {
        const activeCells = document.querySelectorAll('.wh-time-cell.active');
        activeCells.forEach(cell => {
          cell.scrollIntoView({ block: 'center', behavior: 'auto' });
        });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [activePicker, local]);

  // Click outside listener to hide the active picker
  React.useEffect(() => {
    if (!activePicker) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Close picker if click is outside wh-time-input-box
      if (!target.closest('.wh-time-input-box')) {
        setActivePicker(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => {
      document.removeEventListener('click', handleOutsideClick);
    };
  }, [activePicker]);

  const PREVIEW_PAGE_SIZE = 7;

  if (error) {
    return (
      <div className="sch-main" style={{ padding: '40px 20px', display: 'flex', justifyContent: 'center' }}>
        <div className="scard" style={{ maxWidth: '480px', textAlign: 'center', padding: '32px' }}>
          <div style={{ fontSize: '2rem', marginBottom: '12px' }}>⚠️</div>
          <h3 style={{ color: '#fff', marginBottom: '8px' }}>Failed to Load Schedule Settings</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: '20px' }}>
            We encountered a network issue while fetching your schedule preferences.
          </p>
          <button
            type="button"
            className="pill active"
            onClick={() => queryClient.invalidateQueries({ queryKey: ['scheduleSettings'] })}
            style={{ padding: '10px 24px', cursor: 'pointer' }}
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !local) {
    return (
      <div className="sch-main">
        <div className="sch-content">
          <div className="sch-left-col">
            {[1, 2, 3].map((n) => (
              <div key={n} className="scard" style={{ height: '180px', opacity: 0.5 }}>
                <div style={{ width: '40%', height: '20px', background: 'rgba(255,255,255,0.08)', borderRadius: '6px', marginBottom: '16px' }} />
                <div style={{ width: '80%', height: '14px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', marginBottom: '12px' }} />
                <div style={{ width: '60%', height: '14px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px' }} />
              </div>
            ))}
          </div>
          <div style={{ flex: 1, minWidth: '320px' }}>
            <div className="scard" style={{ height: '520px', opacity: 0.5 }}>
              <div style={{ width: '50%', height: '24px', background: 'rgba(255,255,255,0.08)', borderRadius: '6px', marginBottom: '24px' }} />
              {[1, 2, 3, 4, 5].map((k) => (
                <div key={k} style={{ width: '100%', height: '48px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', marginBottom: '12px' }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalReminders = previewItems.filter(i => i.type !== 'dnd').length;

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="sch-main">
      <div className="sch-content">
        {/* LEFT COLUMN */}
        <div className="sch-left-col">
          {/* 1. WORK HOURS */}
          <div className="wh-card-outer animate-stagger" style={{ animationDelay: '60ms', position: 'relative' } as React.CSSProperties}>
            {/* Radial glow bleeding from behind */}
            <div className="wh-radial-glow" />

            <div className="wh-card">
              <div className="wh-card-head">
                <div className="wh-card-head-left">
                  <div className="wh-card-title">
                    <span className="wh-card-icon">🕐</span> Work Hours
                  </div>
                  <div className="wh-card-sub">Notifications only fire within this window</div>
                </div>
              </div>

              <div className="wh-card-body">
                {/* ACTIVE DAYS */}
                <div className="wh-section">
                  <div className="wh-section-label">ACTIVE DAYS</div>
                  <div className="wh-days-row">
                    {daysOfWeek.map(day => {
                      const isSelected = selectedDays.includes(day);
                      return (
                        <button
                          key={day}
                          className={`wh-day-pill ${isSelected ? 'selected' : ''}`}
                          onClick={() => toggleDay(day)}
                          type="button"
                        >
                          <span className="wh-day-label">{day}</span>
                          {isSelected && <span className="wh-day-dot" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* VISUAL TIMELINE */}
                <div className="wh-section">
                  <div className="wh-section-label">VISUAL TIMELINE — TODAY</div>
                  <div className="wh-timeline-container">
                    <div className="wh-timeline-track">
                      {/* Work zone background */}
                      <div className="wh-timeline-workzone" style={workZoneStyle} />

                      {/* Dots along the timeline line */}
                      {timelineDots.map((dot, i) => {
                        const isNow = i === nearestDotIndex;
                        return (
                          <div
                            key={i}
                            className={`wh-timeline-dot ${dot.isDnd ? 'dnd' : ''} ${isNow ? 'now-dot' : ''}`}
                            style={{ left: `${dot.pct}%` }}
                          >
                            {isNow && <div className="wh-pulse-ring" />}
                          </div>
                        );
                      })}
                    </div>
                    {/* Hour tick labels */}
                    <div className="wh-timeline-labels">
                      {hourLabels.map((hl, i) => (
                        <span
                          key={i}
                          className="wh-timeline-tick"
                          style={{ left: `${hl.pct}%` }}
                        >
                          {hl.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* WORK STARTS / ENDS */}
                <div className="wh-time-inputs-row">
                  <div className="wh-time-input-box" onClick={() => setActivePicker(activePicker === 'start' ? null : 'start')}>
                    <span className="wh-time-input-label">WORK STARTS</span>
                    <div className="wh-time-input-content">
                      <span className="wh-time-input-value">{formatTimeToShow(local.work_start)}</span>
                      <span className="wh-time-input-icon">🕐</span>
                    </div>

                    {activePicker === 'start' && (
                      <>
                        <div className="wh-time-backdrop" onClick={(e) => { e.stopPropagation(); setActivePicker(null); }} />
                        <div className="wh-time-dropdown animate-fade-in" onClick={(e) => e.stopPropagation()}>
                          {/* Hours */}
                          <div className="wh-time-column">
                            {hoursList.map(h => {
                              const parsed = parseTimeStr(local.work_start);
                              const isActive = parsed.hour === h;
                              return (
                                <button
                                  key={h}
                                  type="button"
                                  className={`wh-time-cell ${isActive ? 'active' : ''}`}
                                  onClick={() => handleTimeSelect('start', 'hour', h)}
                                >
                                  {h}
                                </button>
                              );
                            })}
                          </div>
                          {/* Minutes */}
                          <div className="wh-time-column">
                            {minutesList.map(m => {
                              const parsed = parseTimeStr(local.work_start);
                              const isActive = parsed.minute === m;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  className={`wh-time-cell ${isActive ? 'active' : ''}`}
                                  onClick={() => handleTimeSelect('start', 'minute', m)}
                                >
                                  {m}
                                </button>
                              );
                            })}
                          </div>
                          {/* AM/PM */}
                          <div className="wh-time-column ampm-col">
                            {['AM', 'PM'].map(ap => {
                              const parsed = parseTimeStr(local.work_start);
                              const isActive = parsed.ampm === ap;
                              return (
                                <button
                                  key={ap}
                                  type="button"
                                  className={`wh-time-cell ${isActive ? 'active' : ''}`}
                                  onClick={() => handleTimeSelect('start', 'ampm', ap)}
                                >
                                  {ap}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="wh-time-input-box" onClick={() => setActivePicker(activePicker === 'end' ? null : 'end')}>
                    <span className="wh-time-input-label">WORK ENDS</span>
                    <div className="wh-time-input-content">
                      <span className="wh-time-input-value">{formatTimeToShow(local.work_end)}</span>
                      <span className="wh-time-input-icon">🕐</span>
                    </div>

                    {activePicker === 'end' && (
                      <>
                        <div className="wh-time-backdrop" onClick={(e) => { e.stopPropagation(); setActivePicker(null); }} />
                        <div className="wh-time-dropdown animate-fade-in" onClick={(e) => e.stopPropagation()}>
                          {/* Hours */}
                          <div className="wh-time-column">
                            {hoursList.map(h => {
                              const parsed = parseTimeStr(local.work_end);
                              const isActive = parsed.hour === h;
                              return (
                                <button
                                  key={h}
                                  type="button"
                                  className={`wh-time-cell ${isActive ? 'active' : ''}`}
                                  onClick={() => handleTimeSelect('end', 'hour', h)}
                                >
                                  {h}
                                </button>
                              );
                            })}
                          </div>
                          {/* Minutes */}
                          <div className="wh-time-column">
                            {minutesList.map(m => {
                              const parsed = parseTimeStr(local.work_end);
                              const isActive = parsed.minute === m;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  className={`wh-time-cell ${isActive ? 'active' : ''}`}
                                  onClick={() => handleTimeSelect('end', 'minute', m)}
                                >
                                  {m}
                                </button>
                              );
                            })}
                          </div>
                          {/* AM/PM */}
                          <div className="wh-time-column ampm-col">
                            {['AM', 'PM'].map(ap => {
                              const parsed = parseTimeStr(local.work_end);
                              const isActive = parsed.ampm === ap;
                              return (
                                <button
                                  key={ap}
                                  type="button"
                                  className={`wh-time-cell ${isActive ? 'active' : ''}`}
                                  onClick={() => handleTimeSelect('end', 'ampm', ap)}
                                >
                                  {ap}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. BREAK INTERVAL — Premium UI */}
          <BreakIntervalSection
            value={local.break_interval_min}
            onValueChange={(v) => updateField('break_interval_min', v)}
            allowSnooze={local.preferences.allow_snooze}
            onAllowSnoozeChange={(v) => updatePref('allow_snooze', v)}
            snoozeMin={local.preferences.snooze_min}
            onSnoozeModeChange={(v) => updatePref('snooze_min', v)}
            snoozeMax={local.preferences.snooze_max}
            onSnoozeMaxChange={(v) => updatePref('snooze_max', v)}
            handleMouseMove={handleMouseMove}
          />

          {/* 3. NOTIFICATION TYPES */}
          <div className="scard animate-stagger" style={{ animationDelay: '180ms' } as React.CSSProperties} onMouseMove={handleMouseMove}>
            <div className="scard-head">
              <div>
                <div className="scard-title"><span className="scard-icon">🔔</span> Notification Types</div>
                <div className="scard-sub">Choose which reminders fire and how often</div>
              </div>
            </div>
            <div className="scard-body">
              <div className="notif-grid">
                <AnimatedNotifCard
                  emoji="🏃" activeEmoji="💪"
                  name="Exercise Break"
                  freq={`Every ${local.break_interval_min} min`}
                  iconClass="ni-green"
                  enabled={local.notif_ex}
                  onToggle={v => updateField('notif_ex', v)}
                  emojiAnimation="bounce"
                />
                <AnimatedNotifCard
                  emoji="🪑" activeEmoji="🧘"
                  name="Posture Check"
                  freq="2× per day (morning & afternoon)"
                  iconClass="ni-teal"
                  enabled={local.notif_pos}
                  onToggle={v => updateField('notif_pos', v)}
                  emojiAnimation="breathe"
                />
                <AnimatedNotifCard
                  emoji="💧" activeEmoji="💦"
                  name="Hydration Reminder"
                  freq="Every 90 min"
                  iconClass="ni-blue"
                  enabled={local.notif_hyd}
                  onToggle={v => updateField('notif_hyd', v)}
                  emojiAnimation="splash"
                />
                <AnimatedNotifCard
                  emoji="👁️" activeEmoji="👀"
                  name="Eye Break (20-20-20)"
                  freq="Every 30 min · 20 sec look-away"
                  iconClass="ni-blue"
                  enabled={local.notif_eye}
                  onToggle={v => updateField('notif_eye', v)}
                  emojiAnimation="blink"
                />
                <AnimatedNotifCard
                  emoji="📊" activeEmoji="🌅"
                  name="End-of-Day Summary"
                  freq="Daily at work end · streaks + stats"
                  iconClass="ni-orange"
                  enabled={local.notif_eod}
                  onToggle={v => updateField('notif_eod', v)}
                  emojiAnimation="spin"
                />
                <AnimatedNotifCard
                  emoji="☀️" activeEmoji="🌤️"
                  name="Morning Warm-Up Prompt"
                  freq="Daily at work start · 3-min sequence"
                  iconClass="ni-green"
                  enabled={local.notif_morn}
                  onToggle={v => updateField('notif_morn', v)}
                  emojiAnimation="breathe"
                />
                <AnimatedNotifCard
                  emoji="❤️" activeEmoji="💗"
                  name="Weekly Pain Check-In"
                  freq="Every Friday 4 PM · survey"
                  iconClass="ni-pink"
                  enabled={local.notif_hrv}
                  onToggle={v => updateField('notif_hrv', v)}
                  emojiAnimation="bounce"
                />
              </div>
            </div>
          </div>


          {/* 4. DO NOT DISTURB */}
          <div className="scard animate-stagger" style={{ animationDelay: '240ms' } as React.CSSProperties} onMouseMove={handleMouseMove}>
            <div className="scard-head">
              <div>
                <div className="scard-title"><span className="scard-icon">🔕</span> Do Not Disturb</div>
                <div className="scard-sub">Auto-pause breaks when you're busy</div>
              </div>
            </div>
            <div className="scard-body">
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Pause during calendar meetings</div>
                  <div className="toggle-desc">Syncs with Google Calendar / Outlook</div>
                </div>
                <label className="toggle" title="Coming Soon">
                  <input
                    type="checkbox"
                    checked={!!local?.preferences?.dnd_calendar}
                    onChange={(e) => {
                      if (e.target.checked) {
                        toast.info("📅 Calendar Sync Coming Soon! Full Google Calendar & Outlook integration is under development.");
                      }
                      updatePref('dnd_calendar', false);
                    }}
                  />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Detect active typing</div>
                  <div className="toggle-desc">Delay notification if keyboard activity detected</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.dnd_typing} onChange={e => updatePref('dnd_typing', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Focus mode integration</div>
                  <div className="toggle-desc">Pause when Focus Mode is active</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.dnd_focus} onChange={e => updatePref('dnd_focus', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Manual DND block</div>
                  <div className="toggle-desc">Silence all notifications for a set period</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.dnd_manual} onChange={e => updatePref('dnd_manual', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="row-label" style={{ marginTop: 16 }}>Manual DND duration</div>
              <div className="pill-row">
                {[30, 60, 120, 999].map(num => (
                  <button
                    key={num}
                    className={`pill ${local.preferences.dnd_duration === num ? 'active' : ''}`}
                    onClick={() => updatePref('dnd_duration', num)}
                  >
                    {num === 999 ? 'Until end of day' : `${num >= 60 ? num / 60 + ' hour' + (num > 60 ? 's' : '') : num + ' min'}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 5. DISPLAY & SOUND */}
          <div className="scard animate-stagger" style={{ animationDelay: '300ms' } as React.CSSProperties} onMouseMove={handleMouseMove}>
            <div className="scard-head">
              <div>
                <div className="scard-title"><span className="scard-icon">🔊</span> Display & Sound</div>
                <div className="scard-sub">How reminders appear and sound</div>
              </div>
            </div>
            <div className="scard-body">
              <div className="row-label">Notification style</div>
              <div className="pill-row">
                <button className={`pill ${local.preferences.notif_style === 'widget' ? 'active' : ''}`} onClick={() => updatePref('notif_style', 'widget')}>🪟 Floating widget</button>
                <button className={`pill ${local.preferences.notif_style === 'popup' ? 'active' : ''}`} onClick={() => updatePref('notif_style', 'popup')}>🔔 System popup</button>
                <button className={`pill ${local.preferences.notif_style === 'pip' ? 'active' : ''}`} onClick={() => updatePref('notif_style', 'pip')}>🎞️ Picture-in-Picture</button>
                <button className={`pill ${local.preferences.notif_style === 'overlay' ? 'active' : ''}`} onClick={() => updatePref('notif_style', 'overlay')}>📺 Full overlay</button>
              </div>

              <div className="row-label" style={{ marginTop: 18 }}>Sound</div>
              <div className="sound-row">
                <button className={`sound-pill ${local.preferences.sound_mode === 'on' ? 'active' : ''}`} onClick={() => updatePref('sound_mode', 'on')}>🔊 On</button>
                <button className={`sound-pill ${local.preferences.sound_mode === 'vibrate' ? 'active' : ''}`} onClick={() => updatePref('sound_mode', 'vibrate')}>📳 Vibrate only</button>
                <button className={`sound-pill ${local.preferences.sound_mode === 'silent' ? 'active' : ''}`} onClick={() => updatePref('sound_mode', 'silent')}>🔇 Silent</button>
              </div>
              <div className="vol-slider-wrap" style={{ marginTop: 12 }}>
                <span className="vol-icon">🔈</span>
                <input
                  type="range"
                  min="0" max="100"
                  value={local.preferences.volume}
                  onChange={e => updatePref('volume', Number(e.target.value))}
                  style={{ '--pct': `${local.preferences.volume}%` } as any}
                />
              </div>

              <div className="row-label" style={{ marginTop: 18 }}>Sound theme</div>
              <div className="pill-row">
                <button className={`pill ${local.preferences.theme === 'chime' ? 'active' : ''}`} onClick={() => updatePref('theme', 'chime')}>🎵 Soft chime</button>
                <button className={`pill ${local.preferences.theme === 'nature' ? 'active' : ''}`} onClick={() => updatePref('theme', 'nature')}>🌊 Nature</button>
                <button className={`pill ${local.preferences.theme === 'ping' ? 'active' : ''}`} onClick={() => updatePref('theme', 'ping')}>⚡ Sharp ping</button>
                <button className={`pill ${local.preferences.theme === 'minimal' ? 'active' : ''}`} onClick={() => updatePref('theme', 'minimal')}>🎹 Minimal</button>
              </div>

              <div className="row-label" style={{ marginTop: 18 }}>Options</div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Voice coaching</div>
                  <div className="toggle-desc">"Inhale... hold... exhale"</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.voice} onChange={e => updatePref('voice', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Screen dimming</div>
                  <div className="toggle-desc">Gently blur screen for 20 sec</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.dimming} onChange={e => updatePref('dimming', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Show exercise preview</div>
                  <div className="toggle-desc">Display animated GIF thumbnail</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.preview} onChange={e => updatePref('preview', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN — LIVE PREVIEW */}
        <div className="preview-card animate-stagger" style={{ animationDelay: '360ms' } as React.CSSProperties} onMouseMove={handleMouseMove}>
          <div className="preview-head" style={{ position: 'relative', overflow: 'hidden' }}>
            <div className="preview-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="preview-head-icon">📋</span> Today's Schedule
            </div>
            <div className="preview-badge" style={{ fontFamily: "'Doto', monospace", fontWeight: 700 }}>
              {totalReminders} REMINDERS
            </div>
          </div>
          <div className="preview-body" style={{ background: 'radial-gradient(circle at 10% 20%, rgba(200, 241, 53, 0.03) 0%, transparent 50%), radial-gradient(circle at 90% 80%, rgba(77, 167, 255, 0.02) 0%, transparent 50%)' }}>
            <div className="preview-date">
              <div className="preview-date-dot"></div>
              <span style={{ fontFamily: "'Doto', monospace", letterSpacing: '0.05em', fontSize: '0.68rem', color: '#B4BBC8' }}>
                {previewDate.toUpperCase()} · SYSTEM OK
              </span>
            </div>

            <div className="sched-list">
              <div className="sched-rail-glow" />

              {(() => {
                const totalPages = Math.ceil(previewItems.length / PREVIEW_PAGE_SIZE);
                const safePage = Math.min(schedulePage, Math.max(0, totalPages - 1));
                const itemsSlice = previewItems.slice(safePage * PREVIEW_PAGE_SIZE, (safePage + 1) * PREVIEW_PAGE_SIZE);
                const nextUpIdx = previewItems.findIndex((item: any) =>
                  item.status ? (item.status !== 'completed' && item.status !== 'skipped') : true
                );

                return itemsSlice.map((item, i) => {
                  const globalIdx = safePage * PREVIEW_PAGE_SIZE + i;
                  const anyItem = item as any;
                  const isCompleted = anyItem.status === 'completed';
                  const isSkipped = anyItem.status === 'skipped';
                  const isCurrent = !isCompleted && !isSkipped && globalIdx === nextUpIdx;
                  const isUpcoming = !isCompleted && !isSkipped && !isCurrent;

                  const typeLabels: any = { ex: 'Exercise', pos: 'Posture', hyd: 'Hydration', eye: 'Eye Break', eod: 'Summary', dnd: 'Skipped' };
                  const typeEmoji: any = { ex: '🏃', pos: '🧘', hyd: '💧', eye: '👁️', eod: '☀️', dnd: '🔕' };
                  const typeEmojiHover: any = { ex: '💪', pos: '✨', hyd: '💦', eye: '👀', eod: '🌅', dnd: '🔕' };
                  const emoji = isSkipped ? '🔕' : (typeEmoji[item.type] || '⏰');
                  const emojiHover = isSkipped ? '🔕' : (typeEmojiHover[item.type] || '⏰');

                  let statusLabel = 'UPCOMING';
                  let statusClass = 'upcoming';
                  if (isCompleted) {
                    statusLabel = 'COMPLETED';
                    statusClass = 'completed';
                  } else if (isSkipped) {
                    statusLabel = 'SKIPPED';
                    statusClass = 'skipped';
                  } else if (isCurrent) {
                    statusLabel = 'NEXT UP';
                    statusClass = 'current';
                  }

                return (
                  <motion.div
                    key={i}
                    className={`sched-item sched-type-${item.type} ${item.type === 'dnd' ? 'dnd-item' : ''} ${isCurrent ? 'current-reminder' : ''}`}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 350,
                      damping: 25,
                      delay: i * 0.05
                    }}
                    whileHover="hover"
                    variants={{
                      hover: {
                        y: -6,
                        scale: 1.015,
                        transition: { type: 'spring', stiffness: 400, damping: 15 }
                      }
                    }}
                    style={{
                      willChange: 'transform, opacity',
                      position: 'relative'
                    }}
                  >
                    <div className="sched-dot-wrap">
                      <div className="sched-node-container">
                        {isCompleted && (
                          <motion.div
                            className="sched-node completed"
                            animate={{ scale: [1, 1.08, 1] }}
                            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                          >
                            <span className="sched-node-checkmark">✓</span>
                          </motion.div>
                        )}
                        {isCurrent && (
                          <div className="sched-node current">
                            <motion.div
                              className="sched-node-core"
                              animate={{ scale: [1, 1.15, 1] }}
                              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                            />
                            <motion.div
                              className="sched-node-ring"
                              animate={{ rotate: 360 }}
                              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                            />
                            <span className="sched-node-spark" />
                          </div>
                        )}
                        {isSkipped && (
                          <div className="sched-node skipped" style={{ background: '#f87171', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '10px', fontWeight: 'bold' }}>✕</div>
                        )}
                        {isUpcoming && !isSkipped && (
                          <div className="sched-node upcoming" />
                        )}
                      </div>
                    </div>

                    <div className="sched-body">
                      <div className="sched-time-container">
                        <span className="sched-time-clock">🕒</span>
                        <span className="sched-time">{formatTime(item.min)}</span>
                        {isCurrent && <span className="sched-time-pulse" />}
                      </div>

                      <div className="sched-name">
                        <motion.span
                          className="si-emoji"
                          variants={{
                            initial: { scale: 1, rotate: 0 },
                            hover: {
                              scale: 1.35,
                              rotate: [0, -12, 12, -8, 8, 0],
                              transition: {
                                type: 'spring',
                                stiffness: 300,
                                damping: 10
                              }
                            }
                          }}
                          aria-hidden="true"
                          animate={isCurrent ? {
                            y: [0, -3, 0],
                            scale: [1, 1.1, 1],
                            transition: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
                          } : undefined}
                        >
                          {emoji}
                        </motion.span>
                        {item.name}
                      </div>

                      <div className="sched-meta-row">
                        <div className="sched-type">{typeLabels[item.type] || ''} · {item.sub}</div>

                        <div className={`sched-status-badge ${statusClass}`}>
                          {isCurrent && <span className="sched-badge-arrow">→</span>}
                          {statusLabel}
                        </div>
                      </div>
                    </div>

                    <div className="si-particles" aria-hidden="true">
                      <span className="si-p p1"></span>
                      <span className="si-p p2"></span>
                      <span className="si-p p3"></span>
                    </div>
                  </motion.div>
                );
              });
            })()}

              {(() => {
                const totalPages = Math.ceil(previewItems.length / PREVIEW_PAGE_SIZE);
                if (totalPages <= 1) return null;
                const safePage = Math.min(schedulePage, totalPages - 1);

                return (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', padding: '8px 4px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <button
                      type="button"
                      className="pill"
                      disabled={safePage === 0}
                      onClick={() => setSchedulePage(p => Math.max(0, p - 1))}
                      style={{ opacity: safePage === 0 ? 0.4 : 1, cursor: safePage === 0 ? 'default' : 'pointer', fontSize: '0.75rem', padding: '4px 12px' }}
                    >
                      ← Prev
                    </button>
                    <span style={{ fontFamily: "'Doto', monospace", fontSize: '0.72rem', color: '#B4BBC8' }}>
                      PAGE {safePage + 1} OF {totalPages}
                    </span>
                    <button
                      type="button"
                      className="pill"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setSchedulePage(p => Math.min(totalPages - 1, p + 1))}
                      style={{ opacity: safePage >= totalPages - 1 ? 0.4 : 1, cursor: safePage >= totalPages - 1 ? 'default' : 'pointer', fontSize: '0.75rem', padding: '4px 12px' }}
                    >
                      Next →
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Dynamic telemetry values from API & DB */}
            {(() => {
              const completedBreaksToday = dashboardData?.stats?.breaks_today ?? (previewSummary.ex + previewSummary.eye);
              const breaksGoalTarget = dashboardData?.stats?.breaks_target ?? Number(local?.breaks_per_day) ?? 10;
              const completedExercisesToday = dashboardData?.stats?.breaks_today ?? previewSummary.ex;
              const exercisesGoalTarget = previewItems.filter((i: any) => i.type !== 'dnd').length || breaksGoalTarget;
              const hydrationIntakeGlasses = dashboardData?.hydration?.glasses_today ?? 0;
              const hydrationGoalGlasses = dashboardData?.hydration?.target_glasses ?? 8;
              const currentStreakDays = dashboardData?.stats?.streak_days ?? 0;

              return (
                <div className="preview-summary">
                  {/* Card 1: BREAKS */}
                  <AnimatedStatCard
                    label="BREAKS"
                    value={completedBreaksToday}
                    goal={breaksGoalTarget}
                    particleColor="rgba(200,241,53,0.7)"
                    iconNode={
                      <svg className="wh-inner-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="5" r="2" fill="currentColor" />
                        <path d="M8 12l2.5 1.5l1.5-2.5l3 2.5" />
                        <path d="M5 20l4-3.5v-3l4-2.5l5 2" />
                      </svg>
                    }
                  />

                  {/* Card 2: EXERCISES */}
                  <AnimatedStatCard
                    label="EXERCISES"
                    value={completedExercisesToday}
                    goal={exercisesGoalTarget}
                    particleColor="rgba(200,241,53,0.7)"
                    iconNode={
                      <svg className="wh-inner-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6.5 6.5h11M6.5 17.5h11M12 6.5v11M4 10h5M15 10h5M3 8v8M21 8v8" />
                      </svg>
                    }
                  />

                  {/* Card 3: HYDRATION */}
                  <AnimatedStatCard
                    label="HYDRATION"
                    value={hydrationIntakeGlasses}
                    goal={hydrationGoalGlasses}
                    particleColor="rgba(96,165,250,0.7)"
                    iconNode={
                      <svg className="wh-inner-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                      </svg>
                    }
                  />

                  {/* Card 4: STREAK */}
                  <AnimatedStatCard
                    label="STREAK"
                    value={currentStreakDays}
                    goal={currentStreakDays || 1}
                    goalLabel="DAYS"
                    isStreak={true}
                    particleColor="rgba(255,153,0,0.7)"
                    iconNode={
                      <svg className="wh-inner-svg flame-icon" viewBox="0 0 24 24" fill="none">
                        <path d="M12 2c0 0-4 3.5-4 7.5c0 2.2 1.8 4 4 4s4-1.8 4-4C16 5.5 12 2 12 2z" fill="url(#flameGrad)" />
                        <path d="M12 6c0 0-2.5 2-2.5 4.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5C14.5 8 12 6 12 6z" fill="url(#innerFlameGrad)" />
                        <defs>
                          <linearGradient id="flameGrad" x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor="#FF3300" />
                            <stop offset="100%" stopColor="#FFCC00" />
                          </linearGradient>
                          <linearGradient id="innerFlameGrad" x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor="#f1358c" />
                            <stop offset="100%" stopColor="#FF9900" />
                          </linearGradient>
                        </defs>
                      </svg>
                    }
                  />
                </div>
              );
            })()}
          </div>

        </div>
      </div>

      {/* SAVE BAR */}
      <SaveActionDock
        isDirty={isDirty}
        isSaving={isSaving}
        onSave={save}
        onDiscard={reset}
      />
    </div>
  );
}
