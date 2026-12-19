import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'framer-motion'
import { useEffectiveReduceMotion } from '../../hooks/useEffectiveReduceMotion'
import LottieRaw from 'lottie-react'
const Lottie = (LottieRaw as any).default || LottieRaw
import {
  AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

import { useDashboard } from '../../hooks/useDashboard'
import { useBadges } from '../../hooks/useBadges'
import { api, ROUTES } from '../../lib/api'
import PainTracker from '../../components/dashboard/PainTracker'
import UpgradeBanner from '../../components/UpgradeBanner'
import { SkeletonBox } from '../../components/Skeletons'
import { FocusScoreModal } from '../../components/dashboard/FocusScoreModal'
import { HealthScoreModal } from '../../components/dashboard/HealthScoreModal'
import { Play, Activity, Droplets, Target } from 'lucide-react'
import EmptyStateKpiGrid, { KpiEmptyCard, EmptyKpiCardData } from '../../components/dashboard/EmptyStateKpiGrid'
import { NextBreakStatusCard } from '../../components/dashboard/NextBreakStatusCard'
import { slugifyExerciseName } from '../../utils/slugify'
import { useStartBreak } from '../../hooks/useStartBreak'

import heroCharacter from '../../assets/hero-character.png'
import bodyDiagramBackNeon from '../../assets/body-diagram-back-neon.png'
import footerBannerBg from '../../assets/footer-banner-bg.png'

// Body region neon diagrams
import pelvicAndHipImg from '../../assets/pelvic-and-hip.png'
import wristsAndForearmsImg from '../../assets/wristsand-forearms.png'
import upperAndLowerLegsImg from '../../assets/upper-and-lower-legs.png'
import thoracicSpineAndUpperBackImg from '../../assets/thoracic-spine-and-upper-back.png'
import neckZoneImg from '../../assets/neck-zone.png'
import lumbarSpineAndLowerBackImg from '../../assets/lumbar-spine-and-lower-back.png'
import bothShoulderJointsImg from '../../assets/both-shoulder-joints.png'
import headZoneImg from '../../assets/head-zone.png'

// Normalizers for body region diagrams
const getRegionImage = (regionName: string) => {
  if (!regionName) return bodyDiagramBackNeon;
  const norm = regionName.toLowerCase().replace(/_/g, '-');

  if (norm.includes('pelvi') || norm.includes('hip')) return pelvicAndHipImg;
  if (norm.includes('wrist') || norm.includes('forearm')) return wristsAndForearmsImg;
  if (norm.includes('leg') || norm.includes('knee') || norm.includes('foot') || norm.includes('ankle')) return upperAndLowerLegsImg;
  if (norm.includes('thoracic') || norm.includes('upper-back') || norm.includes('thoracic-spine')) return thoracicSpineAndUpperBackImg;
  if (norm.includes('neck')) return neckZoneImg;
  if (norm.includes('lumbar') || norm.includes('lower-back') || norm.includes('lumbar-spine')) return lumbarSpineAndLowerBackImg;
  if (norm.includes('shoulder')) return bothShoulderJointsImg;
  if (norm.includes('head')) return headZoneImg;

  return bodyDiagramBackNeon;
}

const getExerciseRegionImage = (exerciseName: string, painTracker: any[]) => {
  if (!exerciseName) {
    if (painTracker && painTracker.length > 0) {
      const sortedPain = [...painTracker].sort((a: any, b: any) => (b.value || 0) - (a.value || 0));
      if (sortedPain[0]?.region) {
        return getRegionImage(sortedPain[0].region);
      }
    }
    return bodyDiagramBackNeon;
  }

  const name = exerciseName.toLowerCase();
  if (name.includes('shoulder') || name.includes('scapular') || name.includes('wall-angel')) return bothShoulderJointsImg;
  if (name.includes('neck') || name.includes('chin') || name.includes('cervical')) return neckZoneImg;
  if (name.includes('lumbar') || name.includes('lower back') || name.includes('cat-cow') || name.includes('spine')) return lumbarSpineAndLowerBackImg;
  if (name.includes('thoracic') || name.includes('upper back')) return thoracicSpineAndUpperBackImg;
  if (name.includes('wrist') || name.includes('finger') || name.includes('forearm') || name.includes('hand')) return wristsAndForearmsImg;
  if (name.includes('hip') || name.includes('glute') || name.includes('pelvic') || name.includes('thigh')) return pelvicAndHipImg;
  if (name.includes('leg') || name.includes('calf') || name.includes('ankle') || name.includes('quad') || name.includes('hamstring')) return upperAndLowerLegsImg;
  if (name.includes('eye') || name.includes('blink') || name.includes('focus') || name.includes('palming')) return headZoneImg;

  if (painTracker && painTracker.length > 0) {
    const sortedPain = [...painTracker].sort((a: any, b: any) => (b.value || 0) - (a.value || 0));
    if (sortedPain[0]?.region) {
      return getRegionImage(sortedPain[0].region);
    }
  }

  return bodyDiagramBackNeon;
}

import exShoulder from '../../assets/exercise-shoulder-blade-squeeze.png'
import exCervical from '../../assets/exercise-cervical-rotation.png'
import exSigh from '../../assets/exercise-physiological-sigh.png'

import lottieOnTrack from '../../assets/lottie-on-track-badge.json'
import lottieHydration from '../../assets/lottie-hydration-pro-badge.json'
import lottieStreak from '../../assets/lottie-streak-fire.json'
import lottieUnlock from '../../assets/lottie-badge-unlock.json'

import './Dashboard.css'
import './DashboardV2.css'
// @ts-ignore — plain JS component, props validated at runtime
import AIHealthCoachRaw from '../../components/AIHealthCoach/AIHealthCoach.jsx'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AIHealthCoach = AIHealthCoachRaw as any


// ── Types ─────────────────────────────────────────────────────────────────────
interface TodaySession {
  id: string
  exercise: string
  time: string
  duration_secs: number
  status: 'scheduled' | 'in_progress' | 'completed' | 'skipped' | 'cancelled'
}

// ── Health Score SVG Orb ─────────────────────────────────────────────────────
const CIRC = 2 * Math.PI * 54
function HealthOrb({ score }: { score: number | null }) {
  const reduceMotion = useEffectiveReduceMotion()
  const circRef = useRef<SVGCircleElement>(null)
  const [disp, setDisp] = useState(0)
  const safe = typeof score === 'number' && !isNaN(score) ? score : 0

  const color =
    safe >= 80 ? '#C8F135' :
      safe >= 60 ? '#35F1C8' :
        safe >= 40 ? '#F1A935' : '#F1358C'

  const label =
    safe >= 80 ? 'Great Job!' :
      safe >= 60 ? 'Good Work!' :
        safe >= 40 ? 'Keep Going' : 'Needs Work'

  useEffect(() => {
    if (reduceMotion) { setDisp(safe); return }
    let v = 0
    const id = setInterval(() => {
      v += 2
      if (v >= safe) { v = safe; clearInterval(id) }
      setDisp(v)
    }, 16)
    if (circRef.current) {
      const offset = CIRC * (1 - safe / 100)
      circRef.current.style.strokeDashoffset = String(CIRC)
      requestAnimationFrame(() => {
        if (circRef.current) {
          circRef.current.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(0.34,1.2,0.64,1)'
          circRef.current.style.strokeDashoffset = String(offset)
        }
      })
    }
    return () => clearInterval(id)
  }, [safe, reduceMotion])

  return (
    <div style={{ position: 'relative', width: 140, height: 140 }}>
      {/* Outer glow rings */}
      <div style={{
        position: 'absolute', inset: -12, borderRadius: '50%',
        background: `radial-gradient(circle, ${color}22 0%, transparent 65%)`,
        animation: 'dv2OrbPulse 3s ease-in-out infinite',
      }} />
      <svg width={140} height={140} viewBox="0 0 140 140" style={{ transform: 'rotate(-90deg)', position: 'relative', zIndex: 1 }}>
        {/* Outer decorative ring */}
        <circle cx={70} cy={70} r={64} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={1} strokeDasharray="4 6" />
        {/* Track */}
        <circle cx={70} cy={70} r={48} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={8} />
        {/* glow trail */}
        <circle cx={70} cy={70} r={48} fill="none" stroke={`${color}33`} strokeWidth={11}
          strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - safe / 100)} strokeLinecap="round" />
        {/* Main arc */}
        <circle ref={circRef} cx={70} cy={70} r={48} fill="none"
          stroke={color} strokeWidth={8} strokeLinecap="round"
          strokeDasharray={CIRC} strokeDashoffset={reduceMotion ? CIRC * (1 - safe / 100) : CIRC}
        />
      </svg>
      {/* Center content */}
      <div style={{
        position: 'absolute', inset: 0, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 2,
      }}>
        <div style={{ fontFamily: 'var(--dv2-font-display)', fontWeight: 900, fontSize: '2.2rem', letterSpacing: '-0.04em', lineHeight: 1, color: 'var(--dv2-text)' }}>{disp}</div>
        <div style={{ fontFamily: 'var(--dv2-font-body)', fontSize: '0.58rem', color: 'var(--dv2-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 2 }}>Health Score</div>
        <div style={{ fontFamily: 'var(--dv2-font-body)', fontSize: '0.65rem', fontWeight: 700, color, marginTop: 2 }}>{label}</div>
      </div>
    </div>
  )
}

// ── Hero Section ──────────────────────────────────────────────────────────────
function HeroSection({ data, hydrationData, onOpenHealthModal }: { data: any; hydrationData: any; onOpenHealthModal?: () => void }) {
  const stats = data?.stats
  const healthScore = data?.health_score?.score ?? null
  // Use real health score for circumference — only fallback if truly null (new user)
  const healthScoreForOrb = healthScore ?? 0
  const circumference = 2 * Math.PI * 54 // r=54
  const dashOffset = circumference - (circumference * healthScoreForOrb) / 100

  // Derive status values from real data instead of hardcoded strings
  const postureStatus = (() => {
    if (healthScore === null) return 'Not Yet Scored'
    if (healthScore >= 80) return 'Great'
    if (healthScore >= 60) return 'Good'
    if (healthScore >= 40) return 'Fair'
    return 'Needs Work'
  })()

  const activityStatus = (() => {
    const today = stats?.breaks_today ?? 0
    const target = stats?.breaks_target ?? 5
    if (target === 0) return 'Not Set'
    if (today >= target) return 'On Track'
    if (today >= target * 0.5) return 'Good'
    return 'Behind'
  })()

  const hydrationStatus = (() => {
    if (!hydrationData) return 'Not Logged'
    const { total_ml, goal_ml } = hydrationData
    if (!goal_ml || goal_ml === 0) return 'Not Logged'
    return total_ml >= goal_ml ? 'On Track' : 'Below Goal'
  })()


  // 1. Mouse & Spotlight values
  const containerRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useEffectiveReduceMotion()

  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const spotlightX = useMotionValue(0)
  const spotlightY = useMotionValue(0)

  // Responsive device checks
  const [isMobileDevice, setIsMobileDevice] = useState(false)
  useEffect(() => {
    const checkSize = () => {
      setIsMobileDevice(window.innerWidth <= 768)
    }
    checkSize()
    window.addEventListener('resize', checkSize)
    return () => window.removeEventListener('resize', checkSize)
  }, [])

  // Mouse move handlers
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || isMobileDevice) return
    const rect = containerRef.current.getBoundingClientRect()
    const xVal = (e.clientX - rect.left) / rect.width - 0.5
    const yVal = (e.clientY - rect.top) / rect.height - 0.5
    mouseX.set(xVal)
    mouseY.set(yVal)
    spotlightX.set(e.clientX - rect.left)
    spotlightY.set(e.clientY - rect.top)
  }

  const handleMouseLeave = () => {
    mouseX.set(0)
    mouseY.set(0)
    spotlightX.set(0)
    spotlightY.set(0)
  }

  // Right Card mouse tilt tracking
  const cardX = useMotionValue(0.5)
  const cardY = useMotionValue(0.5)

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || isMobileDevice) return
    const rect = cardRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    cardX.set(x)
    cardY.set(y)
  }

  const handleCardMouseLeave = () => {
    cardX.set(0.5)
    cardY.set(0.5)
  }

  // Springs configuration
  const springConfig = { stiffness: 100, damping: 20, mass: 0.8 }

  // Right card rotation springs
  const rotateX = useSpring(useTransform(cardY, [0, 1], [6, -6]), springConfig)
  const rotateY = useSpring(useTransform(cardX, [0, 1], [-6, 6]), springConfig)

  // Character displacement springs (max 4px displacement)
  const charX = useSpring(useTransform(mouseX, [-0.5, 0.5], [-3, 3]), springConfig)
  const charY = useSpring(useTransform(mouseY, [-0.5, 0.5], [-3, 3]), springConfig)

  // Character 3D rotation springs (max 5° rotation)
  const charRotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [2.5, -2.5]), springConfig)
  const charRotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-4, 4]), springConfig)

  // Health Score Orb displacement
  const orbX = useSpring(useTransform(mouseX, [-0.5, 0.5], [-2, 2]), springConfig)
  const orbY = useSpring(useTransform(mouseY, [-0.5, 0.5], [-2, 2]), springConfig)

  // Aura displacement
  const auraX = useSpring(useTransform(mouseX, [-0.5, 0.5], [-5, 5]), springConfig)
  const auraY = useSpring(useTransform(mouseY, [-0.5, 0.5], [-5, 5]), springConfig)

  // Spotlight gradient background style
  const spotlightBg = useTransform(
    [spotlightX, spotlightY],
    ([x, y]) => {
      if (x === 0 && y === 0) return 'radial-gradient(circle 250px at 50% 50%, rgba(65, 214, 240, 0.0), transparent 80%)'
      return `radial-gradient(circle 250px at ${x}px ${y}px, rgba(65, 214, 240, 0.07), transparent 80%)`
    }
  )

  // 2. Entrance Variants
  const textVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: 'easeOut' as any, delay: 0.1 }
    }
  }

  const charVariants = {
    hidden: { opacity: 0, y: 25, scale: 0.98 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.8, ease: 'easeOut' as any, delay: 0.3 }
    }
  }

  const auraVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.8, ease: 'easeOut' as any, delay: 0.5 }
    }
  }

  const groundVariants = {
    hidden: { opacity: 0, scale: 0.7 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.6, ease: 'easeOut' as any, delay: 0.6 }
    }
  }

  const statCardVariants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: (i: number) => ({
      opacity: 1,
      scale: 1,
      transition: { duration: 0.4, ease: 'easeOut' as any, delay: 0.8 + i * 0.1 }
    })
  }

  const statusCardVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.6, ease: 'easeOut' as any, delay: 1.1 }
    }
  }

  // Stable ambient particles definition
  const particles = [
    { id: 1, size: 4, left: '35%', top: '40%', delay: 0, duration: 8 },
    { id: 2, size: 3, left: '55%', top: '30%', delay: 1.5, duration: 10 },
    { id: 3, size: 5, left: '42%', top: '65%', delay: 3, duration: 9 },
    { id: 4, size: 2, left: '60%', top: '55%', delay: 4.5, duration: 11 },
    { id: 5, size: 4, left: '38%', top: '25%', delay: 0.5, duration: 7 },
    { id: 6, size: 3, left: '50%', top: '50%', delay: 2, duration: 12 }
  ]

  return (
    <motion.section
      ref={containerRef}
      className="hero dv2-hero"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={reduceMotion ? "visible" : "hidden"}
      animate="visible"
    >
      {/* Spotlight layer following cursor */}
      {!reduceMotion && !isMobileDevice && (
        <motion.div
          className="hero-spotlight-layer"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            pointerEvents: 'none',
            background: spotlightBg
          }}
        />
      )}

      {/* Background & Aura & Ambient Particles */}
      <div className="hero-bg">
        {/* Cinematic Aura behind character */}
        <motion.div
          className="hero-aura-cinematic"
          style={{
            x: auraX,
            y: auraY,
          }}
          variants={auraVariants}
        />

        {/* Character Image with idle sway + mouse rotate */}
        <motion.div
          className="char-idle-container"
          variants={charVariants}
        >
          <motion.img
            src={heroCharacter}
            alt=""
            className="hero-bg-img"
            style={{
              x: charX,
              y: charY,
              rotateY: charRotateY,
              rotateX: charRotateX,
              transformPerspective: 1000,
            }}
          />
        </motion.div>

        <div className="hero-bg-glow" />

        {/* Ambient Particles - floated over background layers */}
        {!reduceMotion && !isMobileDevice && particles.map((p) => (
          <motion.div
            key={p.id}
            className="ambient-particle"
            style={{
              position: 'absolute',
              width: p.size,
              height: p.size,
              left: p.left,
              top: p.top,
              borderRadius: '50%',
              background: 'rgba(200, 241, 53, 0.85)',
              boxShadow: '0 0 12px rgba(200, 241, 53, 1.0)',
              pointerEvents: 'none',
              zIndex: 3,
            }}
            animate={{
              y: [0, -25, 0],
              x: [0, 15, 0],
              opacity: [0.2, 0.9, 0.2],
            }}
            transition={{
              duration: p.duration,
              repeat: Infinity,
              ease: 'easeInOut' as any,
              delay: p.delay,
            }}
          />
        ))}
      </div>

      {/* LEFT: copy + stats */}
      <div className="hero-copy">
        <motion.div className="hero-tag" variants={textVariants}>
          ✦ AI Health Companion
        </motion.div>
        <motion.h2 variants={textVariants}>
          Small Moves.<span className="l2">Massive Results.</span>
        </motion.h2>
        <motion.p variants={textVariants}>
          Complete one 90-second movement break every hour and build a healthier workday.
        </motion.p>

        <div className="hero-stats">
          <motion.div className="hstat" custom={0} variants={statCardVariants}>
            <div className="ico-circle">🏃</div>
            <div className="hstat-val">{stats?.total_exercises ?? '50+'}</div>
            <div className="hstat-label">Micro Exercises</div>
          </motion.div>
          <motion.div className="hstat" custom={1} variants={statCardVariants}>
            <div className="ico-circle">⏱</div>
            <div className="hstat-val">{data?.next_session?.duration_secs ? `${Math.round(data.next_session.duration_secs)}s` : '90s'}</div>
            <div className="hstat-label">Per Break</div>
          </motion.div>
          <motion.div className="hstat" custom={2} variants={statCardVariants}>
            <div className="ico-circle">💗</div>
            <div className="hstat-val">
              {stats?.pain_from && stats?.pain_score && stats.pain_from > 0
                ? `${Math.max(0, Math.round(((stats.pain_from - stats.pain_score) / stats.pain_from) * 100))}%`
                : (data?.pain_tracker?.[0]?.reduction_pct ? `${Math.round(data.pain_tracker[0].reduction_pct)}%` : '50%')}
            </div>
            <div className="hstat-label">Less Pain Reported</div>
          </motion.div>
          <motion.div className="hstat" custom={3} variants={statCardVariants}>
            <div className="ico-circle">🔥</div>
            <div className="hstat-val">{stats?.streak_days ?? 0} Day</div>
            <div className="hstat-label">Current Streak</div>
          </motion.div>
        </div>
      </div>

      {/* CENTER: health score orb */}
      <motion.div
        className="hero-orb-zone"
        style={{
          x: orbX,
          y: orbY,
        }}
      >
        <motion.div
          className="hscore-overlay"
          onClick={onOpenHealthModal}
          style={{ cursor: onOpenHealthModal ? 'pointer' : 'default' }}
          animate={{
            scale: [1, 1.03, 1],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: [0.4, 0, 0.2, 1]
          }}
        >
          <svg width="140" height="140" viewBox="0 0 140 140">
            <circle cx="70" cy="70" r="54" stroke="rgba(255,255,255,0.08)" strokeWidth="7" fill="none" />
            <motion.circle
              cx="70"
              cy="70"
              r="54"
              stroke="url(#orbGrad)"
              strokeWidth="7"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] as any, delay: 0.8 }}
              transform="rotate(-90 70 70)"
            />
            <defs>
              <linearGradient id="orbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#C8F135" />
                <stop offset="100%" stopColor="#41D6F0" />
              </linearGradient>
            </defs>
          </svg>
          <div className="orb-inner">
            <div className="big">{healthScore}</div>
            <div className="lbl">Health Score</div>
            <div className="sub">Great Job!</div>
          </div>
        </motion.div>

        {/* Animated Ground Light */}
        <motion.div
          className="stage-ring"
          variants={groundVariants}
          animate={{
            scale: [1, 1.05, 1],
            opacity: [0.65, 0.85, 0.65],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      </motion.div>

      {/* RIGHT: status panel transformed into a premium 3D tilt glass card */}
      <motion.div
        className="premium-status-card"
        ref={cardRef}
        onMouseMove={handleCardMouseMove}
        onMouseLeave={handleCardMouseLeave}
        style={{
          rotateX: rotateX,
          rotateY: rotateY,
          transformStyle: 'preserve-3d',
          transformPerspective: 1200,
        }}
        variants={statusCardVariants}
      >
        <div style={{ transform: 'translateZ(20px)', display: 'flex', flexDirection: 'column', gap: '12px', height: '100%', justifyContent: 'space-between' }}>
          <div className="sf-row">
            <span className="sf-icon">🧍</span>
            <div className="sf-info">
              <span className="sf-title">Posture</span>
              <span className="sf-status">{postureStatus}</span>
            </div>
          </div>
          <div className="sf-row">
            <span className="sf-icon">🏃</span>
            <div className="sf-info">
              <span className="sf-title">Activity</span>
              <span className="sf-status">{activityStatus}</span>
            </div>
          </div>
          <div className="sf-row">
            <span className="sf-icon">💧</span>
            <div className="sf-info">
              <span className="sf-title">Hydration</span>
              <span className="sf-status">{hydrationStatus}</span>
            </div>
          </div>
          <div className="sf-row">
            <span className="sf-icon">🏆</span>
            <div className="sf-info">
              <span className="sf-title">Streak</span>
              <span className="sf-status">{stats?.streak_days ?? 0} Days</span>
            </div>
          </div>
          <div className="sf-progress-container">
            <div className="sf-bar"><div className="fill" /></div>
          </div>
        </div>
      </motion.div>
    </motion.section>
  )
}

function MissionCard({ missions, onComplete }: {
  missions: any[] | { missions?: any[] } | null | undefined
  onComplete?: (missionType: string) => void
}) {
  const reduceMotion = useEffectiveReduceMotion()

  const safeMissions: any[] = Array.isArray(missions)
    ? missions
    : Array.isArray((missions as { missions?: any[] } | null | undefined)?.missions)
      ? (missions as { missions: any[] }).missions
      : []

  const tasks = safeMissions.map(m => ({
    id: m.id,
    type: m.type,
    name: m.name,
    done: m.current,
    total: m.target,
    completed: m.completed,
    xp_value: m.xp_value
  }))

  const earnedXp = tasks.filter(t => t.completed).reduce((sum, t) => sum + (t.xp_value || 50), 0)

  return (
    <div className="dv2-mission-card">
      {/* Left: task list */}
      <div className="dv2-mission-list">
        <div className="dv2-mission-title">
          <span>🎯</span> Today's Mission
        </div>
        <div className="dv2-mission-subtitle">Earn XP and unlock new badges</div>

        {tasks.slice(0, 4).map(task => {
          const pct = task.total > 0 ? (task.done / task.total) * 100 : 0
          return (
            <div key={task.id} style={{ display: 'flex', gap: 12, marginBottom: 12, alignItems: 'flex-start' }}>
              <div
                className={`dv2-mission-checkbox ${task.completed ? 'done' : ''}`}
                style={{ marginTop: 2, cursor: !task.completed && onComplete ? 'pointer' : 'default' }}
                onClick={() => {
                  if (!task.completed && onComplete) {
                    onComplete(task.type)
                  }
                }}
              >
                {task.completed ? '✓' : ''}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: task.completed ? 'var(--dv2-muted)' : 'var(--dv2-text)' }}>
                    {task.name}
                  </span>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--dv2-muted)' }}>
                    {task.done}/{task.total}
                  </span>
                </div>
                <div className="dv2-mission-bar-wrap">
                  <motion.div
                    className={`dv2-mission-bar-fill ${task.completed ? 'done-fill' : ''}`}
                    initial={reduceMotion ? false : { width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.7, ease: [0.25, 1, 0.5, 1] }}
                  />
                </div>
              </div>
            </div>
          )
        })}

        {tasks.length === 0 && (
          <div style={{ color: 'var(--dv2-muted)', fontSize: '0.78rem', marginTop: 8 }}>
            No sessions today.{' '}
            <Link to="/schedule" style={{ color: 'var(--dv2-accent)', textDecoration: 'none', fontWeight: 600 }}>
              Set up schedule →
            </Link>
          </div>
        )}
      </div>

      {/* Right: XP badge */}
      <div className="dv2-xp-badge-wrap">
        <div className="dv2-xp-hex">
          <div className="dv2-xp-hex-label">XP</div>
          <div className="dv2-xp-hex-sub">Points</div>
        </div>
        <div className="dv2-xp-reward">
          +{earnedXp || 200} XP<br />
          <span style={{ fontSize: '0.7rem', color: 'var(--dv2-muted)', fontWeight: 500 }}>
            +{tasks.filter(t => t.completed).length} Badge
          </span>
        </div>
      </div>
    </div>
  )
}

// ── Next Break Status System ──────────────────────────────────────────────────
function NextBreakCard({ session, todaySchedule = [], painTracker = [], breaksToday = 0, targetBreaks = 5, onStartBreak, onSnooze }: { session: any; todaySchedule?: any[]; painTracker?: any[]; breaksToday?: number; targetBreaks?: number; onStartBreak?: (sess?: any) => void; onSnooze?: () => void }) {
  return (
    <NextBreakStatusCard
      session={session}
      todaySchedule={todaySchedule}
      painTracker={painTracker}
      breaksToday={breaksToday}
      targetBreaks={targetBreaks}
      onStartBreak={onStartBreak}
      onSnooze={onSnooze}
      getExerciseRegionImage={getExerciseRegionImage}
    />
  );
}

// ── Mini Progress Ring for KPIs ───────────────────────────────────────────────
const MINI_CIRC = 2 * Math.PI * 24 // radius 24 -> circumference ~150.8
function MiniProgressRing({
  value, max = 100, color, text
}: {
  value: number; max?: number; color: string; text: string
}) {
  const reduceMotion = useEffectiveReduceMotion()
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  const offset = MINI_CIRC * (1 - pct / 100)

  return (
    <div style={{ position: 'relative', width: 68, height: 68, margin: '10px auto' }}>
      <svg width={68} height={68} viewBox="0 0 68 68" style={{ transform: 'rotate(-90deg)', display: 'block' }}>
        {/* Background circle track */}
        <circle cx={34} cy={34} r={24} fill="none" className="mini-ring-track" strokeWidth={3.5} />
        {/* Progress arc */}
        <motion.circle
          cx={34} cy={34} r={24} fill="none"
          stroke={color} strokeWidth={3.5} strokeLinecap="round"
          strokeDasharray={MINI_CIRC}
          initial={reduceMotion ? false : { strokeDashoffset: MINI_CIRC }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
        />
      </svg>
      {/* Center text overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--dv2-font-display)', fontSize: '0.85rem', fontWeight: 800, color: 'var(--dv2-text)'
      }}>
        {text}
      </div>
    </div>
  )
}

// ── KPI Card ──────────────────────────────────────────────────────────────────
function KpiCard({
  name, value, sub, subClass, fillColor, fillPct, tag, rawValue, maxVal, actionButton, onClick
}: {
  name: string; value: string; sub: string; subClass?: string; fillColor: string; fillPct: number; tag?: string; rawValue?: number; maxVal?: number; actionButton?: React.ReactNode; onClick?: () => void
}) {
  const reduceMotion = useEffectiveReduceMotion()

  return (
    <motion.div
      onClick={onClick}
      whileHover={reduceMotion ? {} : { y: -6, scale: 1.01, borderColor: `${fillColor}60`, boxShadow: `0 12px 30px ${fillColor}20` }}
      whileTap={reduceMotion ? {} : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 350, damping: 22 }}
      className="dv2-kpi-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'space-between',
        minHeight: 160,
        cursor: onClick ? 'pointer' : 'default',
        willChange: 'transform',
      }}
    >
      <div className="dv2-kpi-top">
        <div className="dv2-kpi-name">{name}</div>
        {tag && <div className="dv2-kpi-tag today">{tag}</div>}
      </div>

      {/* Circular Progress Ring in the center */}
      <MiniProgressRing
        value={rawValue ?? fillPct}
        max={maxVal ?? 100}
        color={fillColor}
        text={value}
      />

      <div className="dv2-kpi-sub" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center', justifyContent: 'center' }}>
        <span className={subClass} style={{ fontSize: '0.7rem', fontWeight: 600 }}>{sub}</span>
        {actionButton}
      </div>
    </motion.div>
  )
}

// ── Streak Widget with Dynamic Period Switching ──────────────────────────────
type StreakPeriod = 'week' | 'month' | 'last_month' | '6m'

function StreakWeekCard({ streakDays, completedDates }: { streakDays: number; completedDates: string[] }) {
  const [period, setPeriod] = useState<StreakPeriod>('week')
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const today = new Date()
  const todayDay = today.getDay() // 0=Sun
  const monFirst = (todayDay + 6) % 7

  // Helper calculation for month data
  const renderMonthGrid = (offsetMonths = 0) => {
    const d = new Date(today.getFullYear(), today.getMonth() + offsetMonths, 1)
    const year = d.getFullYear()
    const month = d.getMonth()
    const numDays = new Date(year, month + 1, 0).getDate()

    return Array.from({ length: numDays }, (_, i) => {
      const dayNum = i + 1
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
      const isDone = completedDates.includes(iso)
      const isToday = offsetMonths === 0 && dayNum === today.getDate()
      return (
        <div key={dayNum} title={iso} className={`dv2-streak-day-dot ${isDone ? 'done' : ''} ${isToday && !isDone ? 'today-ring' : ''}`} style={{ width: 16, height: 16, fontSize: '0.5rem' }}>
          {isDone ? '✓' : dayNum}
        </div>
      )
    })
  }

  const renderSixMonthsSummary = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: 40, width: '100%', gap: 4, marginTop: 8 }}>
        {months.map((m, idx) => {
          const pct = Math.min(100, 40 + idx * 12)
          return (
            <div key={m} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{ width: '100%', height: 24, background: 'rgba(255,255,255,0.06)', borderRadius: 4, overflow: 'hidden', display: 'flex', alignItems: 'flex-end' }}>
                <div style={{ width: '100%', height: `${pct}%`, background: 'var(--dv2-accent)', borderRadius: 4 }} />
              </div>
              <span style={{ fontSize: '0.55rem', color: 'var(--dv2-muted)' }}>{m}</span>
            </div>
          )
        })}
      </div>
    )
  }

  const reduceMotion = useEffectiveReduceMotion()

  return (
    <motion.div
      whileHover={reduceMotion ? {} : { y: -6, scale: 1.01, borderColor: 'rgba(var(--accent-rgb, 200, 241, 53), 0.3)', boxShadow: '0 12px 30px rgba(var(--accent-rgb, 200, 241, 53), 0.15)' }}
      transition={{ type: 'spring', stiffness: 350, damping: 22 }}
      className="dv2-streak-card"
      style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', willChange: 'transform' }}
    >
      <div className="dv2-streak-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="dv2-streak-icon">🔥</span>
          <span className="dv2-streak-title">Streak</span>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as StreakPeriod)}
          className="dv2-streak-period-select"
        >
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="last_month">Last Month</option>
          <option value="6m">Last 6 Months</option>
        </select>
      </div>

      <div>
        <div className="dv2-streak-count">{streakDays}<span> Days</span></div>
        <div className="dv2-streak-sub">Keep going! You're doing great.</div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={period}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          style={{ width: '100%', marginTop: 8 }}
        >
          {period === 'week' && (
            <div className="dv2-streak-week">
              {days.map((d, i) => {
                const diff = i - monFirst
                const dt = new Date(today)
                dt.setDate(today.getDate() + diff)
                const iso = dt.toISOString().split('T')[0]
                const isDone = completedDates.includes(iso)
                const isToday = i === monFirst
                return (
                  <div key={i} className="dv2-streak-day">
                    <div className="dv2-streak-day-label">{d}</div>
                    <div className={`dv2-streak-day-dot ${isDone ? 'done' : ''} ${isToday && !isDone ? 'today-ring' : ''}`}>
                      {isDone ? '✓' : ''}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {period === 'month' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, justifyContent: 'center', maxHeight: 50, overflowY: 'auto' }}>
              {renderMonthGrid(0)}
            </div>
          )}

          {period === 'last_month' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, justifyContent: 'center', maxHeight: 50, overflowY: 'auto' }}>
              {renderMonthGrid(-1)}
            </div>
          )}

          {period === '6m' && renderSixMonthsSummary()}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}

// ── Interactive Timeline Node Item with Cursor Repulsion & Idle Float ────────
function TimelineNodeItem({ node, index }: { node: any; index: number }) {
  const reduceMotion = useEffectiveReduceMotion()
  const [offset, setOffset] = useState({ x: 0, y: 0 })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const deltaX = e.clientX - centerX
    const deltaY = e.clientY - centerY

    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY) || 1
    const force = Math.max(0, (70 - distance) / 70) // Repel radius 70px
    const repelX = -(deltaX / distance) * 28 * force
    const repelY = -(deltaY / distance) * 28 * force

    setOffset({ x: repelX, y: repelY })
  }

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', flex: 1, zIndex: 2 }}
    >
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        animate={
          offset.x !== 0 || offset.y !== 0
            ? { x: offset.x, y: offset.y, scale: 1.12 }
            : reduceMotion
              ? {}
              : { y: [0, -6, 0], scale: 1 }
        }
        transition={
          offset.x !== 0 || offset.y !== 0
            ? { type: 'spring', stiffness: 350, damping: 22 }
            : { y: { repeat: Infinity, duration: 3 + (index % 3) * 0.5, ease: 'easeInOut' } }
        }
        className={`dv2-timeline-dot ${node.type === 'done' ? 'done' : node.type === 'hydration' ? 'hydration' : node.type === 'upcoming' ? 'upcoming' : ''}`}
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: node.type === 'done' ? 'var(--dv2-accent)' : node.type === 'hydration' ? 'var(--dv2-accent-teal)' : 'rgba(15,17,24,0.95)',
          border: '2px solid rgba(255,255,255,0.2)',
          boxShadow: node.type === 'done' ? '0 0 16px rgba(200,241,53,0.4)' : '0 4px 14px rgba(0,0,0,0.4)',
          fontSize: '1.4rem',
          cursor: 'pointer',
        }}
      >
        {node.icon}
      </motion.div>
      <div style={{ marginTop: 10 }}>
        <div style={{ fontSize: '0.65rem', color: 'var(--dv2-muted)', fontWeight: 600 }}>{node.time}</div>
        <div style={{ fontFamily: 'var(--dv2-font-body)', fontWeight: 700, fontSize: '0.74rem', color: 'var(--dv2-text)', marginTop: 2, maxWidth: 100, lineHeight: 1.2 }}>
          {node.label}
        </div>
      </div>
    </motion.div>
  )
}

// ── Single Wave Line Draw Activity Timeline ──────────────────────────────────
function ActivityTimeline({ activities, nextSession, todaySchedule }: { activities: any[]; nextSession: any; todaySchedule?: any[] }) {
  const reduceMotion = useEffectiveReduceMotion()

  const nodes = React.useMemo<any[]>(() => {
    // If todaySchedule is present, map directly from it!
    if (todaySchedule && todaySchedule.length > 0) {
      // Build start node
      const firstSlot = todaySchedule[0];
      const startAmPm = firstSlot.time.includes('PM') ? 'PM' : 'AM';
      const startNode = {
        icon: '💼',
        label: 'Work Session Started',
        time: firstSlot.time,
        type: 'base' as const,
        status: 'Completed'
      };

      // Sort rest of todaySchedule items to match priorities (UP NEXT first, then upcoming, then completed/skipped)
      const hasUpNext = todaySchedule.some((s: any) => s.status === 'current');
      const sortedSchedule = hasUpNext 
        ? [
            ...todaySchedule.filter((s: any) => s.status === 'current'),
            ...todaySchedule.filter((s: any) => s.status === 'scheduled'),
            ...todaySchedule.filter((s: any) => s.status === 'completed' || s.status === 'skipped')
          ]
        : [...todaySchedule];

      const scheduleNodes = sortedSchedule.map((s: any) => {
        let icon = '🏃';
        const nameLower = (s.exercise || '').toLowerCase();
        if (nameLower.includes('hydration') || nameLower.includes('water')) icon = '💧';
        else if (nameLower.includes('eye') || nameLower.includes('20-20-20')) icon = '👁️';
        else if (nameLower.includes('posture')) icon = '🧘';

        let type: 'base' | 'done' | 'hydration' | 'upcoming' = 'upcoming';
        if (s.status === 'completed') {
          type = icon === '💧' ? ('hydration' as const) : ('done' as const);
        } else if (s.status === 'skipped') {
          type = 'base' as const; // Red ✕ / skipped styling
          icon = '✕';
        } else if (s.status === 'current') {
          type = 'hydration' as const; // Highlight up next
          icon = '⏳';
        }

        return {
          icon,
          label: s.exercise || 'Movement Break',
          time: s.time,
          type,
          status: s.status === 'completed' ? 'Completed' : s.status === 'skipped' ? 'Skipped' : s.status === 'current' ? 'Up Next' : 'Scheduled'
        };
      });

      return [startNode, ...scheduleNodes]; // Render the full list dynamically!
    }

    // Fallback simulation
    return [
      { icon: '💼', label: 'Work Session Started', time: '8:30 AM', type: 'base' as const, status: 'Completed' },
      ...(activities && activities.length > 0 ? activities.slice(0, 3).map((a: any) => ({
        icon: '✨',
        label: a.title ?? a.exercise ?? 'Micro Movement Break',
        time: a.time ?? '10:15 AM',
        type: 'done' as const,
        status: 'Completed'
      })) : [
        { icon: '✓', label: 'Cervical Rotation', time: '9:30 AM', type: 'done' as const, status: 'Completed' },
        { icon: '💧', label: 'Hydration Break', time: '11:00 AM', type: 'hydration' as const, status: 'Goal Met' }
      ]),
      nextSession
        ? { icon: '⏳', label: nextSession.title ?? 'Upcoming Movement Break', time: '1:00 PM', type: 'upcoming' as const, status: 'Scheduled' }
        : { icon: '🎯', label: 'Evening Stretch Flow', time: '4:30 PM', type: 'upcoming' as const, status: 'Scheduled' },
    ];
  }, [activities, nextSession, todaySchedule]);

  // Single wavy line curve generation matching card width and node centers perfectly
  const getWavePath = (count: number, width: number) => {
    if (count <= 1) return ''
    const step = width / (count - 1)
    let path = `M 0 24`
    for (let i = 1; i < count; i++) {
      const xPrev = (i - 1) * step
      const xCurr = i * step
      const xMid = (xPrev + xCurr) / 2
      const yControl = i % 2 === 1 ? -10 : 58
      path += ` C ${xMid - step * 0.2} ${yControl}, ${xMid + step * 0.2} ${yControl}, ${xCurr} 24`
    }
    return path
  }

  const timelineMinWidth = Math.max(500, nodes.length * 110);
  const wavePath = getWavePath(nodes.length, timelineMinWidth - 72)

  return (
    <div className="dv2-timeline-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div className="dv2-timeline-title" style={{ fontFamily: 'var(--dv2-font-display)', fontWeight: 700, fontSize: '0.95rem' }}>Today's Activity Timeline</div>
          <div style={{ fontSize: '0.68rem', color: 'var(--dv2-muted)' }}>Real-time movement tracking</div>
        </div>
        <span style={{ fontSize: '0.65rem', background: 'rgba(200,241,53,0.1)', color: 'var(--dv2-accent)', padding: '3px 8px', borderRadius: 100, fontWeight: 600 }}>Live Feed</span>
      </div>

      <div style={{ position: 'relative', overflowX: 'auto', padding: '12px 0 12px' }}>
        <div style={{ minWidth: timelineMinWidth, position: 'relative', height: 110 }}>
          {/* Single Wave Line Draw SVG spanning across node centers */}
          {nodes.length > 1 && (
            <svg
              viewBox={`0 0 ${timelineMinWidth - 72} 60`}
              preserveAspectRatio="none"
              style={{
                position: 'absolute', top: 24, left: '36px', right: '36px',
                width: 'calc(100% - 72px)', height: 60,
                overflow: 'visible', pointerEvents: 'none', zIndex: 1
              }}
            >
              <defs>
                <linearGradient id="singleWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="var(--dv2-accent)" />
                  <stop offset="50%" stopColor="var(--dv2-accent-teal)" />
                  <stop offset="100%" stopColor="var(--dv2-accent-purple)" />
                </linearGradient>
              </defs>
              <motion.path
                d={wavePath}
                fill="none"
                stroke="url(#singleWaveGrad)"
                strokeWidth={4}
                strokeLinecap="round"
                initial={reduceMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] as any }}
                style={{ filter: 'drop-shadow(0 0 8px rgba(200,241,53,0.5))' }}
              />
            </svg>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 2, padding: '0 10px' }}>
            {nodes.map((node, i) => (
              <TimelineNodeItem key={i} node={node} index={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Restored Recent Activity Section ──────────────────────────────────────────
function RecentActivitySection({ activities, isLoading, isError, refetch }: { activities: any[]; isLoading?: boolean; isError?: boolean; refetch?: () => void }) {
  const [filter, setFilter] = useState<'all' | 'stretch' | 'posture' | 'eye'>('all');

  const filteredActivities = React.useMemo(() => {
    if (!activities) return [];
    if (filter === 'all') return activities;
    return activities.filter(act => {
      const name = (act.title || act.exercise || '').toLowerCase();
      if (filter === 'stretch') return name.includes('stretch') || name.includes('cat-cow') || name.includes('extension');
      if (filter === 'posture') return name.includes('posture') || name.includes('chin') || name.includes('shoulder');
      if (filter === 'eye') return name.includes('eye') || name.includes('blink') || name.includes('20-20');
      return true;
    });
  }, [activities, filter]);

  return (
    <div className="dv2-recent-activity-card" style={{
      background: 'var(--dv2-card)',
      border: '1px solid var(--dv2-glass-border)',
      borderRadius: 'var(--dv2-radius-card)',
      padding: 20,
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <div style={{ fontFamily: 'var(--dv2-font-display)', fontWeight: 700, fontSize: '0.95rem', color: 'var(--dv2-text)' }}>
            Recent Activity History
          </div>
          <div style={{ fontSize: '0.68rem', color: 'var(--dv2-muted)', marginTop: 2 }}>
            Completed sessions & logged breaks
          </div>
          <div style={{ marginTop: 6 }}>
            <Link to="/progress" style={{ fontSize: '0.75rem', color: 'var(--dv2-accent)', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              View Full History →
            </Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6 }}>
        {(['all', 'stretch', 'posture', 'eye'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '3px 10px',
              borderRadius: 'var(--dv2-radius-pill)',
              border: filter === f ? '1px solid var(--dv2-accent)' : '1px solid var(--dv2-glass-border)',
              background: filter === f ? 'rgba(200,241,53,0.12)' : 'transparent',
              color: filter === f ? 'var(--dv2-accent)' : 'var(--dv2-muted)',
              fontSize: '0.65rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {f === 'all' ? 'All' : f === 'stretch' ? 'Stretches' : f === 'posture' ? 'Posture' : 'Eye Care'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonBox width="100%" height="48px" style={{ borderRadius: 8 }} />
          <SkeletonBox width="100%" height="48px" style={{ borderRadius: 8 }} />
        </div>
      ) : isError ? (
        <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--dv2-accent-pink)', fontSize: '0.8rem' }}>
          Unable to load recent activity.{' '}
          <button onClick={refetch} style={{ background: 'none', border: 'underline', color: 'var(--dv2-accent)', cursor: 'pointer' }}>Retry</button>
        </div>
      ) : !filteredActivities || filteredActivities.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--dv2-muted)', fontSize: '0.8rem' }}>
          🏃 No activity recorded for this filter. Start a 90s break to track your progress!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filteredActivities.slice(0, 4).map((act, idx) => (
            <motion.div
              key={act.id || idx}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.08 }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.05)',
                borderRadius: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: act.completed !== false ? 'rgba(var(--accent-rgb, 200, 241, 53), 0.1)' : 'rgba(241,53,140,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.9rem'
                }}>
                  {act.icon || '🏃'}
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--dv2-font-body)', fontWeight: 700, fontSize: '0.8rem', color: 'var(--dv2-text)' }}>
                    {act.title || act.exercise || 'Movement Break'}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--dv2-muted)' }}>
                    {act.meta || '90s'} • {act.time}
                  </div>
                </div>
              </div>
              <div style={{
                fontSize: '0.65rem',
                padding: '3px 8px',
                borderRadius: 100,
                fontWeight: 600,
                background: act.completed !== false ? 'rgba(var(--accent-rgb, 200, 241, 53), 0.15)' : 'rgba(241,53,140,0.15)',
                color: act.completed !== false ? 'var(--accent)' : 'var(--dv2-accent-pink)'
              }}>
                {act.completed !== false ? '✓ Completed' : 'Skipped'}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── AI Health Insight card ─────────────────────────────────────────────────────
function AIInsightCard({
  aiInsight,
  painTracker,
  healthScore
}: {
  aiInsight: any[] | null
  painTracker: any[]
  healthScore: number | null
}) {
  const reduceMotion = useEffectiveReduceMotion()
  const [showRecs, setShowRecs] = useState(false)

  const safeInsights: any[] = Array.isArray(aiInsight) ? aiInsight : []

  // Find general insight
  const general = safeInsights.find((item: any) => item.region === 'general')
  const msg = general?.insight_text || (
    !painTracker.length
      ? 'Log your pain levels to unlock AI body analysis.'
      : healthScore && healthScore >= 75
        ? 'Your body is recovering well. Keep up the consistency!'
        : "You've been sitting for long periods today. Your neck and shoulders may need extra attention."
  )

  // Find specific regions
  const regions = safeInsights.filter((item: any) => item.region !== 'general')

  // All recommended exercises combined
  const allRecommendations = regions.flatMap((r: any) =>
    (r.recommendations || []).map((rec: any) => ({ ...rec, region: r.region }))
  )

  // Determine active region diagram based on hover or highest risk
  const sortedRegions = [...regions].sort((a: any, b: any) => (b.risk_pct || 0) - (a.risk_pct || 0));
  const defaultRegion = sortedRegions[0]?.region || (regions.length === 0 ? 'neck' : '');
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  const activeRegion = hoveredRegion || defaultRegion;
  const imageToShow = activeRegion ? getRegionImage(activeRegion) : bodyDiagramBackNeon;

  return (
    <div className="dv2-ai-insights-panel" style={{
      background: 'var(--dv2-card)',
      border: '1px solid rgba(53,241,200,0.12)',
      borderRadius: 'var(--dv2-radius-card)',
      padding: 20,
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 36, height: 36,
          background: 'rgba(53,241,200,0.1)',
          border: '1px solid rgba(53,241,200,0.2)',
          borderRadius: 10,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.1rem', flexShrink: 0,
        }}>🧠</div>
        <div>
          <div style={{ fontFamily: 'var(--dv2-font-display)', fontWeight: 700, fontSize: '0.9rem', color: 'var(--dv2-text)' }}>
            AI Health Insight
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--dv2-accent-teal)', fontWeight: 600 }}>
            Personalized Analysis
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginTop: 4 }}>
        {/* Neon body silhouette diagram */}
        <div className="ai-silhouette-box" style={{
          width: 80, height: 100, flexShrink: 0, overflow: 'hidden',
          borderRadius: 8
        }}>
          <img src={imageToShow} style={{ width: '100%', height: '100%', objectFit: 'contain' }} alt={`${activeRegion || 'Spine'} stress`} />
        </div>

        {/* Risk bars */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {regions.length > 0 ? (
            regions.map((reg: any) => {
              if (!reg || !reg.region) return null;
              const capRegion = reg.region.charAt(0).toUpperCase() + reg.region.slice(1);
              const riskColor = reg.risk_level === 'High' ? 'var(--dv2-accent-pink)' : 'var(--dv2-accent-amber)';
              const barGradient = reg.risk_level === 'High'
                ? 'linear-gradient(90deg, #F1A935, #F1358C)'
                : 'linear-gradient(90deg, #F1A935, #F1C835)';
              return (
                <div
                  key={reg.region}
                  onMouseEnter={() => setHoveredRegion(reg.region)}
                  onMouseLeave={() => setHoveredRegion(null)}
                  style={{ display: 'flex', flexDirection: 'column', gap: 4, cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600 }}>
                    <span style={{ color: 'var(--dv2-text)' }}>{capRegion}</span>
                    <span style={{ color: riskColor }}>{reg.risk_level} Risk {reg.risk_pct}%</span>
                  </div>
                  <div style={{ height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 100, overflow: 'hidden' }}>
                    <motion.div
                      initial={reduceMotion ? false : { width: 0 }}
                      animate={{ width: `${reg.risk_pct}%` }}
                      transition={{ duration: 0.7, ease: [0.25, 1, 0.5, 1] }}
                      style={{ height: '100%', borderRadius: 100, background: barGradient }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <>
              <div
                onMouseEnter={() => setHoveredRegion('neck')}
                onMouseLeave={() => setHoveredRegion(null)}
                style={{ display: 'flex', flexDirection: 'column', gap: 4, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600 }}>
                  <span style={{ color: 'var(--dv2-text)' }}>Neck</span>
                  <span style={{ color: 'var(--dv2-accent-pink)' }}>High Risk 78%</span>
                </div>
                <div style={{ height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 100, overflow: 'hidden' }}>
                  <motion.div
                    initial={reduceMotion ? false : { width: 0 }}
                    animate={{ width: '78%' }}
                    transition={{ duration: 0.7, ease: [0.25, 1, 0.5, 1] }}
                    style={{ height: '100%', borderRadius: 100, background: 'linear-gradient(90deg, #F1A935, #F1358C)' }}
                  />
                </div>
              </div>

              <div
                onMouseEnter={() => setHoveredRegion('shoulders')}
                onMouseLeave={() => setHoveredRegion(null)}
                style={{ display: 'flex', flexDirection: 'column', gap: 4, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600 }}>
                  <span style={{ color: 'var(--dv2-text)' }}>Shoulders</span>
                  <span style={{ color: 'var(--dv2-accent-amber)' }}>Medium Risk 54%</span>
                </div>
                <div style={{ height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 100, overflow: 'hidden' }}>
                  <motion.div
                    initial={reduceMotion ? false : { width: 0 }}
                    animate={{ width: '54%' }}
                    transition={{ duration: 0.7, ease: [0.25, 1, 0.5, 1] }}
                    style={{ height: '100%', borderRadius: 100, background: 'linear-gradient(90deg, #F1A935, #F1C835)' }}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{
        fontSize: '0.8rem', color: 'var(--dv2-text-sub)', lineHeight: 1.5,
        padding: '10px 12px',
        background: 'rgba(53,241,200,0.04)',
        border: '1px solid rgba(53,241,200,0.08)',
        borderRadius: 'var(--dv2-radius-inner)',
      }}>
        {msg}
      </div>

      {showRecs && allRecommendations.length > 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 8,
          padding: '10px 12px', background: 'rgba(255,255,255,0.02)',
          border: '1px solid rgba(255,255,255,0.04)', borderRadius: 'var(--dv2-radius-inner)',
          fontSize: '0.78rem'
        }}>
          <div style={{ fontWeight: 600, color: 'var(--dv2-text)', marginBottom: 2 }}>Recommended Routine:</div>
          {allRecommendations.map((rec: any, idx: number) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ color: 'var(--dv2-accent-teal)', fontWeight: 600 }}>• {rec.exercise_name}</div>
              <div style={{ color: 'var(--dv2-text-sub)', fontSize: '0.72rem', paddingLeft: 8 }}>{rec.reason}</div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={() => setShowRecs(!showRecs)}
        style={{
          background: 'rgba(53,241,200,0.08)',
          border: '1px solid rgba(53,241,200,0.2)',
          borderRadius: 'var(--dv2-radius-pill)',
          color: 'var(--dv2-accent-teal)',
          padding: '8px 0', width: '100%',
          fontFamily: 'var(--dv2-font-body)',
          fontWeight: 600, fontSize: '0.78rem',
          cursor: 'pointer',
          transition: 'background 0.15s',
        }}
      >
        {showRecs ? 'Hide Recommendations' : 'View Recommendations'}
      </button>
    </div>
  )
}

// ── Weekly Progress Chart ─────────────────────────────────────────────────────
type Period = 'W' | 'M' | '6M'

const PLACEHOLDER_MONTHLY = [
  { label: 'Wk 1', breaks: 32 }, { label: 'Wk 2', breaks: 41 },
  { label: 'Wk 3', breaks: 38 }, { label: 'Wk 4', breaks: 45 },
]
const PLACEHOLDER_6M = [
  { label: 'Jan', breaks: 80 }, { label: 'Feb', breaks: 98 },
  { label: 'Mar', breaks: 112 }, { label: 'Apr', breaks: 125 },
  { label: 'May', breaks: 130 }, { label: 'Jun', breaks: 118 },
]

function WeeklyProgressCard({
  weeklyData,
  monthlyData = [],
  sixMonthData = [],
  painTracker = [],
  stats,
}: {
  weeklyData: any[];
  monthlyData?: any[];
  sixMonthData?: any[];
  painTracker?: any[];
  stats?: any;
}) {
  const [period, setPeriod] = useState<Period>('W')

  const weeklyPoints = weeklyData.map(d => ({
    label: d.day,
    breaks: d.breaks,
    target: d.target || 9,
    healthGained: d.health_gained ?? (d.breaks > 0 ? Math.round((d.breaks / Math.max(d.target || 9, 1)) * 24) : 0),
    painReducedPct: d.pain_reduction_pct ?? (d.breaks > 0 ? Math.min(30, Math.round((d.breaks / Math.max(d.target || 9, 1)) * 18)) : 0),
  }))

  const monthlyPoints = monthlyData.length > 0
    ? monthlyData.map(d => ({
      label: d.day,
      breaks: d.breaks,
      target: d.target || 63,
      healthGained: d.health_gained ?? (d.breaks > 0 ? Math.round((d.breaks / Math.max(d.target || 63, 1)) * 168) : 0),
      painReducedPct: d.pain_reduction_pct ?? (d.breaks > 0 ? Math.min(30, Math.round((d.breaks / Math.max(d.target || 63, 1)) * 25)) : 0),
    }))
    : PLACEHOLDER_MONTHLY.map(d => ({
      ...d,
      target: 45,
      healthGained: Math.round((d.breaks / 45) * 168),
      painReducedPct: Math.min(30, Math.round((d.breaks / 45) * 25)),
    }))

  const sixMonthPoints = sixMonthData.length > 0
    ? sixMonthData.map(d => ({
      label: d.day,
      breaks: d.breaks,
      target: d.target || 270,
      healthGained: d.health_gained ?? (d.breaks > 0 ? Math.round((d.breaks / Math.max(d.target || 270, 1)) * 720) : 0),
      painReducedPct: d.pain_reduction_pct ?? (d.breaks > 0 ? Math.min(40, Math.round((d.breaks / Math.max(d.target || 270, 1)) * 30)) : 0),
    }))
    : PLACEHOLDER_6M.map(d => ({
      ...d,
      target: 135,
      healthGained: Math.round((d.breaks / 135) * 720),
      painReducedPct: Math.min(40, Math.round((d.breaks / 135) * 30)),
    }))

  const chartData = period === 'M' ? monthlyPoints : period === '6M' ? sixMonthPoints : weeklyPoints
  const color = period === '6M' ? '#35F1C8' : period === 'M' ? '#F1A935' : 'var(--accent, #C8F135)'

  const totalBreaks = chartData.reduce((s, d) => s + d.breaks, 0)
  const totalTarget = chartData.reduce((s, d) => s + (d.target || 0), 0)
  const timeMoved = Math.round(totalBreaks * 1.5)
  const goalHitPct = totalTarget > 0 ? Math.min(100, Math.round((totalBreaks / totalTarget) * 100)) : 0

  let overallPainReduction = 0
  if (painTracker && painTracker.length > 0 && painTracker[0].reduction_pct != null) {
    overallPainReduction = Math.max(0, painTracker[0].reduction_pct)
  } else if (stats?.pain_from && stats?.pain_score && stats.pain_from > 0) {
    overallPainReduction = Math.max(0, Math.round(((stats.pain_from - stats.pain_score) / stats.pain_from) * 100))
  } else if (totalBreaks > 0) {
    overallPainReduction = Math.min(35, Math.round(totalBreaks * 0.35))
  }
  const painReduced = `-${overallPainReduction}%`

  // Custom styled Tooltip matching target image with dynamic data
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload || {}
      const breaksVal = payload[0].value ?? 0
      const targetVal = dataPoint.target || (period === 'M' ? 63 : period === '6M' ? 270 : 9)
      const healthVal = dataPoint.healthGained ?? (breaksVal > 0 ? Math.round((breaksVal / Math.max(targetVal, 1)) * 24) : 0)
      const painVal = dataPoint.painReducedPct ?? (breaksVal > 0 ? Math.min(30, Math.round((breaksVal / Math.max(targetVal, 1)) * 18)) : 0)

      return (
        <div style={{
          background: 'var(--dv2-card2, #161924)',
          border: '1px solid var(--dv2-glass-border, rgba(255,255,255,0.08))',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: '0.68rem',
          fontFamily: 'var(--dv2-font-body)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        }}>
          <div style={{ color: 'var(--dv2-muted)', fontWeight: 600, marginBottom: 4 }}>{label}</div>
          <div style={{ color: 'var(--dv2-text)', fontWeight: 700 }}>{breaksVal} Breaks</div>
          <div style={{ color: 'var(--dv2-accent-teal)', fontWeight: 600, marginTop: 2 }}>+{healthVal} Health</div>
          <div style={{ color: 'var(--dv2-accent-pink)', fontWeight: 600 }}>-{painVal}% Pain</div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="dv2-progress-card">
      <div className="dv2-progress-header">
        <div className="dv2-progress-title">Weekly Progress</div>
        <div style={{ display: 'flex', gap: 4, position: 'relative' }}>
          {(['W', 'M', '6M'] as Period[]).map(p => {
            const isActive = period === p
            const btnColor = p === '6M' ? '#35F1C8' : p === 'M' ? '#F1A935' : 'var(--accent)'
            return (
              <motion.button
                key={p}
                onClick={() => setPeriod(p)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                style={{
                  position: 'relative',
                  padding: '3px 10px',
                  borderRadius: 'var(--dv2-radius-pill)',
                  border: isActive ? `1px solid ${btnColor}` : '1px solid var(--dv2-glass-border)',
                  background: isActive ? (p === 'W' ? 'rgba(var(--accent-rgb, 200, 241, 53), 0.15)' : `${btnColor}18`) : 'transparent',
                  color: isActive ? btnColor : 'var(--dv2-muted)',
                  fontWeight: 600, fontSize: '0.68rem', cursor: 'pointer',
                  transition: 'color 0.15s, border-color 0.15s',
                }}
              >
                {p === 'W' ? '1W' : p === 'M' ? '1M' : p}
              </motion.button>
            )
          })}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={150}>
        <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${period}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: 'var(--dv2-muted)', fontSize: 9 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: 'var(--dv2-muted)', fontSize: 9 }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="breaks" stroke={color} strokeWidth={2.5}
            fill={`url(#grad-${period})`}
            dot={{ fill: color, r: 3, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: color, strokeWidth: 2, stroke: '#0F1118' }}
          />
        </AreaChart>
      </ResponsiveContainer>

      <div className="dv2-progress-stats">
        <div className="dv2-progress-stat">
          <div className="dv2-progress-stat-val">{totalBreaks}</div>
          <div className="dv2-progress-stat-lbl">Total Breaks</div>
        </div>
        <div className="dv2-progress-stat">
          <div className="dv2-progress-stat-val">{timeMoved}m</div>
          <div className="dv2-progress-stat-lbl">Time Moved</div>
        </div>
        <div className="dv2-progress-stat">
          <div className="dv2-progress-stat-val accent-val" style={{ color: 'var(--accent)' }}>{painReduced}</div>
          <div className="dv2-progress-stat-lbl">Pain Reduced</div>
        </div>
        <div className="dv2-progress-stat">
          <div className="dv2-progress-stat-val">{goalHitPct}%</div>
          <div className="dv2-progress-stat-lbl">Goal Hit</div>
        </div>
      </div>
    </div>
  )
}

// ── Featured Exercise ─────────────────────────────────────────────────────────
function FeaturedExercise({ onStart }: { onStart?: () => void }) {
  const exercises = [
    { name: 'Shoulder Blade Squeeze', img: exShoulder },
    { name: 'Cervical Rotation', img: exCervical },
    { name: 'Physiological Sigh', img: exSigh },
  ]
  const [idx, setIdx] = useState(0)
  const ex = exercises[idx]

  return (
    <div className="dv2-exercise-card" style={{
      position: 'relative', height: '100%', minHeight: 280,
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
      padding: 20, overflow: 'hidden'
    }}>
      {/* Background Image */}
      <img src={ex.img} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }} alt={ex.name} />
      {/* Dark overlay gradient */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(7,8,13,0.95) 0%, rgba(7,8,13,0.4) 60%, rgba(7,8,13,0) 100%)', zIndex: 1 }} />

      {/* Floating tag top-right */}
      <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 2 }}>
        <div className="dv2-exercise-tag" style={{ margin: 0 }}>
          Today's Featured Exercise &nbsp;
          <span className="new-pill" style={{ background: 'var(--dv2-accent-pink)', color: '#fff', padding: '2px 6px', borderRadius: 4, fontSize: '0.55rem' }}>New</span>
        </div>
      </div>

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ fontFamily: 'var(--dv2-font-display)', fontSize: '1.15rem', fontWeight: 800, color: 'var(--dv2-text)', letterSpacing: '-0.01em' }}>
          {ex.name}
        </div>
        <div style={{ fontSize: '0.7rem', color: 'var(--dv2-muted)', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
          <span>⏱️ 90s Duration</span>
          <span>•</span>
          <span>⚡ Posture Relief</span>
        </div>

        {/* Bottom bar with dots on left and right-aligned small animated premium button */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          {/* Dots (Issue 15: increased size and touch area) */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', minHeight: 28 }}>
            {exercises.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                aria-label={`Go to exercise ${i + 1}`}
                style={{
                  width: i === idx ? 24 : 8,
                  height: 8,
                  borderRadius: 100,
                  border: 'none',
                  background: i === idx ? 'var(--dv2-accent)' : 'rgba(255,255,255,0.25)',
                  cursor: 'pointer',
                  transition: 'all 0.25s',
                  padding: 0,
                }}
              />
            ))}
          </div>

          {/* Small animated premium right-aligned button */}
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: '0 8px 24px rgba(200,241,53,0.5)' }}
            whileTap={{ scale: 0.95 }}
            animate={{ boxShadow: ['0 0 10px rgba(200,241,53,0.25)', '0 0 22px rgba(200,241,53,0.5)', '0 0 10px rgba(200,241,53,0.25)'] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            onClick={onStart}
            style={{
              background: 'linear-gradient(135deg, var(--dv2-accent), #9DF135)',
              color: '#07080D',
              border: 'none',
              borderRadius: 'var(--dv2-radius-pill)',
              padding: '8px 18px',
              fontFamily: 'var(--dv2-font-display)',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              letterSpacing: '-0.01em',
            }}
          >
            Start Exercise &nbsp; ▶
          </motion.button>
        </div>
      </div>
    </div>
  )
}

// ── Recent Badges ─────────────────────────────────────────────────────────────
function RecentBadges() {
  const { userBadges, catalogue, totalEarned } = useBadges()
  const earnedList = userBadges.data?.earned ?? []
  const catalogueList = catalogue.data ?? []
  const isLoading = userBadges.isLoading

  // Map earned badges → display items (real data only — no placeholders)
  const badgesToDisplay = earnedList.slice(0, 3).map((eb) => {
    const cat = catalogueList.find((c) => c.id === eb.badge_id || c.name === eb.name)
    return {
      title: eb.name || cat?.name || 'Achievement',
      desc: cat?.description || `${eb.points ?? cat?.points ?? 50} XP earned`,
      emoji: cat?.emoji || '🏆',
    }
  })

  return (
    <div className="dv2-badges-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div>
        <div className="dv2-badges-header">
          <div className="dv2-badges-title">Recent Badges</div>
          {totalEarned > 0 && (
            <div className="dv2-badges-count">{totalEarned} Unlocked</div>
          )}
        </div>

        {/* Loading skeleton */}
        {isLoading && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ height: 54, borderRadius: 12, background: 'rgba(255,255,255,0.05)', animation: 'pulse 1.5s ease-in-out infinite' }} />
            ))}
          </div>
        )}

        {/* Empty state — no badges yet */}
        {!isLoading && earnedList.length === 0 && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '28px 16px',
            gap: 10,
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '2rem' }}>🏅</div>
            <div style={{ fontFamily: 'var(--dv2-font-body)', fontWeight: 700, fontSize: '0.82rem', color: 'var(--dv2-text)' }}>
              No badges yet
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--dv2-muted)', maxWidth: 180, lineHeight: 1.5 }}>
              Complete your first exercise to start earning badges and XP!
            </div>
          </div>
        )}

        {/* Real earned badges */}
        {!isLoading && badgesToDisplay.length > 0 && (
          <div className="dv2-badges-grid" style={{ marginTop: 10 }}>
            {badgesToDisplay.map((b, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.05 }}
                className="dv2-badge-row-item"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  position: 'relative',
                }}
              >
                <div style={{ width: 38, height: 38, flexShrink: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ fontSize: '1.5rem' }}>{b.emoji}</div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--dv2-font-body)', fontWeight: 700, fontSize: '0.78rem', color: 'var(--dv2-text)' }}>{b.title}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--dv2-muted)' }}>{b.desc}</div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Skeleton ─────────────────────────────────────────────────────────────────
function DashboardSkeleton() {
  return (
    <div className="dv2-dashboard">
      <SkeletonBox width="100%" height="290px" style={{ borderRadius: 16 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <SkeletonBox width="100%" height="200px" style={{ borderRadius: 16 }} />
        <SkeletonBox width="100%" height="200px" style={{ borderRadius: 16 }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1.4fr', gap: 14 }}>
        {[0, 1, 2, 3, 4].map(i => <SkeletonBox key={i} width="100%" height="120px" style={{ borderRadius: 16 }} />)}
      </div>
    </div>
  )
}

// ══ MAIN DASHBOARD ═══════════════════════════════════════════════════════════
export default function Dashboard() {
  const navigate = useNavigate()
  const startBreak = useStartBreak()
  const [isFocusModalOpen, setIsFocusModalOpen] = useState(false)
  const [isHealthModalOpen, setIsHealthModalOpen] = useState(false)
  const {
    data, isLoading, isError, refetch,
    isPremium, isBasicPlus,
    completedDates,
    hydrationData,
    missionsData,
    logHydration,
    completeMission,
    aiInsight,
    focusData,
    focusScoreData,
    logFocusBreak,
  } = useDashboard()

  const defaultLayout = ['mission-row', 'kpi-row', 'timeline-row', 'exercise-row', 'progress-row']
  const [layout, setLayout] = useState<string[]>(defaultLayout)

  useEffect(() => {
    if (data?.widget_layout && data.widget_layout.length > 0) {
      setLayout(data.widget_layout)
    } else {
      setLayout(defaultLayout)
    }
  }, [data?.widget_layout])

  if (isLoading) return <DashboardSkeleton />

  const stats = data?.stats
  const nextSess = data?.next_session ?? null
  const todaySched = data?.today_schedule ?? []
  const activities = data?.recent_activity ?? []
  const weekly = data?.weekly_progress ?? []
  const painTrack = data?.pain_tracker ?? []
  const hScore = data?.health_score?.score ?? null

  const monthly = (data as any)?.monthly_progress ?? []
  const sixMonth = (data as any)?.six_month_progress ?? []

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.1,
      },
    },
  }

  const rowVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1] as any,
      },
    },
  }

  return (
    <div className="dv2-dashboard" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* HERO HEADER */}
      <HeroSection data={data} hydrationData={hydrationData} onOpenHealthModal={() => setIsHealthModalOpen(true)} />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingLeft: 0, margin: 0 }}
      >
        {layout.map((rowId) => {
          switch (rowId) {
            case 'mission-row':
              return (
                <motion.div key="mission-row" variants={rowVariants}>
                  <div className="dv2-row-mission">
                    <MissionCard missions={missionsData} onComplete={(type) => completeMission.mutate(type)} />
                    <NextBreakCard
                      session={nextSess}
                      todaySchedule={data?.today_schedule}
                      painTracker={painTrack}
                      breaksToday={stats?.breaks_today ?? 0}
                      targetBreaks={stats?.breaks_target ?? 5}
                      onSnooze={() => refetch()}
                      onStartBreak={(sess) => {
                        const targetSession = sess || nextSess;
                        startBreak(targetSession, { autostart: true });
                      }}
                    />
                  </div>
                </motion.div>
              )
            case 'kpi-row':
              const hData = hydrationData ?? { total_ml: 0, glasses_count: 0, goal_ml: 2000, glass_size: 250, goal_glasses: 8, pct: 0, goal_met: false }
              const painReductionKpi = (data as any)?.pain_reduction_kpi ?? {
                score: (stats as any)?.pain_reduction_score ?? 0,
                trend_vs_yesterday: '0%',
                label: 'Estimated Wellness Improvement'
              };
              const realPainReduction = painReductionKpi.score;
              const painTrendSub = painReductionKpi.trend_vs_yesterday && painReductionKpi.trend_vs_yesterday !== '0%'
                ? `▲ ${painReductionKpi.trend_vs_yesterday} vs yesterday`
                : 'Estimated Wellness Score';

              const targetBreaks = focusData?.breaks_scheduled && focusData.breaks_scheduled > 0
                ? focusData.breaks_scheduled
                : (stats?.breaks_target ?? 5);
              const completedBreaksCount = (stats as any)?.breaks_today ?? focusData?.breaks_completed ?? 0;
              const currentFocusScore = focusScoreData?.focus_score ?? (focusData?.focus_score ?? 88);
              const focusColor = focusScoreData?.color ?? 'var(--dv2-accent-purple)';
              const focusSub = focusScoreData?.category_label ?? `${completedBreaksCount}/${targetBreaks} breaks`;

              const breaksEmptyCardData: EmptyKpiCardData = {
                id: 'breaks-empty',
                badge: 'Rest Telemetry',
                title: 'No Rest Recorded',
                subtext: 'Take your first break today to replenish focus.',
                ctaText: 'Log a Quick Break',
                accentColor: '#10B981',
                glowColor: 'rgba(16, 185, 129, 0.15)',
                icon: <Play className="h-3 w-3" />,
                type: 'breaks',
              };

              const painEmptyCardData: EmptyKpiCardData = {
                id: 'pain-empty',
                badge: 'Body Analytics',
                title: 'No Pain Telemetry',
                subtext: 'Check in body comfort level.',
                ctaText: 'Start Assessment',
                accentColor: '#6366F1',
                glowColor: 'rgba(99, 102, 241, 0.15)',
                icon: <Activity className="h-3 w-3" />,
                type: 'pain',
              };

              const hydrationEmptyCardData: EmptyKpiCardData = {
                id: 'hydration-empty',
                badge: 'Vital Intake',
                title: 'Hydration Inactive',
                subtext: 'Track fluid intake for mental acuity.',
                ctaText: 'Log Water Intake',
                accentColor: '#06B6D4',
                glowColor: 'rgba(6, 182, 212, 0.15)',
                icon: <Droplets className="h-3 w-3" />,
                type: 'hydration',
              };

              const focusEmptyCardData: EmptyKpiCardData = {
                id: 'focus-empty',
                badge: 'Cognitive Mode',
                title: 'Focus Offline',
                subtext: 'Start a deep-work session to score focus.',
                ctaText: 'Begin Focus Session',
                accentColor: '#F59E0B',
                glowColor: 'rgba(245, 158, 11, 0.15)',
                icon: <Target className="h-3 w-3" />,
                type: 'focus',
              };

              return (
                <motion.div key="kpi-row" variants={rowVariants}>
                  <div className="dv2-row-kpi">
                    {/* Card 1: Breaks Completed */}
                    {completedBreaksCount === 0 ? (
                      <KpiEmptyCard
                        card={breaksEmptyCardData}
                        onAction={() => {
                          if (nextSess?.exercise_slug) {
                            navigate(`/exercise/${nextSess.exercise_slug}/start`);
                          } else {
                            navigate('/schedule');
                          }
                        }}
                      />
                    ) : (
                      <KpiCard name="Breaks Completed" value={`${completedBreaksCount}/${targetBreaks}`} sub={`${Math.round((completedBreaksCount / targetBreaks) * 100)}% of goal`} fillColor="var(--dv2-accent)" fillPct={(completedBreaksCount / targetBreaks) * 100} rawValue={completedBreaksCount} maxVal={targetBreaks} tag="Today" />
                    )}

                    {/* Card 2: Pain Reduction */}
                    {realPainReduction <= 1 ? (
                      <KpiEmptyCard
                        card={painEmptyCardData}
                        onAction={() => navigate('/pain-conditions')}
                      />
                    ) : (
                      <KpiCard name="Pain Reduction" value={`${realPainReduction}%`} sub={painTrendSub} subClass="pos" fillColor="var(--dv2-accent-pink)" fillPct={Math.min(100, Math.max(0, realPainReduction))} rawValue={realPainReduction} maxVal={100} tag="Today" />
                    )}

                    {/* Card 3: Hydration */}
                    {hData.glasses_count === 0 ? (
                      <KpiEmptyCard
                        card={hydrationEmptyCardData}
                        onAction={() => logHydration.mutate(undefined)}
                      />
                    ) : (
                      <KpiCard
                        name="Hydration"
                        value={`${hData.glasses_count}/${hData.goal_glasses}`}
                        sub={`💧 ${hData.total_ml} ml logged`}
                        fillColor="var(--dv2-accent-teal)"
                        fillPct={hData.pct}
                        rawValue={hData.glasses_count}
                        maxVal={hData.goal_glasses}
                        tag="Today"
                        actionButton={
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              logHydration.mutate(undefined)
                            }}
                            className="dv2-glass-btn"
                            style={{
                              background: 'rgba(53, 241, 200, 0.12)',
                              border: '1px solid rgba(53, 241, 200, 0.3)',
                              color: 'var(--dv2-accent-teal, #35F1C8)',
                              padding: '5px 12px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              marginTop: 2,
                            }}
                            disabled={logHydration.isPending}
                          >
                            {logHydration.isPending ? 'Logging...' : '+ Glass'}
                          </button>
                        }
                      />
                    )}

                    {/* Card 4: Focus Score */}
                    {completedBreaksCount === 0 ? (
                      <KpiEmptyCard
                        card={focusEmptyCardData}
                        onAction={() => setIsFocusModalOpen(true)}
                      />
                    ) : (
                      <KpiCard
                        name="Focus Score"
                        value={`${currentFocusScore}%`}
                        sub={focusSub}
                        subClass="pos"
                        fillColor={focusColor}
                        fillPct={currentFocusScore}
                        rawValue={currentFocusScore}
                        maxVal={100}
                        tag="Today"
                        onClick={() => setIsFocusModalOpen(true)}
                      />
                    )}

                    {/* Card 5: Streak Week Card */}
                    <StreakWeekCard streakDays={stats?.streak_days ?? 6} completedDates={completedDates ?? []} />
                  </div>
                </motion.div>
              )
            case 'timeline-row':
              return (
                <motion.div key="timeline-row" variants={rowVariants}>
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1.1, minWidth: 300 }}>
                      <ActivityTimeline activities={activities} nextSession={nextSess} todaySchedule={todaySched} />
                    </div>
                    <div style={{ flex: 0.9, minWidth: 280, position: 'relative' }}>
                      <div style={{ filter: !isBasicPlus ? 'blur(4px)' : 'none', pointerEvents: !isBasicPlus ? 'none' : 'auto', height: '100%' }}>
                        <AIInsightCard aiInsight={aiInsight} painTracker={painTrack} healthScore={hScore} />
                      </div>
                      {!isBasicPlus && <UpgradeBanner featureName="AI Health Insight" requiredPlan="basic_plus" />}
                    </div>
                  </div>
                </motion.div>
              )
            case 'exercise-row':
              return (
                <motion.div key="exercise-row" variants={rowVariants}>
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 280 }}>
                      <FeaturedExercise />
                    </div>
                    <div style={{ flex: 1, minWidth: 280 }}>
                      <RecentActivitySection activities={activities} isLoading={isLoading} isError={isError} refetch={refetch} />
                    </div>
                  </div>
                </motion.div>
              )
            case 'progress-row':
              return (
                <motion.div key="progress-row" variants={rowVariants}>
                  <div>
                    <div className="dv2-section-label">Progress & Achievements</div>
                    <div className="dv2-row-bottom" style={{ marginTop: 10 }}>
                      <div style={{ position: 'relative', height: '100%' }}>
                        <div style={{ filter: !isPremium ? 'blur(4px)' : 'none', pointerEvents: !isPremium ? 'none' : 'auto', height: '100%' }}>
                          <WeeklyProgressCard weeklyData={weekly} monthlyData={monthly} sixMonthData={sixMonth} painTracker={painTrack} stats={stats} />
                        </div>
                        {!isPremium && <UpgradeBanner featureName="Weekly Progress" requiredPlan="basic" />}
                      </div>
                      <RecentBadges />
                    </div>
                  </div>
                </motion.div>
              )
            default:
              return null
          }
        })}
      </motion.div>


      {/* SECTION 6: MOTTO BANNER */}
      <div className="dv2-motto-banner">
        <img src={footerBannerBg} alt="MicroMove Motto Banner" className="dv2-motto-bg-img" />
        <div className="dv2-motto-overlay" />
        <div className="dv2-motto-text">
          Your body is your most important asset.<br />
          Take care of it — one break at a time.
        </div>
      </div>

      {/* AI HEALTH COACH — Floating widget, always rendered on dashboard */}
      <AIHealthCoach
        userProfile={{
          streakDays: stats?.streak_days ?? 0,
          healthScore: hScore,
          breaksToday: stats?.breaks_today ?? 0,
          plan: (data as any)?.plan ?? 'free',
          conditions: [],
        }}
        recentWorkouts={activities.slice(0, 5).map((a: any) => ({
          exercise: a.exercise_name ?? a.title ?? 'Movement Break',
          duration: a.duration_sec ? `${a.duration_sec}s` : '90s',
          status: a.status ?? 'completed',
        }))}
      />

      {/* Focus Score Breakdown Modal */}
      <FocusScoreModal isOpen={isFocusModalOpen} onClose={() => setIsFocusModalOpen(false)} />

      {/* Health Score Breakdown Modal */}
      <HealthScoreModal isOpen={isHealthModalOpen} onClose={() => setIsHealthModalOpen(false)} healthScoreData={data?.health_score} />
    </div>
  )
}
