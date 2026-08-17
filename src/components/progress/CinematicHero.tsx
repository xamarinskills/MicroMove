import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import progressHero from '../../assets/progress/progress-hero.png';

interface CinematicHeroProps {
  displayName: string;
  healthScore?: number;
  totalBreaks?: number;
}

export default function CinematicHero({ displayName, healthScore = 0, totalBreaks = 0 }: CinematicHeroProps) {
  // ── Consistency % count-up ──
  const [pct, setPct] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    const dur = 1400;
    const targetPct = totalBreaks > 0 ? Math.min(100, Math.round((totalBreaks / 35) * 100)) : 0;
    const step = (ts: number) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / dur, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setPct(Math.round(ease * targetPct));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [totalBreaks]);

  // ── Typewriter for AI bubble ──
  const fullText = `Great job, ${displayName.split(' ')[0] || 'Sumit'}! Your body is responding well to your daily movement. Keep up the momentum!`;
  const [typed, setTyped] = useState('');
  useEffect(() => {
    let i = 0;
    let text = '';
    const iv = setInterval(() => {
      if (i < fullText.length) {
        text += fullText[i];
        setTyped(text);
        i++;
      } else {
        clearInterval(iv);
      }
    }, 28);
    return () => clearInterval(iv);
  }, [fullText]);

  return (
    <div className="ch-card">
      {/* Background: hero image covering right portion */}
      <div className="ch-bg-img">
        <img src={progressHero} alt="" aria-hidden="true" className="ch-bg-src" />
        <div className="ch-bg-vignette" />
      </div>

      {/* Floating orbs */}
      <div className="ch-orb ch-orb-1" />
      <div className="ch-orb ch-orb-2" />
      <div className="ch-orb ch-orb-3" />

      {/* Content layer */}
      <div className="ch-content">
        {/* ── Gauge ── */}
        <motion.div
          className="ch-gauge-wrap"
          initial={{ opacity: 0, scale: 0.82 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
        >
          <svg
            width="260"
            height="260"
            viewBox="0 0 260 260"
            className="ch-gauge-svg"
            overflow="visible"
          >
            <defs>
              {/* Intense lime glow — game-dev style double-pass bloom */}
              <filter id="arc-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur1" />
                <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur2" />
                <feComponentTransfer in="blur1" result="bright1">
                  <feFuncA type="linear" slope="2" />
                </feComponentTransfer>
                <feComponentTransfer in="blur2" result="bright2">
                  <feFuncA type="linear" slope="1.5" />
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode in="bright1" />
                  <feMergeNode in="bright2" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Softer glow for orbiting particles */}
              <filter id="particle-glow" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* ── Outer track ring ── */}
            <circle
              cx="130" cy="130" r="116"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="14"
              className="ch-gauge-track"
            />

            {/* ── Progress arc using Framer pathLength ── */}
            <motion.circle
              cx="130" cy="130" r="116"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="14"
              strokeLinecap="round"
              filter="url(#arc-glow)"
              style={{
                rotate: -90,
                transformOrigin: '130px 130px',
                pathLength: 0,
              }}
              initial={{ pathLength: 0, opacity: 0.8 }}
              animate={{
                pathLength: healthScore > 0 ? healthScore / 100 : 0,
                opacity: [0.8, 1.0, 0.8],
              }}
              transition={{
                pathLength: { duration: 2.5, ease: [0.25, 0.1, 0.25, 1], delay: 0.3 },
                opacity: { duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 1 },
              }}
            />

            {/* ── 7 orbiting particles ── */}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const startAngle = (i / 7) * 360;
              const speed = 8 + i * 0.65; // 8s → 12.4s
              const size = i % 2 === 0 ? 2.5 : 1.8;
              const opacity = i % 3 === 0 ? 0.95 : 0.65;
              return (
                <motion.g
                  key={i}
                  style={{ transformOrigin: '130px 130px' }}
                  animate={{ rotate: [startAngle, startAngle + 360] }}
                  transition={{
                    duration: speed,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                >
                  <circle
                    cx="130"
                    cy="14" /* top of orbit ring: 130 - 116 */
                    r={size}
                    fill="var(--accent)"
                    opacity={opacity}
                    filter="url(#particle-glow)"
                  />
                </motion.g>
              );
            })}

            {/* ── Inner decorative tick marks ── */}
            {[0, 90, 180, 270].map((angle) => {
              const rad = ((angle - 90) * Math.PI) / 180;
              const inner = 100;
              const outer = 106;
              return (
                <line
                  key={angle}
                  x1={130 + inner * Math.cos(rad)}
                  y1={130 + inner * Math.sin(rad)}
                  x2={130 + outer * Math.cos(rad)}
                  y2={130 + outer * Math.sin(rad)}
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1.5"
                />
              );
            })}
          </svg>

          {/* Center label — overlaid absolutely */}
          <div className="ch-gauge-center">
            <span className="ch-gauge-number">{healthScore}</span>
            <span className="ch-gauge-label">Health Score</span>
            <span className="ch-gauge-heart">♥</span>
          </div>
        </motion.div>

        {/* ── Text column ── */}
        <motion.div
          className="ch-text-col"
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.75, ease: [0.25, 1, 0.5, 1], delay: 0.15 }}
        >
          <h2 className="ch-headline">{totalBreaks > 0 ? 'Your Health Journey is Improving' : 'Welcome to MicroMove'}</h2>
          <p className="ch-subline">
            {totalBreaks > 0 ? (
              <>Your consistency this week increased by <span className="ch-lime-pct">{pct}%</span>.</>
            ) : (
              <>Start your first micro-break to build your streak and track recovery.</>
            )}
          </p>

          {/* AI bubble */}
          <motion.div
            className="ch-ai-bubble"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            {/* Robot avatar */}
            <div className="ch-bot-avatar">
              <svg viewBox="0 0 36 36" width="28" height="28" fill="none">
                {/* Head */}
                <rect x="8" y="10" width="20" height="16" rx="4" fill="#1E293B" stroke="#334155" strokeWidth="1.5"/>
                {/* Eyes */}
                <circle cx="13.5" cy="17" r="2.5" fill="#60A5FA"/>
                <circle cx="22.5" cy="17" r="2.5" fill="#60A5FA"/>
                <circle cx="13.5" cy="17" r="1" fill="#1E3A5F"/>
                <circle cx="22.5" cy="17" r="1" fill="#1E3A5F"/>
                {/* Mouth */}
                <rect x="12" y="21" width="12" height="2" rx="1" fill="#475569"/>
                {/* Antenna */}
                <line x1="18" y1="10" x2="18" y2="6" stroke="#475569" strokeWidth="1.5"/>
                <circle cx="18" cy="5" r="2" fill="var(--accent)"/>
                {/* Ears */}
                <rect x="5" y="15" width="3" height="5" rx="1" fill="#1E293B" stroke="#334155" strokeWidth="1"/>
                <rect x="28" y="15" width="3" height="5" rx="1" fill="#1E293B" stroke="#334155" strokeWidth="1"/>
              </svg>
            </div>
            <p className="ch-bot-text">{typed}<span className="ch-cursor">|</span></p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
