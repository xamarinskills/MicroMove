import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import confetti from 'canvas-confetti';
import type { BadgeCatalogueItem } from '../../../hooks/useBadges';

interface Props {
  badge: BadgeCatalogueItem | null;
  onDismiss: () => void;
  reduceMotion?: boolean;
}

interface ExplosionParticle {
  x: number; y: number;
  vx: number; vy: number;
  radius: number;
  color: string;
  opacity: number;
  decay: number;
}

export default function CinematicUnlockOverlay({ badge, onDismiss, reduceMotion = false }: Props) {
  const hexRef = useRef<HTMLDivElement>(null);
  const shockwaveRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<ExplosionParticle[]>([]);
  const rafRef = useRef<number>(0);
  const [showText, setShowText] = useState(false);

  useEffect(() => {
    if (!badge || reduceMotion) {
      if (badge) setShowText(true);
      return;
    }

    setShowText(false);
    const hex = hexRef.current;
    const shock = shockwaveRef.current;
    const canvas = canvasRef.current;
    if (!hex || !shock || !canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d')!;
    particlesRef.current = [];

    // GSAP sequence
    const tl = gsap.timeline();
    tl.fromTo(hex,
      { scale: 0, rotate: -270 },
      { scale: 1.15, rotate: 0, duration: 0.9, ease: 'power3.out' }
    )
    .to(hex, { scale: 1, duration: 0.3, ease: 'back.out(2)' })
    .add(() => {
      // Shockwave ring
      gsap.fromTo(shock,
        { scale: 0.9, opacity: 1 },
        { scale: 2.5, opacity: 0, duration: 0.9, ease: 'power2.out' }
      );

      // Particle burst from hex center
      const rect = hex.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      for (let i = 0; i < 65; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 7 + 3;
        particlesRef.current.push({
          x: cx, y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: Math.random() * 4 + 2,
          color: Math.random() < 0.6 ? '#c8ff00' : '#00f0ff',
          opacity: 1,
          decay: Math.random() * 0.022 + 0.012,
        });
      }

      const animParticles = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particlesRef.current = particlesRef.current.filter(p => p.opacity > 0);
        particlesRef.current.forEach(p => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.14;
          p.opacity -= p.decay;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.opacity);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        if (particlesRef.current.length > 0) {
          rafRef.current = requestAnimationFrame(animParticles);
        }
      };
      rafRef.current = requestAnimationFrame(animParticles);

      // Confetti
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.5 },
        colors: ['#c8ff00', '#00f0ff', '#ff6b35', '#ffffff'],
      });
    }, '-=0.1')
    .add(() => setShowText(true), '+=0.1');

    return () => {
      tl.kill();
      cancelAnimationFrame(rafRef.current);
    };
  }, [badge, reduceMotion]);

  const handleDismiss = () => {
    cancelAnimationFrame(rafRef.current);
    onDismiss();
  };

  return (
    <AnimatePresence>
      {badge && (
        <motion.div
          className="cin-unlock-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={handleDismiss}
        >
          {/* Particle canvas */}
          <canvas
            ref={canvasRef}
            style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1 }}
          />

          {/* Modal card */}
          <motion.div
            className="cin-unlock-card"
            initial={{ scale: 0.8, y: 40, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24, delay: 0.05 }}
            onClick={e => e.stopPropagation()}
            style={{ position: 'relative', zIndex: 2 }}
          >
            {/* Hex badge */}
            <div ref={hexRef} className="cin-unlock-hex" style={{ willChange: 'transform' }}>
              <svg className="cin-hex-svg" viewBox="0 0 100 100">
                <polygon
                  points="50,1 95,25 95,75 50,99 5,75 5,25"
                  fill="rgba(var(--accent-rgb, 200, 255, 0), 0.08)"
                  stroke="var(--accent, #c8ff00)"
                  strokeWidth="1.5"
                />
              </svg>
              <span className="cin-unlock-icon" role="img">
                {badge.emoji || badge.icon_url || '🏅'}
              </span>
              {/* Shockwave ring */}
              <div ref={shockwaveRef} className="cin-shockwave" />
            </div>

            {/* Text content */}
            <motion.div
              className="cin-unlock-text"
              initial={false}
              animate={{ opacity: showText ? 1 : 0, y: showText ? 0 : 12 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="cin-unlock-eyebrow">🎉 Badge Unlocked</div>
              <h2 className="cin-unlock-name">{badge.name}</h2>
              <p className="cin-unlock-desc">{badge.description}</p>
              {badge.points > 0 && (
                <div className="cin-unlock-pts">+{badge.points} XP Earned</div>
              )}
              <button className="cin-unlock-dismiss magnetic-btn-inner" onClick={handleDismiss}>
                Acknowledge Legacy →
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
