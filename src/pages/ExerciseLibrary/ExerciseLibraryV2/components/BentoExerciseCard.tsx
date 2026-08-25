import React, { useState, useRef, useEffect } from 'react'
import { motion, useAnimation, useReducedMotion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'

interface ExerciseCategory {
  id: string
  slug: string
  name: string
  icon: string
  theme_color?: string
}

interface Exercise {
  id: string
  slug: string
  name: string
  description: string
  category: ExerciseCategory
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  duration_sec: number
  reps_default: number | null
  sets_default: number | null
  muscle_groups: string[]
  is_featured: boolean
}

interface BentoExerciseCardProps {
  exercise: Exercise
  size: 'hero' | 'tall' | 'standard'
  isFav: boolean
  isPremiumLocked: boolean
  onFavToggle: (id: string) => void
  onStart: (id: string) => void
  onLocked: () => void
  index?: number
}

interface BurstParticle {
  id: number
  tx: string
  ty: string
}

interface Ripple {
  id: number
  type: 'r1' | 'r2'
}

function resolveCardImage(exercise: Exercise): string {
  const dbThumbnail = (exercise as any).media?.find((m: any) => m.type === 'thumbnail' && m.is_primary)
    || (exercise as any).media?.find((m: any) => m.type === 'thumbnail')
    || (exercise as any).media?.find((m: any) => m.is_primary)

  if (dbThumbnail?.url) return dbThumbnail.url
  if (exercise.slug) {
    try {
      return new URL(`../../../../assets/exercise-${exercise.slug}.png`, import.meta.url).href
    } catch {
      return ''
    }
  }
  return ''
}

export default function BentoExerciseCard({
  exercise,
  size,
  isFav,
  isPremiumLocked,
  onFavToggle,
  onStart,
  onLocked,
  index = 0
}: BentoExerciseCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const heartControls = useAnimation()
  const shouldReduceMotion = useReducedMotion()

  const [particles, setParticles] = useState<BurstParticle[]>([])
  const particleIdRef = useRef(0)
  const [ripples, setRipples] = useState<Ripple[]>([])
  const [isClicked, setIsClicked] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  // Stable completion percentage based on name length
  const completionPct = ((exercise.name.length * 9) % 41 + 60)
  const isCompleted = completionPct === 100

  // 1. 3D Hover Tilt & Internal Image Parallax Coordinates Tracking
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const element = cardRef.current
    if (!element || shouldReduceMotion) return

    const rect = element.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    // Calculate normalized coordinates (-1 to 1) from center
    const xc = (x - rect.width / 2) / (rect.width / 2)
    const yc = (y - rect.height / 2) / (rect.height / 2)

    // Calculate tilt angles (max 6 degrees)
    const rotateX = -yc * 6
    const rotateY = xc * 6

    // Calculate shadow offsets (max 15px shift in opposite direction)
    const shadowX = -xc * 12
    const shadowY = 15 - yc * 10

    element.classList.remove('resetting')
    element.style.setProperty('--rotateX', `${rotateX}deg`)
    element.style.setProperty('--rotateY', `${rotateY}deg`)
    element.style.setProperty('--shadowX', `${shadowX}px`)
    element.style.setProperty('--shadowY', `${shadowY}px`)

    // Hero-specific internal parallax coordinates (image shift ±20px, spine overlay ±10px)
    if (size === 'hero') {
      element.style.setProperty('--hero-img-y', `${-yc * 20}px`)
      element.style.setProperty('--hero-spine-y', `${-yc * 10}px`)
    }
  }

  const handleMouseEnter = () => {
    setIsHovered(true)
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    const element = cardRef.current
    if (!element) return

    element.classList.add('resetting')
    element.style.setProperty('--rotateX', '0deg')
    element.style.setProperty('--rotateY', '0deg')
    element.style.setProperty('--shadowX', '0px')
    element.style.setProperty('--shadowY', '8px')

    if (size === 'hero') {
      element.style.setProperty('--hero-img-y', '0px')
      element.style.setProperty('--hero-spine-y', '0px')
    }
  }

  // 2. Heart Click Scale Bounce & Particle Burst
  const handleFavClick = async (e: React.MouseEvent) => {
    e.stopPropagation()
    onFavToggle(exercise.id)

    if (shouldReduceMotion) return

    await heartControls.start({
      scale: [1, 1.3, 0.9, 1.1, 1],
      transition: { duration: 0.5, ease: 'easeInOut' }
    })

    const newParticles: BurstParticle[] = Array.from({ length: 6 }).map(() => {
      const angle = Math.random() * Math.PI * 2
      const radius = 25 + Math.random() * 15
      const tx = `${Math.cos(angle) * radius}px`
      const ty = `${Math.sin(angle) * radius}px`
      const id = particleIdRef.current++
      return { id, tx, ty }
    })

    setParticles((prev) => [...prev, ...newParticles])
    setTimeout(() => {
      setParticles((prev) => prev.filter(p => !newParticles.find(n => n.id === p.id)))
    }, 400)
  }

  // 3. Play Button Click ripples
  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (isPremiumLocked) {
      onLocked()
      return
    }
    onStart(exercise.id)

    if (shouldReduceMotion) return

    setIsClicked(true)
    setTimeout(() => setIsClicked(false), 150)

    const clickId = Date.now()
    setRipples([
      { id: clickId, type: 'r1' },
      { id: clickId + 1, type: 'r2' }
    ])

    setTimeout(() => {
      setRipples([])
    }, 700)
  }

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${String(s).padStart(2, '0')}`
  }

  const themeColor = exercise.category.theme_color ?? '#c8f04d'

  // Progress Ring logic for Hero Card (80px diameter, circumference = 238.76)
  const ringRadius = 38
  const ringCirc = 2 * Math.PI * ringRadius
  const [heroOffset, setHeroOffset] = useState(ringCirc)

  useEffect(() => {
    if (size !== 'hero') return
    if (isHovered) {
      const target = ringCirc * (1 - completionPct / 100)
      setHeroOffset(target)
    } else {
      setHeroOffset(ringCirc)
    }
  }, [isHovered, size, completionPct, ringCirc])

  // Custom standard progress bar hover width animation state
  const [progressBarWidth, setProgressBarWidth] = useState(0)

  useEffect(() => {
    if (size === 'hero') return
    if (isHovered) {
      setProgressBarWidth(completionPct)
    } else {
      setProgressBarWidth(0)
    }
  }, [isHovered, size, completionPct])

  const cardClass = `bento-card bento-${size} ${isPremiumLocked ? 'locked' : ''}`

  return (
    <motion.div
      ref={cardRef}
      layout
      className={cardClass}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={() => isPremiumLocked ? onLocked() : onStart(exercise.id)}
      role="button"
      tabIndex={isPremiumLocked ? -1 : 0}
      aria-label={`Start recommended exercise: ${exercise.name}`}
      style={{
        cursor: isPremiumLocked ? 'not-allowed' : 'pointer'
      }}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      {/* ────────────────── FEATURED HERO CARD (2x2) ────────────────── */}
      {size === 'hero' && (
        <>
          {/* Top-Left Featured Badge */}
          <div className="bento-hero-featured-badge" style={{ transform: 'translateZ(15px)' }}>
            <span className="pulse-dot" />
            FEATURED BREAK
          </div>

          {/* Top-Right Favorite Heart */}
          <div className="bento-hero-fav-wrap" onClick={(e) => e.stopPropagation()} style={{ transform: 'translateZ(15px)' }}>
            <motion.button
              animate={heartControls}
              whileHover={shouldReduceMotion ? {} : { scale: 1.2 }}
              onClick={handleFavClick}
              className="fav-btn"
              aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
            >
              {particles.map((p) => (
                <span
                  key={p.id}
                  className="fav-particle"
                  style={{
                    top: '50%',
                    left: '50%',
                    transform: `translate(calc(-50% + ${p.tx}), calc(-50% + ${p.ty}))`
                  }}
                />
              ))}
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill={isFav ? '#c8f04d' : 'none'}
                stroke={isFav ? '#c8f04d' : '#ffffff'}
                strokeWidth="2.2"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </motion.button>
          </div>

          {/* Internal Parallax Image Layer */}
          <div className="bento-hero-img-container">
            <img
              className="hero-main-bg"
              src={resolveCardImage(exercise)}
              alt=""
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none'
              }}
            />
            {/* Spine Overlay Parallax Layer */}
            {/* <img
              className="hero-spine-overlay"
              src={new URL(`../../../../assets/thoracic-spine-and-upper-back.png`, import.meta.url).href}
              alt=""
            /> */}
          </div>

          {/* Gradient Overlay */}
          <div className="bento-hero-gradient" />

          {/* Content layer (Title + description) */}
          <div className="bento-hero-content" style={{ transform: 'translateZ(10px)' }}>
            <span className="bento-hero-cat-tag" style={{ color: themeColor, borderColor: `${themeColor}40`, background: `${themeColor}1a` }}>
              {exercise.category.name}
            </span>
            <h2 className="bento-hero-title">{exercise.name}</h2>
            <p className="bento-hero-desc">{exercise.description}</p>

            {/* Bottom Controls Panel */}
            <div className="bento-hero-bottom-row">
              {/* Progress Ring */}
              <div className="bento-hero-progress-ring" style={{ transform: 'translateZ(30px)' }}>
                <svg width="90" height="90">
                  <circle className="track" cx="45" cy="45" r={ringRadius} />
                  <circle
                    className="progress"
                    cx="45"
                    cy="45"
                    r={ringRadius}
                    strokeDasharray={ringCirc}
                    strokeDashoffset={heroOffset}
                    style={{
                      stroke: themeColor,
                      filter: `drop-shadow(0 0 6px ${themeColor}60)`
                    }}
                  />
                </svg>
                <div className="ring-text" style={{ color: themeColor }}>
                  {completionPct}%
                </div>
              </div>

              {/* Start Now CTA Button with Magnetic effect */}
              <button
                className="bento-hero-start-cta"
                onClick={handlePlayClick}
                style={{
                  '--hover-color': themeColor
                } as React.CSSProperties}
              >
                <span>Start Exercise</span>
                <ChevronRight className="arrow-icon" size={18} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* ────────────────── STANDARD (1x1) & TALL (1x2) CARDS ────────────────── */}
      {size !== 'hero' && (
        <>
          {/* Duration Badge Top-Right */}
          <div className="bento-card-duration-badge" style={{ transform: 'translateZ(15px)' }}>
            ⏱ {formatDuration(exercise.duration_sec)}
          </div>

          {/* Favorite Heart Trigger */}
          <div className="bento-card-fav-wrap" onClick={(e) => e.stopPropagation()} style={{ transform: 'translateZ(15px)' }}>
            <motion.button
              animate={heartControls}
              whileHover={shouldReduceMotion ? {} : { scale: 1.2 }}
              onClick={handleFavClick}
              className="fav-btn"
              aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
            >
              {particles.map((p) => (
                <span
                  key={p.id}
                  className="fav-particle"
                  style={{
                    top: '50%',
                    left: '50%',
                    transform: `translate(calc(-50% + ${p.tx}), calc(-50% + ${p.ty}))`
                  }}
                />
              ))}
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill={isFav ? 'var(--accent, #C8F135)' : 'none'}
                stroke={isFav ? 'var(--accent, #C8F135)' : '#ffffff'}
                strokeWidth="2.2"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </motion.button>
          </div>

          {/* Full Bleed Image (Reveal clip-path, Parallax layer 25px) */}
          <div className="bento-card-img-container" style={{ transform: 'translateZ(25px)' }}>
            <img
              src={resolveCardImage(exercise)}
              alt=""
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none'
              }}
            />
          </div>

          {/* Bottom vignette gradient */}
          <div className="bento-card-gradient" />

          {/* Content overlays (translateZ 0px) */}
          <div className="bento-card-content" style={{ transform: 'translateZ(0px)' }}>
            <div className="bento-card-tags">
              <span className="cat-lbl">{exercise.category.name}</span>
              <span className="diff-lbl">{exercise.difficulty}</span>
            </div>

            <h3 className="bento-card-title">
              {exercise.name} {isPremiumLocked && <span className="lock-icon">🔒</span>}
            </h3>

            {size === 'tall' && (
              <p className="bento-card-desc">{exercise.description}</p>
            )}
          </div>

          {/* Bouncy Hover Play Button bottom-right */}
          <div className="bento-card-play-btn-wrap" style={{ transform: 'translateZ(30px)' }}>
            <button
              className={`play-btn ${isClicked ? 'clicked' : ''}`}
              onClick={handlePlayClick}
              style={{
                borderColor: 'var(--accent, #C8F135)',
                background: isHovered ? 'var(--accent, #C8F135)' : 'transparent',
                color: isHovered ? '#0a0a0a' : 'var(--accent, #C8F135)'
              }}
            >
              {ripples.map((r) => (
                <span key={r.id} className={`ripple ${r.type}`} />
              ))}
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
          </div>

          {/* Dynamic Completion bar at the bottom */}
          <div className="bento-card-completion-bar-wrap">
            <div
              className="completion-fill"
              style={{
                width: `${progressBarWidth}%`,
                background: 'var(--accent, #C8F135)',
                boxShadow: '0 0 6px rgba(var(--accent-rgb, 200, 241, 53), 0.6)'
              }}
            />
          </div>
        </>
      )}
    </motion.div>
  )
}
