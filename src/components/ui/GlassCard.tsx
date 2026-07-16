// src/components/ui/GlassCard.tsx
// Base glassmorphism card — foundational component for all dashboard-v2 cards.
// Every dashboard module wraps its content in this component.

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** Glow color: 'accent' | 'teal' | 'pink' | 'amber' | 'none' */
  glow?: 'accent' | 'teal' | 'pink' | 'amber' | 'none';
  /** Disable hover lift animation */
  noHover?: boolean;
  /** Click handler */
  onClick?: () => void;
  /** HTML id for accessibility / testing */
  id?: string;
}

const GLOW_MAP = {
  accent: 'var(--dv2-shadow-glow-accent)',
  teal:   'var(--dv2-shadow-glow-teal)',
  pink:   'var(--dv2-shadow-glow-pink)',
  amber:  '0 0 20px rgba(241,169,53,0.15)',
  none:   'none',
};

export const GlassCard = React.memo(function GlassCard({
  children,
  className = '',
  style,
  glow = 'none',
  noHover = false,
  onClick,
  id,
}: GlassCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      id={id}
      className={`dv2-glass-card ${className}`}
      style={{
        position: 'relative',
        background: 'var(--dv2-glass-bg)',
        border: '1px solid var(--dv2-glass-border)',
        borderRadius: 'var(--dv2-radius-card)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        boxShadow: `var(--dv2-shadow-card), ${GLOW_MAP[glow]}`,
        overflow: 'hidden',
        cursor: onClick ? 'pointer' : 'default',
        ...style,
      }}
      whileHover={
        !noHover && !reduceMotion
          ? {
              y: -3,
              borderColor: 'rgba(255,255,255,0.10)',
              boxShadow: `var(--dv2-shadow-lift), ${GLOW_MAP[glow]}`,
              transition: { duration: 0.22, ease: [0.25, 1, 0.5, 1] },
            }
          : undefined
      }
      onClick={onClick}
    >
      {/* Noise texture overlay */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: "url('/src/assets/noise-texture.png')",
          backgroundRepeat: 'repeat',
          backgroundSize: '200px',
          opacity: 0.025,
          pointerEvents: 'none',
          zIndex: 0,
          borderRadius: 'inherit',
        }}
      />
      {/* Content layer above noise */}
      <div style={{ position: 'relative', zIndex: 1, height: '100%' }}>
        {children}
      </div>
    </motion.div>
  );
});

export default GlassCard;
