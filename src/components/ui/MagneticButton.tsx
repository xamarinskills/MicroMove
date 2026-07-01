// src/components/ui/MagneticButton.tsx
// Premium magnetic hover button.
// Mouse position tracking creates a magnetic pull effect.
// Falls back to a standard button when reduced motion is preferred.

import React, { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface MagneticButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  /** Visual variant */
  variant?: 'primary' | 'secondary' | 'ghost';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
}

export const MagneticButton = React.memo(function MagneticButton({
  children,
  onClick,
  className = '',
  style,
  variant = 'primary',
  type = 'button',
  disabled = false,
  id,
  'aria-label': ariaLabel,
}: MagneticButtonProps) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent) => {
    if (reduceMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    posRef.current = {
      x: (e.clientX - cx) * 0.25,
      y: (e.clientY - cy) * 0.25,
    };
    ref.current.style.transform = `translate(${posRef.current.x}px, ${posRef.current.y}px)`;
  };

  const handleMouseLeave = () => {
    if (!ref.current) return;
    ref.current.style.transition = 'transform 0.4s cubic-bezier(0.25,1,0.5,1)';
    ref.current.style.transform = 'translate(0px, 0px)';
    setTimeout(() => {
      if (ref.current) ref.current.style.transition = '';
    }, 400);
  };

  const variantStyle: React.CSSProperties =
    variant === 'primary'
      ? {
          background: 'var(--dv2-accent)',
          color: '#07080D',
          border: 'none',
          fontWeight: 700,
        }
      : variant === 'secondary'
      ? {
          background: 'rgba(200,241,53,0.08)',
          color: 'var(--dv2-accent)',
          border: '1px solid rgba(200,241,53,0.25)',
          fontWeight: 600,
        }
      : {
          background: 'transparent',
          color: 'var(--dv2-text-sub)',
          border: '1px solid var(--dv2-glass-border)',
          fontWeight: 500,
        };

  return (
    <div
      ref={ref}
      style={{ display: 'inline-block' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <motion.button
        id={id}
        type={type}
        disabled={disabled}
        aria-label={ariaLabel}
        className={`dv2-magnetic-btn ${className}`}
        onClick={onClick}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: '10px 20px',
          borderRadius: 'var(--dv2-radius-pill)',
          fontFamily: 'var(--dv2-font-body)',
          fontSize: '0.875rem',
          letterSpacing: '0.01em',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          transition: 'box-shadow var(--dv2-dur-fast) ease, background var(--dv2-dur-fast) ease',
          ...variantStyle,
          ...style,
        }}
        whileHover={
          !reduceMotion && !disabled
            ? {
                scale: 1.04,
                boxShadow:
                  variant === 'primary'
                    ? '0 8px 24px rgba(200,241,53,0.35), 0 0 10px rgba(200,241,53,0.15)'
                    : '0 4px 16px rgba(0,0,0,0.3)',
              }
            : undefined
        }
        whileTap={!disabled ? { scale: 0.97 } : undefined}
      >
        {children}
      </motion.button>
    </div>
  );
});

export default MagneticButton;
