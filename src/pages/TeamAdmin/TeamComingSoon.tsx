/**
 * TeamComingSoon — Cinematic "Mission Control" Experience
 * Inspired by NetEase FTJ, Elecctro, premium AAA game landing pages.
 * Stack: React · Framer Motion · GSAP · Canvas API
 */
import React, {
  useEffect, useRef, useState, useCallback, useMemo,
} from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

// Register GSAP plugins (mirrors Challenges page)
gsap.registerPlugin(ScrollTrigger);
import './TeamComingSoon.css';

// ─── Constants ────────────────────────────────────────────────────────────────
const LAUNCH_DATE = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000);
const ACCENT = '#C8F135';
const ACCENT_GLOW = '#A4FF3D';

// ─── Types ────────────────────────────────────────────────────────────────────
interface CountdownState { days: number; hours: number; minutes: number; seconds: number }

// ─── Feature Modules ─────────────────────────────────────────────────────────
const MODULES = [
  { id: 'invite',    label: 'INVITE MEMBERS',     sub: 'Onboard in seconds',         icon: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75', delay: 0.6 },
  { id: 'roles',     label: 'ROLES & ACCESS',      sub: 'Secure & controlled',        icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',                                                                           delay: 0.75 },
  { id: 'goals',     label: 'GOALS & CHALLENGES',  sub: 'Drive engagement',           icon: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zM12 8v4l3 3',                                               delay: 0.9 },
  { id: 'analytics', label: 'TEAM ANALYTICS',      sub: 'Real insights. Real impact.', icon: 'M18 20V10M12 20V4M6 20v-6',                                                                                                         delay: 1.05 },
];

const BOTTOM_FEATURES = [
  { icon: '◈', label: 'Easy Onboarding',     sub: 'Invite in seconds' },
  { icon: '⬡', label: 'Role Based Access',   sub: 'Secure & Controlled' },
  { icon: '◎', label: 'Custom Challenges',   sub: 'Drive Engagement' },
  { icon: '▲', label: 'Real-time Insights',  sub: 'Measure Impact' },
  { icon: '✦', label: 'Celebrate Progress',  sub: 'Recognize every win' },
];

// ═══════════════════════════════════════════════════════════════════════════
// LOADING SEQUENCE
// ═══════════════════════════════════════════════════════════════════════════
const LOAD_STEPS = [
  { label: 'INITIALIZING NETWORK',  dur: 600 },
  { label: 'SCANNING ENVIRONMENT',  dur: 700 },
  { label: 'LOADING COMMAND ROOM',  dur: 800 },
  { label: 'ACTIVATING HOLOGRAM',   dur: 600 },
  { label: 'SYSTEMS ONLINE',        dur: 400 },
];

function LoadingScreen({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    let current = 0;
    let elapsed = 0;
    const total = LOAD_STEPS.reduce((s, l) => s + l.dur, 0);

    const run = () => {
      if (current >= LOAD_STEPS.length) {
        setTimeout(() => { setExiting(true); setTimeout(onDone, 800); }, 300);
        return;
      }
      setStep(current);
      const stepDur = LOAD_STEPS[current].dur;
      const startTime = Date.now();
      const prevElapsed = elapsed;

      const tick = () => {
        const passed = Date.now() - startTime;
        if (passed < stepDur) {
          setProgress(Math.round(((prevElapsed + passed) / total) * 100));
          requestAnimationFrame(tick);
        } else {
          elapsed += stepDur;
          setProgress(Math.round((elapsed / total) * 100));
          current++;
          run();
        }
      };
      requestAnimationFrame(tick);
    };
    run();
  }, [onDone]);

  return (
    <motion.div
      className="tcs-loader"
      animate={exiting ? { opacity: 0, scale: 1.04 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
    >
      {/* Rotating scanner */}
      <div className="tcs-loader-ring">
        <div className="tcs-loader-ring-inner" />
        <div className="tcs-loader-scanner" />
        <div className="tcs-loader-crosshair tcs-loader-crosshair--h" />
        <div className="tcs-loader-crosshair tcs-loader-crosshair--v" />
      </div>

      {/* Logo */}
      <motion.div
        className="tcs-loader-logo"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.8 }}
      >
        <div className="tcs-loader-logo-mark">M</div>
        <span>MICROMOVE</span>
      </motion.div>

      {/* Progress */}
      <div className="tcs-loader-progress-wrap">
        <div className="tcs-loader-step">{LOAD_STEPS[step]?.label}</div>
        <div className="tcs-loader-bar">
          <motion.div
            className="tcs-loader-bar-fill"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3, ease: 'linear' }}
          />
          <div className="tcs-loader-bar-glow" style={{ left: `${progress}%` }} />
        </div>
        <div className="tcs-loader-pct">{progress}%</div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// BACKGROUND CANVAS — stars, dust, scan lines
// ═══════════════════════════════════════════════════════════════════════════
function BackgroundCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx    = canvas.getContext('2d')!;
    let W = 0, H = 0;

    const resize = () => {
      W = canvas.width  = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Stars
    const stars = Array.from({ length: 220 }, () => ({
      x: Math.random(), y: Math.random(),
      r: Math.random() * 1.2 + 0.2,
      a: Math.random() * 0.6 + 0.1,
      speed: Math.random() * 0.00005 + 0.00001,
      phase: Math.random() * Math.PI * 2,
    }));

    // Dust motes
    const dust = Array.from({ length: 60 }, () => ({
      x: Math.random() * 1, y: Math.random() * 1,
      vx: (Math.random() - 0.5) * 0.00012,
      vy: (Math.random() - 0.5) * 0.00008,
      r: Math.random() * 1.5 + 0.5,
      a: Math.random() * 0.25 + 0.05,
    }));

    // Scan line
    let scanY = 0;

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);

      // Deep space gradient
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, W * 0.8);
      bg.addColorStop(0, 'rgba(12,16,26,0.0)');
      bg.addColorStop(1, 'rgba(4,5,9,0.0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Stars
      stars.forEach(s => {
        const pulse = 0.5 + 0.5 * Math.sin(t * s.speed * 1000 + s.phase);
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,220,255,${s.a * (0.5 + 0.5 * pulse)})`;
        ctx.fill();
      });

      // Dust
      dust.forEach(d => {
        d.x = (d.x + d.vx + 1) % 1;
        d.y = (d.y + d.vy + 1) % 1;
        ctx.beginPath();
        ctx.arc(d.x * W, d.y * H, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,241,53,${d.a})`;
        ctx.fill();
      });

      // Horizontal scan line
      scanY = (scanY + 0.15) % H;
      const sg = ctx.createLinearGradient(0, scanY - 30, 0, scanY + 30);
      sg.addColorStop(0,   'rgba(200,241,53,0)');
      sg.addColorStop(0.5, 'rgba(200,241,53,0.03)');
      sg.addColorStop(1,   'rgba(200,241,53,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, scanY - 30, W, 60);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(animRef.current); ro.disconnect(); };
  }, []);

  return <canvas ref={canvasRef} className="tcs-bg-canvas" />;
}

// ═══════════════════════════════════════════════════════════════════════════
// HOLOGRAM CANVAS — rings, glyphs, scan, sparks, energy core
// ═══════════════════════════════════════════════════════════════════════════
function HologramCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx    = canvas.getContext('2d')!;
    const W = canvas.width  = 380;
    const H = canvas.height = 420;
    const cx = W / 2, cy = H / 2 - 20;

    // Sparks
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; r: number };
    const sparks: Spark[] = [];
    const addSparks = () => {
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2 + 0.5;
        sparks.push({ x: cx, y: cy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 1,
          life: 0, maxLife: Math.random() * 40 + 20, r: Math.random() * 1.5 + 0.5 });
      }
    };

    // Orbiting satellites
    const orbiters = Array.from({ length: 5 }, (_, i) => ({
      angle: (i / 5) * Math.PI * 2,
      radius: 70 + i * 18,
      speed: 0.008 - i * 0.001,
      size: 2.5 - i * 0.2,
    }));

    // Ripples
    type Ripple = { r: number; maxR: number; alpha: number; speed: number };
    const ripples: Ripple[] = [];
    let rippleTimer = 0;

    // Glyph positions (decorative markers on outer ring)
    const glyphs = Array.from({ length: 12 }, (_, i) => ({
      angle: (i / 12) * Math.PI * 2,
      symbol: ['◇','△','○','□','◈','✦','⬡','◎','⬟','▲','⊕','⊗'][i],
      alpha: 0,
      targetAlpha: Math.random() > 0.5 ? 0.7 : 0,
      phase: Math.random() * Math.PI * 2,
    }));

    let t = 0;
    let sparkTimer = 0;

    const draw = () => {
      t += 0.01;
      ctx.clearRect(0, 0, W, H);

      // ── Floor reflection glow ──
      const floorGlow = ctx.createRadialGradient(cx, cy + 90, 0, cx, cy + 90, 130);
      floorGlow.addColorStop(0, `rgba(200,241,53,0.18)`);
      floorGlow.addColorStop(0.5, `rgba(200,241,53,0.06)`);
      floorGlow.addColorStop(1, 'rgba(200,241,53,0)');
      ctx.fillStyle = floorGlow;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 90, 130, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // ── Concentric energy rings ──
      const ringConfigs = [
        { r: 40,  speed: 0.012, alpha: 0.5, width: 1.5, dash: [] },
        { r: 70,  speed: -0.008, alpha: 0.35, width: 1.2, dash: [6, 4] },
        { r: 100, speed: 0.006, alpha: 0.25, width: 1.0, dash: [3, 8] },
        { r: 130, speed: -0.004, alpha: 0.18, width: 0.8, dash: [10, 6] },
        { r: 155, speed: 0.003, alpha: 0.12, width: 0.6, dash: [] },
      ];

      ringConfigs.forEach((ring, idx) => {
        const pulse = 0.7 + 0.3 * Math.sin(t * 1.5 + idx);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * ring.speed);
        ctx.beginPath();
        ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
        if (ring.dash.length) ctx.setLineDash(ring.dash);
        ctx.strokeStyle = `rgba(200,241,53,${ring.alpha * pulse})`;
        ctx.lineWidth = ring.width;
        ctx.shadowBlur = 8;
        ctx.shadowColor = ACCENT;
        ctx.stroke();
        ctx.restore();
        ctx.setLineDash([]);
      });

      // ── Orbiting satellites ──
      orbiters.forEach(orb => {
        orb.angle += orb.speed;
        const x = cx + Math.cos(orb.angle) * orb.radius;
        const y = cy + Math.sin(orb.angle) * (orb.radius * 0.3);
        const depthScale = 0.6 + 0.4 * ((Math.sin(orb.angle) + 1) / 2);
        if (Math.cos(orb.angle) > -0.3) {
          ctx.beginPath();
          ctx.arc(x, y, orb.size * depthScale, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(200,241,53,${0.8 * depthScale})`;
          ctx.shadowBlur = 10;
          ctx.shadowColor = ACCENT;
          ctx.fill();
        }
      });

      // ── Glyphs on outer ring ──
      glyphs.forEach(g => {
        g.alpha += (g.targetAlpha - g.alpha) * 0.05;
        if (Math.abs(g.alpha - g.targetAlpha) < 0.01) {
          g.targetAlpha = Math.random() > 0.7 ? Math.random() * 0.7 : 0;
        }
        const rx = 148, ry = 50;
        const ga = g.angle + t * 0.02;
        const x = cx + Math.cos(ga) * rx;
        const y = cy + Math.sin(ga) * ry;
        ctx.fillStyle = `rgba(200,241,53,${g.alpha})`;
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(g.symbol, x, y);
      });

      // ── Vertical scan wave ──
      const scanX = cx + Math.sin(t * 0.7) * 60;
      const sg = ctx.createLinearGradient(scanX - 15, cy - 160, scanX + 15, cy - 160);
      sg.addColorStop(0, 'rgba(200,241,53,0)');
      sg.addColorStop(0.5, `rgba(200,241,53,0.06)`);
      sg.addColorStop(1, 'rgba(200,241,53,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(scanX - 15, cy - 160, 30, 260);

      // ── Beam upward ──
      const beamIntensity = 0.3 + 0.15 * Math.sin(t * 2);
      const beam = ctx.createLinearGradient(cx, cy, cx, cy - 200);
      beam.addColorStop(0, `rgba(200,241,53,${beamIntensity * 0.8})`);
      beam.addColorStop(0.5, `rgba(200,241,53,${beamIntensity * 0.3})`);
      beam.addColorStop(1, 'rgba(200,241,53,0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = beam;
      const bw = 18 + 4 * Math.sin(t);
      ctx.beginPath();
      ctx.moveTo(cx - bw, cy);
      ctx.lineTo(cx + bw, cy);
      ctx.lineTo(cx + 3, cy - 200);
      ctx.lineTo(cx - 3, cy - 200);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // ── Ripples ──
      rippleTimer++;
      if (rippleTimer % 90 === 0) {
        ripples.push({ r: 0, maxR: 160, alpha: 0.5, speed: 1.8 });
        addSparks();
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += rp.speed;
        rp.alpha *= 0.97;
        ctx.beginPath();
        ctx.arc(cx, cy, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(200,241,53,${rp.alpha * (1 - rp.r / rp.maxR)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (rp.r > rp.maxR) ripples.splice(i, 1);
      }

      // ── Sparks ──
      sparkTimer++;
      if (sparkTimer % 180 === 0) addSparks();
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.04;
        sp.life++;
        const pct = 1 - sp.life / sp.maxLife;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * pct, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,241,53,${pct * 0.9})`;
        ctx.fill();
        if (sp.life >= sp.maxLife) sparks.splice(i, 1);
      }

      // ── Core energy pulse ──
      const coreSize = 6 + 2 * Math.sin(t * 3);
      const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreSize * 4);
      coreGlow.addColorStop(0, `rgba(200,241,53,0.9)`);
      coreGlow.addColorStop(0.4, `rgba(200,241,53,0.3)`);
      coreGlow.addColorStop(1, 'rgba(200,241,53,0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, coreSize * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, coreSize * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return <canvas ref={canvasRef} className="tcs-holo-canvas" />;
}

// ═══════════════════════════════════════════════════════════════════════════
// WORLD MAP — animated SVG with glowing nodes
// ═══════════════════════════════════════════════════════════════════════════
function WorldMap() {
  const nodes = useMemo(() => [
    { x: 18, y: 42, label: 'NYC' },  { x: 25, y: 55, label: 'LAX' },
    { x: 47, y: 30, label: 'LON' },  { x: 53, y: 32, label: 'FRA' },
    { x: 57, y: 38, label: 'DXB' },  { x: 77, y: 38, label: 'SIN' },
    { x: 83, y: 30, label: 'TKY' },  { x: 85, y: 55, label: 'SYD' },
    { x: 30, y: 70, label: 'SAO' },  { x: 63, y: 25, label: 'MSC' },
  ], []);

  const connections = useMemo(() => [
    [0, 2], [2, 3], [3, 5], [5, 6], [4, 5], [6, 7], [0, 9], [1, 0], [8, 0],
  ], []);

  return (
    <div className="tcs-worldmap">
      <svg viewBox="0 0 100 65" className="tcs-worldmap-svg" preserveAspectRatio="xMidYMid meet">
        {/* Connection lines */}
        {connections.map(([a, b], i) => (
          <g key={i}>
            <line
              x1={nodes[a].x} y1={nodes[a].y}
              x2={nodes[b].x} y2={nodes[b].y}
              stroke="rgba(200,241,53,0.12)" strokeWidth="0.3"
            />
            <line
              x1={nodes[a].x} y1={nodes[a].y}
              x2={nodes[b].x} y2={nodes[b].y}
              stroke="rgba(200,241,53,0.4)" strokeWidth="0.3"
              strokeDasharray="2 6"
              className="tcs-map-pulse"
              style={{ animationDelay: `${i * 0.4}s` }}
            />
          </g>
        ))}
        {/* Nodes */}
        {nodes.map((n, i) => (
          <g key={i}>
            <circle cx={n.x} cy={n.y} r="1.5" fill="rgba(200,241,53,0.15)"
              className="tcs-map-ring" style={{ animationDelay: `${i * 0.3}s` }} />
            <circle cx={n.x} cy={n.y} r="0.9" fill={ACCENT}
              className="tcs-map-node" style={{ animationDelay: `${i * 0.3}s` }} />
          </g>
        ))}
      </svg>
      <div className="tcs-worldmap-label">GLOBAL NETWORK — {nodes.length} HUBS ONLINE</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COUNTDOWN
// ═══════════════════════════════════════════════════════════════════════════
function useCountdown(target: Date): CountdownState {
  const [s, set] = useState<CountdownState>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    const tick = () => {
      const d = Math.max(0, target.getTime() - Date.now());
      set({ days: Math.floor(d / 86400000), hours: Math.floor((d % 86400000) / 3600000),
            minutes: Math.floor((d % 3600000) / 60000), seconds: Math.floor((d % 60000) / 1000) });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);
  return s;
}

function FlipUnit({ value, label }: { value: number; label: string }) {
  const [prev, setPrev] = useState(value);
  const [key, setKey] = useState(0);

  useEffect(() => {
    if (value !== prev) { setKey(k => k + 1); setPrev(value); }
  }, [value, prev]);

  return (
    <div className="tcs-cd-unit">
      <div className="tcs-cd-box">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={key}
            className="tcs-cd-num"
            initial={{ y: -24, opacity: 0, filter: 'blur(4px)' }}
            animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
            exit={{ y: 24, opacity: 0, filter: 'blur(4px)' }}
            transition={{ duration: 0.3, ease: [0.76, 0, 0.24, 1] }}
          >
            {String(value).padStart(2, '0')}
          </motion.span>
        </AnimatePresence>
        <div className="tcs-cd-divider" />
        {/* Bottom reflection */}
        <div className="tcs-cd-reflect">{String(value).padStart(2, '0')}</div>
      </div>
      <div className="tcs-cd-label">{label}</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// FEATURE MODULE CARD
// ═══════════════════════════════════════════════════════════════════════════
function ModuleCard({ mod, index, active, onHover }: {
  mod: typeof MODULES[0]; index: number; active: boolean; onHover: (id: string | null) => void;
}) {
  return (
    <motion.div
      className={`tcs-module ${active ? 'tcs-module--active' : ''}`}
      initial={{ opacity: 0, x: 40, rotateY: -30 }}
      animate={{ opacity: 1, x: 0, rotateY: -22 }}
      transition={{ delay: mod.delay, duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
      onHoverStart={() => onHover(mod.id)}
      onHoverEnd={() => onHover(null)}
      whileHover={{ x: -6, rotateY: -8, transition: { duration: 0.35, ease: [0.25, 1, 0.5, 1] } }}
      style={{ transformOrigin: 'left center' }}
    >
      {/* Connection line */}
      <div className="tcs-module-wire">
        <svg viewBox="0 0 40 2" preserveAspectRatio="none">
          <line x1="0" y1="1" x2="40" y2="1" stroke="rgba(200,241,53,0.15)" strokeWidth="1" />
          <motion.line
            x1="0" y1="1" x2="40" y2="1"
            stroke={ACCENT} strokeWidth="1" strokeOpacity={active ? 1 : 0}
            initial={{ pathLength: 0 }} animate={{ pathLength: active ? 1 : 0 }}
            transition={{ duration: 0.4 }}
          />
        </svg>
        <motion.div
          className="tcs-module-wire-pulse"
          animate={active ? { x: ['0%', '100%'], opacity: [0, 1, 0] } : { opacity: 0 }}
          transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
        />
      </div>

      {/* Icon */}
      <motion.div
        className="tcs-module-icon"
        animate={active ? { boxShadow: `0 0 20px rgba(200,241,53,0.4), inset 0 0 12px rgba(200,241,53,0.1)` } : {}}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"
          strokeLinecap="round" strokeLinejoin="round">
          <path d={mod.icon} />
        </svg>
      </motion.div>

      {/* Text */}
      <div className="tcs-module-body">
        <div className="tcs-module-label">{mod.label}</div>
        <div className="tcs-module-sub">{mod.sub}</div>
      </div>

      {/* Lock badge */}
      <div className={`tcs-module-lock ${active ? 'tcs-module-lock--hover' : ''}`}>
        {active ? (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500 }}>
            UNLOCKING…
          </motion.span>
        ) : (
          <span>⚿ LOCKED</span>
        )}
      </div>

      {/* Status dot */}
      <div className="tcs-module-status" />
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// EMAIL SECTION
// ═══════════════════════════════════════════════════════════════════════════
function EmailSection() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [burst, setBurst] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setBurst(true);
    setTimeout(() => { setDone(true); setBurst(false); }, 600);
  };

  if (done) {
    return (
      <motion.div
        className="tcs-email-success"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      >
        <div className="tcs-email-success-icon">✓</div>
        <div>
          <div className="tcs-email-success-title">You're on the list.</div>
          <div className="tcs-email-success-sub">We'll signal you at launch.</div>
        </div>
      </motion.div>
    );
  }

  return (
    <form className="tcs-email-form" onSubmit={submit}>
      <div className="tcs-email-input-wrap">
        <svg className="tcs-email-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="4" width="20" height="16" rx="3" />
          <path d="m2 7 10 7 10-7" />
        </svg>
        <input
          type="email" value={email} onChange={e => setEmail(e.target.value)}
          placeholder="Enter your work email"
          className="tcs-email-input"
          data-testid="team-notify-email"
        />
        <div className="tcs-email-cursor" />
      </div>

      <motion.button
        type="submit"
        className={`tcs-email-btn ${burst ? 'tcs-email-btn--burst' : ''}`}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        data-testid="team-notify-submit"
      >
        <span className="tcs-email-btn-text">NOTIFY ME</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
        <div className="tcs-email-btn-sweep" />
      </motion.button>
    </form>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// SCRAMBLE HOOK
// ═══════════════════════════════════════════════════════════════════════════
const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789█▓░▄▀';
function useScramble(text: string, delay = 0): string {
  const [out, setOut] = useState('');
  useEffect(() => {
    let i = 0, tick = 0;
    const t = setTimeout(() => {
      const id = setInterval(() => {
        tick++;
        if (tick % 2 === 0 && i < text.length) i++;
        setOut(
          text.slice(0, i) +
          Array.from({ length: text.length - i }, (_, j) =>
            text[i + j] === ' ' ? ' ' : CHARSET[Math.floor(Math.random() * CHARSET.length)]
          ).join('')
        );
        if (i >= text.length) clearInterval(id);
      }, 35);
      return () => clearInterval(id);
    }, delay);
    return () => clearTimeout(t);
  }, [text, delay]);
  return out;
}

// ═══════════════════════════════════════════════════════════════════════════
// PARALLAX LAYER
// ═══════════════════════════════════════════════════════════════════════════
function useParallax(strength: number) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 40, damping: 20 });
  const sy = useSpring(my, { stiffness: 40, damping: 20 });
  const x  = useTransform(sx, v => v * strength);
  const y  = useTransform(sy, v => v * strength);
  return { x, y, raw: { mx, my } };
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
export default function TeamComingSoon() {
  const [loaded, setLoaded] = useState(false);
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const rootRef    = useRef<HTMLDivElement>(null);
  const cameraRef  = useRef<HTMLDivElement>(null);
  const countdown  = useCountdown(LAUNCH_DATE);

  // Scramble text
  const h1 = useScramble('TEAM SETUP', loaded ? 200 : 99999);
  const h2 = useScramble('IS COMING', loaded ? 500 : 99999);

  // Parallax layers (different strengths = different depths)
  const layer1 = useParallax(-8);   // far stars
  const layer2 = useParallax(-4);   // horizon
  const layer3 = useParallax(-1.5); // command room
  const layer4 = useParallax(2);    // hologram (moves opposite)
  const layer5 = useParallax(4);    // UI cards

  // Mouse tracking
  const onMouseMove = useCallback((e: React.MouseEvent) => {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left - rect.width  / 2) / (rect.width  / 2);
    const ny = (e.clientY - rect.top  - rect.height / 2) / (rect.height / 2);
    layer1.raw.mx.set(nx); layer1.raw.my.set(ny);
    layer2.raw.mx.set(nx); layer2.raw.my.set(ny);
    layer3.raw.mx.set(nx); layer3.raw.my.set(ny);
    layer4.raw.mx.set(nx); layer4.raw.my.set(ny);
    layer5.raw.mx.set(nx); layer5.raw.my.set(ny);
  }, [layer1, layer2, layer3, layer4, layer5]);

  // GSAP camera drift
  useEffect(() => {
    if (!loaded || !cameraRef.current) return;
    const tl = gsap.timeline({ repeat: -1, yoyo: true });
    tl.to(cameraRef.current, {
      scale: 1.012, x: 4, y: -3, rotation: 0.15,
      duration: 14, ease: 'sine.inOut',
    }).to(cameraRef.current, {
      scale: 1.006, x: -5, y: 2, rotation: -0.1,
      duration: 12, ease: 'sine.inOut',
    }).to(cameraRef.current, {
      scale: 1.01, x: 2, y: -5, rotation: 0.08,
      duration: 15, ease: 'sine.inOut',
    });
    return () => { tl.kill(); };
  }, [loaded]);

  // ── Lenis smooth scroll + GSAP ScrollTrigger (Challenges pattern) ──────────
  useEffect(() => {
    if (!loaded) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    } as ConstructorParameters<typeof Lenis>[0]);

    const raf = (time: number) => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time: number) => { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);

    // Scroll progress bar
    gsap.to('.tcs-scroll-progress', {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: rootRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
      },
    });

    // Parallax depth: planet shifts on scroll
    gsap.to('.tcs-layer--2', {
      yPercent: 25,
      ease: 'none',
      scrollTrigger: { trigger: rootRef.current, start: 'top top', end: 'bottom top', scrub: true },
    });

    // God rays intensify on scroll
    gsap.to('.tcs-god-rays', {
      opacity: 1.8,
      ease: 'none',
      scrollTrigger: { trigger: rootRef.current, start: 'top top', end: '50% top', scrub: true },
    });

    // Footer capsules reveal on scroll
    gsap.fromTo('.tcs-capsule',
      { y: 30, opacity: 0 },
      {
        y: 0, opacity: 1,
        stagger: 0.08,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.tcs-footer',
          start: 'top 90%',
          toggleActions: 'play none none reverse',
        },
      }
    );

    return () => {
      lenis.destroy();
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, [loaded]);

  return (
    <div className="tcs-root" ref={rootRef} onMouseMove={onMouseMove} data-testid="team-coming-soon">

      {/* Scroll progress bar (Challenges pattern) */}
      <div className="tcs-scroll-progress" />

      {/* Loading Screen */}
      <AnimatePresence>
        {!loaded && <LoadingScreen key="loader" onDone={() => setLoaded(true)} />}
      </AnimatePresence>

      {/* ── Camera wrapper (GSAP drift) ── */}
      <div className="tcs-camera" ref={cameraRef}>

        {/* ── Layer 1: Far stars (background canvas) ── */}
        <motion.div className="tcs-layer tcs-layer--1" style={{ x: layer1.x, y: layer1.y }}>
          <BackgroundCanvas />
        </motion.div>

        {/* ── Layer 2: Planet horizon ── */}
        <motion.div className="tcs-layer tcs-layer--2" style={{ x: layer2.x, y: layer2.y }}>
          <div className="tcs-planet" />
          <div className="tcs-planet-atmosphere" />
          <div className="tcs-horizon-glow" />
        </motion.div>

        {/* ── Layer 3: Command room environment ── */}
        <motion.div className="tcs-layer tcs-layer--3" style={{ x: layer3.x, y: layer3.y }}>
          <div className="tcs-room-floor" />
          <div className="tcs-room-ceiling-ring" />
          <div className="tcs-room-grid" />
          <div className="tcs-god-rays" />
          <div className="tcs-fog" />
        </motion.div>

        {/* ── Scanlines overlay ── */}
        <div className="tcs-scanlines" />

        {/* ── Context banner ── */}
        <AnimatePresence>
          {loaded && (
            <motion.div
              className="tcs-topbar"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.7, ease: [0.25, 1, 0.5, 1] }}
            >
              <div className="tcs-topbar-left">
                <span className="tcs-topbar-label">TEAM SETUP MODULE</span>
                <span className="tcs-topbar-slash">/// COMING SOON</span>
              </div>
              <div className="tcs-dev-badge">
                <div className="tcs-dev-dot" />
                <div className="tcs-dev-radar" />
                <span>IN DEVELOPMENT</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ══════════════════════════════════════════════════════
            MAIN CONTENT GRID
        ══════════════════════════════════════════════════════ */}
        <AnimatePresence>
          {loaded && (
            <main className="tcs-main">

              {/* ── LEFT COLUMN ── */}
              <motion.section
                className="tcs-left"
                style={{ x: layer3.x, y: layer3.y }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                <motion.div className="tcs-eyebrow"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4, duration: 0.7 }}
                >
                  THE FOUNDATION OF A HEALTHIER
                </motion.div>

                <h1 className="tcs-headline">
                  <motion.span className="tcs-headline-1"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5, duration: 0.5 }}
                  >
                    {h1 || 'TEAM SETUP'}
                  </motion.span>
                  <motion.span className="tcs-headline-2"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6, duration: 0.5 }}
                  >
                    {h2 || 'IS COMING'}
                  </motion.span>
                </h1>

                <motion.p className="tcs-desc"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8, duration: 0.7 }}
                >
                  Build your team. Invite members. Assign roles.<br />
                  Create a culture of movement that lasts.
                </motion.p>

                {/* Countdown */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.0, duration: 0.7 }}
                >
                  <div className="tcs-launch-label">LAUNCHING IN ///</div>
                  <div className="tcs-countdown">
                    <FlipUnit value={countdown.days}    label="DAYS" />
                    <div className="tcs-cd-sep">:</div>
                    <FlipUnit value={countdown.hours}   label="HOURS" />
                    <div className="tcs-cd-sep">:</div>
                    <FlipUnit value={countdown.minutes} label="MIN" />
                    <div className="tcs-cd-sep">:</div>
                    <FlipUnit value={countdown.seconds} label="SEC" />
                  </div>
                </motion.div>

                {/* Email */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2, duration: 0.7 }}
                >
                  <div className="tcs-email-label">BE THE FIRST TO KNOW</div>
                  <EmailSection />
                  <div className="tcs-no-spam">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="11" height="11">
                      <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    No spam. Only launch updates.
                  </div>
                </motion.div>
              </motion.section>

              {/* ── CENTER: HOLOGRAM ── */}
              <motion.section
                className="tcs-center"
                style={{ x: layer4.x, y: layer4.y }}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5, duration: 1.0, ease: [0.25, 1, 0.5, 1] }}
              >
                {/* Floating glass panel */}
                <motion.div
                  className="tcs-panel"
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <div className="tcs-panel-corner tcs-panel-corner--tl" />
                  <div className="tcs-panel-corner tcs-panel-corner--tr" />
                  <div className="tcs-panel-corner tcs-panel-corner--bl" />
                  <div className="tcs-panel-corner tcs-panel-corner--br" />
                  <div className="tcs-panel-scan" />
                  <div className="tcs-panel-flicker" />

                  <div className="tcs-panel-header">
                    <span className="tcs-panel-title">TEAM SETUP</span>
                    <span className="tcs-panel-status">INITIATING…</span>
                  </div>

                  {/* Team icon */}
                  <div className="tcs-team-icon">
                    <svg viewBox="0 0 80 60" fill="none" stroke="currentColor" strokeWidth="1.2">
                      <circle cx="40" cy="18" r="9" strokeOpacity="0.9" />
                      <path d="M22 56c0-9.94 8.06-18 18-18s18 8.06 18 18" strokeOpacity="0.9" />
                      <circle cx="16" cy="22" r="7" strokeOpacity="0.55" />
                      <path d="M2 56c0-7.73 6.27-14 14-14" strokeOpacity="0.55" />
                      <circle cx="64" cy="22" r="7" strokeOpacity="0.55" />
                      <path d="M78 56c0-7.73-6.27-14-14-14" strokeOpacity="0.55" />
                    </svg>
                  </div>

                  {/* Hologram */}
                  <HologramCanvas />

                  {/* Progress */}
                  <div className="tcs-panel-progress">
                    <div className="tcs-panel-progress-header">
                      <span>CONFIGURING MODULES</span>
                      <motion.span
                        className="tcs-panel-progress-pct"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.5 }}
                      >
                        68%
                      </motion.span>
                    </div>
                    <div className="tcs-panel-progress-track">
                      <motion.div
                        className="tcs-panel-progress-fill"
                        initial={{ width: '0%' }}
                        animate={{ width: '68%' }}
                        transition={{ delay: 1.6, duration: 1.5, ease: [0.25, 1, 0.5, 1] }}
                      />
                      <div className="tcs-panel-progress-head" style={{ left: '68%' }} />
                    </div>
                  </div>
                </motion.div>

                {/* World map below panel */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.4, duration: 0.8 }}
                >
                  <WorldMap />
                </motion.div>
              </motion.section>

              {/* ── RIGHT: FEATURE MODULES ── */}
              <motion.section
                className="tcs-right"
                style={{ x: layer5.x, y: layer5.y }}
              >
                {MODULES.map((mod, i) => (
                  <ModuleCard
                    key={mod.id} mod={mod} index={i}
                    active={activeModule === mod.id}
                    onHover={setActiveModule}
                  />
                ))}

                {/* Launch estimate */}
                <motion.div
                  className="tcs-launch-card"
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1.2, duration: 0.7 }}
                  whileHover={{ scale: 1.02 }}
                >
                  <motion.div
                    className="tcs-launch-rocket"
                    animate={{ y: [0, -4, 0], rotate: [0, 2, -2, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    🚀
                  </motion.div>
                  <div>
                    <div className="tcs-launch-est">ESTIMATED LAUNCH</div>
                    <div className="tcs-launch-q">Q3 2025</div>
                    <div className="tcs-launch-note">Great things are<br />on the horizon.</div>
                  </div>
                </motion.div>
              </motion.section>
            </main>
          )}
        </AnimatePresence>

        {/* ── BOTTOM FEATURE STRIP ── */}
        <AnimatePresence>
          {loaded && (
            <motion.footer
              className="tcs-footer"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.5, duration: 0.7 }}
            >
              {BOTTOM_FEATURES.map((f, i) => (
                <motion.div
                  key={i}
                  className="tcs-capsule"
                  whileHover={{ y: -3, boxShadow: `0 8px 24px rgba(200,241,53,0.12)` }}
                  transition={{ duration: 0.25 }}
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <motion.span
                    className="tcs-capsule-icon"
                    whileHover={{ rotate: 15, scale: 1.2 }}
                    transition={{ type: 'spring', stiffness: 400 }}
                  >
                    {f.icon}
                  </motion.span>
                  <div>
                    <div className="tcs-capsule-label">{f.label}</div>
                    <div className="tcs-capsule-sub">{f.sub}</div>
                  </div>
                </motion.div>
              ))}

              <div className="tcs-scroll-hint">
                <motion.svg
                  viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                  width="16" height="16"
                  animate={{ y: [0, 4, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <path d="M12 5v14M5 12l7 7 7-7" />
                </motion.svg>
                <span>SCROLL TO DISCOVER</span>
              </div>
            </motion.footer>
          )}
        </AnimatePresence>
      </div>{/* /camera */}
    </div>
  );
}
