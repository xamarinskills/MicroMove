import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  Award, 
  Lock, 
  Sparkles, 
  Lightbulb, 
  AlertTriangle, 
  ArrowRight, 
  CheckCircle2, 
  Activity, 
  RefreshCw 
} from 'lucide-react';
import './Progress.css';

// Register GSAP ScrollTrigger plugin
gsap.registerPlugin(ScrollTrigger);

// ────────────────────────────────────────────────────────────────────
// 1. CANVAS PARTICLE SYSTEM (50 floating dots with Perlin-like drift)
// ────────────────────────────────────────────────────────────────────
interface Particle {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  size: number;
  speedX: number;
  speedY: number;
  angleX: number;
  angleY: number;
  opacity: number;
}

const ParticleCanvas: React.FC<{ mousePos: { x: number; y: number } }> = ({ mousePos }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    // Initialize exactly 50 particles
    const particleCount = 50;
    particles.current = [];
    for (let i = 0; i < particleCount; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      particles.current.push({
        x,
        y,
        baseX: x,
        baseY: y,
        size: Math.random() * 2 + 1, // 1px to 3px size
        speedX: Math.random() * 0.4 - 0.2,
        speedY: Math.random() * 0.4 - 0.2,
        angleX: Math.random() * Math.PI * 2,
        angleY: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.2 + 0.1, // Opacity between 0.1 and 0.3
      });
    }

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Parallax shifts based on mouse position (factor 0.02)
      const mouseParallaxX = mousePos.x * -0.02;
      const mouseParallaxY = mousePos.y * -0.02;

      particles.current.forEach((p) => {
        // Apply Perlin-like sine/cosine drift over time
        p.angleX += 0.002;
        p.angleY += 0.003;

        const driftX = Math.sin(p.angleX) * 0.25;
        const driftY = Math.cos(p.angleY) * 0.25;

        // Update positions
        p.x += p.speedX + driftX;
        p.y += p.speedY + driftY;

        // Wrap around boundaries
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        // Render dot
        ctx.beginPath();
        // Base coordinate + mouse parallax offset
        ctx.arc(
          p.x + mouseParallaxX, 
          p.y + mouseParallaxY, 
          p.size, 
          0, 
          Math.PI * 2
        );
        ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
        ctx.shadowBlur = 4;
        ctx.shadowColor = '#81c784';
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [mousePos]);

  return (
    <canvas 
      ref={canvasRef} 
      style={{ 
        position: 'fixed', 
        inset: 0, 
        zIndex: 0, 
        pointerEvents: 'none',
        opacity: 0
      }} 
      className="particles-fade-in"
    />
  );
};

// ────────────────────────────────────────────────────────────────────
// 2. DATA TYPES AND STATIC CONTENT
// ────────────────────────────────────────────────────────────────────
interface Badge {
  id: number;
  name: string;
  earnedDate?: string;
  locked: boolean;
  progress: number; // Percentage
  type: 'yellow' | 'green' | 'locked';
}

const BADGES: Badge[] = [
  { id: 1, name: 'Desk Breaker', earnedDate: '1 Jul', locked: false, progress: 100, type: 'yellow' },
  { id: 2, name: 'First Step', earnedDate: '21 Jun', locked: false, progress: 100, type: 'green' },
  { id: 3, name: '7-Day Streak', locked: true, progress: 40, type: 'locked' },
  { id: 4, name: '30-Day Streak', locked: true, progress: 15, type: 'locked' },
  { id: 5, name: 'Perfect Day', locked: true, progress: 85, type: 'locked' },
  { id: 6, name: 'Posture Pro', locked: true, progress: 60, type: 'locked' },
  { id: 7, name: 'Stretch Master', locked: true, progress: 45, type: 'locked' },
  { id: 8, name: 'Hydration Hero', locked: true, progress: 20, type: 'locked' },
  { id: 9, name: 'Early Bird', locked: true, progress: 0, type: 'locked' },
  { id: 10, name: 'Night Owl', locked: true, progress: 10, type: 'locked' },
];

interface Insight {
  id: number;
  title: string;
  subtitle: string;
  body: string;
  type: 'info' | 'warning';
}

const INSIGHTS: Insight[] = [
  {
    id: 1,
    title: 'Thursday is your power day',
    subtitle: '30% completion rate',
    body: 'You complete the highest percentage of your breaks on Thursdays. Consider scheduling your key focus breaks on this day.',
    type: 'info',
  },
  {
    id: 2,
    title: "De Quervain's Tenosynovitis relief is lagging",
    subtitle: 'needs attention',
    body: "You haven't completed any targeted exercises for your De Quervain's Tenosynovitis in the last 7 days. Try scheduling a quick neck or shoulder break today.",
    type: 'warning',
  },
];

interface Category {
  name: string;
  percentage: number;
  count: number;
  color: string;
}

const CATEGORIES: Category[] = [
  { name: 'Breathing', percentage: 30, count: 6, color: '#cddc39' }, // yellow-green
  { name: 'Neck & Shoulders', percentage: 30, count: 6, color: '#4caf50' }, // green
  { name: 'Back & Core', percentage: 0, count: 0, color: '#9c27b0' }, // purple
  { name: 'Legs & Circulation', percentage: 5, count: 1, color: '#ff9800' }, // orange
  { name: 'Mobility & Joints', percentage: 30, count: 7, color: '#2196f3' }, // blue
];

// ────────────────────────────────────────────────────────────────────
// MAIN PROGRESS PAGE COMPONENT
// ────────────────────────────────────────────────────────────────────
export default function ProgressPage() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [activeTooltip, setActiveTooltip] = useState<{
    category: Category;
    x: number;
    y: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);
  const card3Ref = useRef<HTMLDivElement>(null);

  // Track global mouse position for parallax/canvas
  useEffect(() => {
    const handleMouseMoveGlobal = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });

      // Update cursor glow CSS variables
      document.documentElement.style.setProperty('--mouse-x', `${e.clientX}px`);
      document.documentElement.style.setProperty('--mouse-y', `${e.clientY}px`);
    };

    window.addEventListener('mousemove', handleMouseMoveGlobal);
    return () => window.removeEventListener('mousemove', handleMouseMoveGlobal);
  }, []);

  // GSAP animations for Page Load + Parallax Scroll + Velocity-based Tilt
  useEffect(() => {
    // 1. Fade-in background particles slowly
    gsap.to('.particles-fade-in', {
      opacity: 1,
      duration: 2,
      ease: 'power1.out',
    });

    // 2. Card stagger reveal from bottom
    const cards = [card1Ref.current, card2Ref.current, card3Ref.current].filter(Boolean);
    gsap.fromTo(
      cards,
      { y: 60, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.15,
        ease: 'power3.out',
        onComplete: () => {
          // Add breathing glow to cards after complete entry
          cards.forEach((card) => {
            if (card) card.classList.add('card-breathing-pulse');
          });
        },
      }
    );

    // 3. Scroll-driven parallax & velocity tilt using GSAP ScrollTrigger
    cards.forEach((card) => {
      if (!card) return;

      // Parallax: Card moves at 0.9x scroll speed
      gsap.to(card, {
        y: () => -window.scrollY * 0.05,
        ease: 'none',
        scrollTrigger: {
          trigger: card,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });

      // Velocity-based Tilt (max 3deg) on scroll
      let proxy = { skewY: 0 };
      const skewSetter = gsap.quickSetter(card, 'skewY', 'deg');
      const clamp = gsap.utils.clamp(-3, 3); // clamp between -3 and 3 degrees

      ScrollTrigger.create({
        onUpdate: (self) => {
          const skew = clamp(self.getVelocity() / 300);
          // Only tilt if user does not prefer reduced motion
          if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            gsap.to(proxy, {
              skewY: skew,
              duration: 0.3,
              ease: 'power3.out',
              overwrite: 'auto',
              onUpdate: () => skewSetter(proxy.skewY),
            });
          }
        },
      });
    });

    return () => {
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, []);

  // Typewriter text animation component helper
  const TypewriterText: React.FC<{ text: string }> = ({ text }) => {
    const words = useMemo(() => text.split(' '), [text]);
    return (
      <span style={{ display: 'inline-flex', flexWrap: 'wrap' }}>
        {words.map((word, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.25,
              delay: idx * 0.02 + 0.4,
              ease: 'easeOut',
            }}
            className="inline-block"
            style={{ marginRight: '4px' }}
          >
            {word}
          </motion.span>
        ))}
      </span>
    );
  };

  // Center Total breaks count-up
  const [totalBreaksCount, setTotalBreaksCount] = useState(0);
  useEffect(() => {
    let startTimestamp: number | null = null;
    const duration = 1500; // 1.5s
    const target = 20;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setTotalBreaksCount(Math.floor(progress * target));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, []);

  // view all badges click handler (ripple animation)
  const handleBadgeBtnClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const button = e.currentTarget;
    const circle = document.createElement('span');
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;

    const rect = button.getBoundingClientRect();
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${e.clientX - rect.left - radius}px`;
    circle.style.top = `${e.clientY - rect.top - radius}px`;
    circle.classList.add('click-ripple');

    const ripple = button.getElementsByClassName('click-ripple')[0];
    if (ripple) {
      ripple.remove();
    }
    button.appendChild(circle);
  };

  // SVG Donut Calculations
  const radius = 70;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;

  // Compute start coordinates & percentage offsets
  let accumulatedPercent = 0;
  const segments = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const strokeDashoffset = circumference - (circumference * cat.percentage) / 100;
      const rotation = (accumulatedPercent * 360) / 100 - 90;
      accumulatedPercent += cat.percentage;
      return {
        ...cat,
        strokeDashoffset,
        rotation,
      };
    });
  }, [circumference]);

  return (
    <div className="progress-page-container min-h-screen pb-16" ref={containerRef}>
      {/* Visual System overlays */}
      <ParticleCanvas mousePos={mousePos} />
      <div className="progress-radial-overlay" />
      <div className="progress-scanlines" />

      {/* Floating Cursor Glow */}
      {!window.matchMedia('(prefers-reduced-motion: reduce)').matches && (
        <div className="cursor-glow" />
      )}

      {/* Page Header */}
      <div className="relative z-10 max-w-[1200px] mx-auto px-6 pt-12 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="pg-mono uppercase tracking-wider block mb-1">Wellness Diagnostics & Analytics</span>
          <h1 className="text-4xl font-extrabold text-[#e8f5e9] tracking-tight">Active Progress Metrics</h1>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => window.location.reload()} 
            className="flex items-center gap-2 px-4 py-2 border border-white/10 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-xs font-medium cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Re-trigger Entry
          </button>
        </div>
      </div>

      <div className="progress-3card-layout relative z-10">
        
        {/* ────────────────────────────────────────────────────────────────────
            ROW 1: MILESTONE BADGES CARD (100% width)
            ──────────────────────────────────────────────────────────────────── */}
        <div 
          ref={card1Ref} 
          className="pg-glass-card row-1-badges"
        >
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <motion.div 
              initial={{ opacity: 0, x: -20, skewX: -5 }}
              animate={{ opacity: 1, x: 0, skewX: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            >
              <h2 className="pg-title flex items-center gap-2">
                <Award className="w-6 h-6 text-[#81c784]" /> Milestone Achievements
              </h2>
              <p className="pg-subtitle mt-1">Track and display your active workspace streak and wellness badges</p>
            </motion.div>
            
            <button 
              className="view-all-badges-btn"
              onClick={handleBadgeBtnClick}
            >
              <span>View All Badges</span>
              <ArrowRight className="w-4 h-4 arrow-icon" />
            </button>
          </div>

          {/* Hexagonal Badges wave reveal */}
          <div className="badges-container">
            {BADGES.map((badge, index) => (
              <motion.div
                key={badge.id}
                className="badge-item-wrapper"
                initial={{ opacity: 0, scale: 0.5, rotateY: 180 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                transition={{ 
                  duration: 0.6, 
                  delay: index * 0.08 + 0.2, 
                  type: 'spring',
                  stiffness: 100
                }}
              >
                {/* Badge hexagon visual */}
                <div className={`hexagon-wrapper ${badge.locked ? 'hexagon-locked shake-hover' : ''} ${badge.type === 'yellow' ? 'hexagon-earned-yellow' : ''} ${badge.type === 'green' ? 'hexagon-earned-green' : ''}`}>
                  {!badge.locked && <div className="badge-aura" />}
                  
                  {/* Shimmer Light sweep */}
                  {!badge.locked && (
                    <div className="shimmer-sweep">
                      <div className="shimmer-line" />
                    </div>
                  )}

                  <svg viewBox="0 0 100 100" className="hexagon-svg">
                    <polygon 
                      points="50 3, 93 25, 93 75, 50 97, 7 75, 7 25" 
                      className="hexagon-bg"
                    />
                  </svg>

                  {/* Icon/Status overlay inside hexagon */}
                  {badge.locked ? (
                    <Lock className="w-5 h-5 badge-lock-icon" />
                  ) : (
                    <span className="text-xl relative z-10">{badge.type === 'yellow' ? '🏆' : '🌱'}</span>
                  )}
                </div>

                {/* Info & Micro Progress */}
                <span className="text-[11px] font-semibold mt-3 text-white/90 truncate max-w-[84px] block">
                  {badge.name}
                </span>
                
                {badge.earnedDate ? (
                  <span className="text-[9px] text-amber-200/70 font-mono mt-0.5">
                    {badge.earnedDate}
                  </span>
                ) : (
                  <div className="badge-progress-container">
                    <div 
                      className="badge-progress-fill bg-emerald-500/60"
                      style={{ width: `${badge.progress}%` }}
                    />
                  </div>
                )}
                {badge.locked && (
                  <span className="text-[8px] text-white/40 font-mono mt-1">
                    {badge.progress}%
                  </span>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {/* ────────────────────────────────────────────────────────────────────
            ROW 2 (50/50 Split)
            ──────────────────────────────────────────────────────────────────── */}
        <div className="row-2-grid">

          {/* AI PROGRESS INSIGHTS CARD */}
          <div 
            ref={card2Ref} 
            className="pg-glass-card flex flex-col justify-between"
          >
            {/* Header with LIVE badge */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="pg-title flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#81c784]" /> AI Progress Insights
                </h2>
                <div className="live-pill">
                  <div className="live-dot">
                    <div className="live-dot-pulse" />
                  </div>
                  <span className="text-[9px] uppercase tracking-widest font-mono text-[#81c784] font-bold">Live</span>
                </div>
              </div>
              <p className="pg-subtitle -mt-3 mb-8">Generated dynamically from your behavior patterns</p>

              {/* Insights List */}
              <div className="flex flex-col gap-5">
                {INSIGHTS.map((insight, idx) => (
                  <motion.div
                    key={insight.id}
                    className={`insight-card ${
                      insight.type === 'info' ? 'insight-border-blue' : 'insight-border-orange'
                    }`}
                    initial={{ rotateX: 15, opacity: 0 }}
                    animate={{ rotateX: 0, opacity: 1 }}
                    transition={{ duration: 0.5, delay: idx * 0.2 + 0.3 }}
                  >
                    {/* Left vertical border draw itself simulation */}
                    <motion.div 
                      initial={{ height: '0%' }}
                      animate={{ height: '100%' }}
                      transition={{ duration: 0.6, ease: 'easeInOut', delay: idx * 0.2 + 0.4 }}
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: '3px',
                        backgroundColor: insight.type === 'info' ? 'var(--bio-info)' : 'var(--bio-warning)'
                      }}
                    />

                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {insight.type === 'info' ? (
                          <Lightbulb className="w-5 h-5 text-blue-400" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-orange-400 warning-pulse-icon" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <h3 className="text-sm font-bold text-white/95">{insight.title}</h3>
                          <span className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded ${
                            insight.type === 'info' 
                              ? 'bg-blue-500/10 text-blue-300' 
                              : 'bg-orange-500/10 text-orange-300'
                          }`}>
                            {insight.subtitle}
                          </span>
                        </div>
                        <p className="pg-body mt-2 text-white/70">
                          <TypewriterText text={insight.body} />
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* BREAK CATEGORY BREAKDOWN CARD */}
          <div 
            ref={card3Ref} 
            className="pg-glass-card"
          >
            {/* Header */}
            <div className="mb-6">
              <h2 className="pg-title">Break Category Breakdown</h2>
              <p className="pg-subtitle mt-1">Distribution of breaks by body movement zone</p>
            </div>

            {/* Donut Content Layout */}
            <div className="flex flex-col sm:flex-row items-center gap-8 mt-6">
              
              {/* Donut SVG Display */}
              <div className="donut-svg-container flex-shrink-0">
                <svg width="200" height="200" className="relative z-10">
                  <AnimatePresence>
                    {segments.map((seg, idx) => {
                      if (seg.percentage === 0) {
                        // Empty 0% rotation dashed outline helper
                        return (
                          <circle
                            key={seg.name}
                            cx="100"
                            cy="100"
                            r={radius}
                            className="empty-dashed-circle"
                          />
                        );
                      }

                      return (
                        <motion.circle
                          key={seg.name}
                          cx="100"
                          cy="100"
                          r={radius}
                          className="donut-segment"
                          style={{ '--segment-color': seg.color } as React.CSSProperties}
                          stroke={seg.color}
                          strokeDasharray={circumference}
                          initial={{ strokeDashoffset: circumference }}
                          animate={{ strokeDashoffset: seg.strokeDashoffset }}
                          transition={{ 
                            duration: 1.0, 
                            delay: idx * 0.1 + 0.3,
                            ease: 'easeOut'
                          }}
                          transform={`rotate(${seg.rotation} 100 100)`}
                          onMouseEnter={(e) => {
                            setActiveTooltip({
                              category: seg,
                              x: e.clientX,
                              y: e.clientY
                            });
                          }}
                          onMouseMove={(e) => {
                            // Apply parallax drift to tooltip following mouse
                            if (activeTooltip) {
                              setActiveTooltip({
                                ...activeTooltip,
                                x: e.clientX,
                                y: e.clientY
                              });
                            }
                          }}
                          onMouseLeave={() => setActiveTooltip(null)}
                        />
                      );
                    })}
                  </AnimatePresence>
                </svg>

                {/* Donut Center Count Up */}
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                  <span className="text-3xl font-extrabold text-white" style={{ lineHeight: 1 }}>
                    {totalBreaksCount}
                  </span>
                  <span className="text-[10px] uppercase font-mono text-white/50 tracking-wider" style={{ marginTop: '4px' }}>
                    Breaks
                  </span>
                </div>
              </div>

              {/* Interactive Legends */}
              <div className="flex-1 w-full flex flex-col gap-4">
                {CATEGORIES.map((cat, index) => (
                  <motion.div
                    key={cat.name}
                    className="flex flex-col w-full cursor-pointer hover:bg-white/5 p-1.5 rounded-lg transition-colors"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.08 + 0.4 }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span 
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-xs font-semibold text-white/80">{cat.name}</span>
                      </div>
                      <span className="pg-mono">{cat.percentage}%</span>
                    </div>

                    {/* Progress Fill Indicator */}
                    <div className="legend-progress-container">
                      <motion.div
                        className="legend-progress-bar"
                        style={{ backgroundColor: cat.color }}
                        initial={{ width: '0%' }}
                        animate={{ width: `${cat.percentage}%` }}
                        transition={{ duration: 1.0, delay: index * 0.08 + 0.6 }}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>

            </div>
          </div>

        </div>

      </div>

      {/* Tooltip Overlay */}
      {activeTooltip && (
        <div 
          className="glass-tooltip"
          style={{
            // Offset coordinates for tooltip parallax float
            left: activeTooltip.x + 15,
            top: activeTooltip.y + 15,
          }}
        >
          <span className="font-bold flex items-center gap-1.5">
            <span 
              className="w-2 h-2 rounded-full inline-block"
              style={{ backgroundColor: activeTooltip.category.color }}
            />
            {activeTooltip.category.name}
          </span>
          <span className="text-white/60 font-mono text-[10px] mt-0.5">
            {activeTooltip.category.count} breaks recorded ({activeTooltip.category.percentage}%)
          </span>
        </div>
      )}
    </div>
  );
}
