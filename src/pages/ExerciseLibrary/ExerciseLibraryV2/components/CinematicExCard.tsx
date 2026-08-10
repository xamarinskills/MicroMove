import React, { useState, useRef, useEffect, useCallback } from 'react'
import { motion, useAnimation, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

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

interface CinematicExCardProps {
  exercise: Exercise
  isFav: boolean
  onFavToggle: (id: string) => void
  onStart: (id: string) => void
  className?: string
  index?: number
  nowPlaying?: boolean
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

export default function CinematicExCard({
  exercise,
  isFav,
  onFavToggle,
  onStart,
  className = '',
  index = 0,
  nowPlaying = false
}: CinematicExCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const heartControls = useAnimation()
  const shouldReduceMotion = useReducedMotion()
  
  const [particles, setParticles] = useState<BurstParticle[]>([])
  const particleIdRef = useRef(0)

  // Play button concentric ripples and click scale state
  const [ripples, setRipples] = useState<Ripple[]>([])
  const [isClicked, setIsClicked] = useState(false)

  // Consistent stable completion % calculation ranging 60% to 100%
  const completionPct = ((exercise.name.length * 9) % 41 + 60)
  const isCompleted = completionPct === 100

  // 1. Scroll-Triggered Entrance & Image Reveal
  useEffect(() => {
    const element = cardRef.current
    if (!element) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      element.classList.add('revealed')
      gsap.set(element, { opacity: 1, y: 0, rotateX: 0 })
      return
    }

    // Set initial entrance state
    gsap.set(element, { 
      opacity: 0, 
      y: 60, 
      rotateX: 15,
      transformPerspective: 1200,
      transformOrigin: '50% 100%'
    })

    const trigger = ScrollTrigger.create({
      trigger: element,
      start: 'top 85%',
      onEnter: () => {
        // Animate card entrance with stagger delay
        gsap.to(element, {
          opacity: 1,
          y: 0,
          rotateX: 0,
          duration: 0.8,
          delay: index * 0.12,
          ease: 'power4.out',
          overwrite: 'auto'
        })
        element.classList.add('revealed')
      },
      onLeaveBack: () => {
        gsap.set(element, { opacity: 0, y: 60, rotateX: 15 })
        element.classList.remove('revealed')
      }
    })

    return () => {
      trigger.kill()
    }
  }, [index])

  // 2. 3D Hover Tilt Mouse Coordinates Tracking
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const element = cardRef.current
    if (!element || shouldReduceMotion) return

    const rect = element.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    // Calculate normalized coordinates (-0.5 to 0.5) from center
    const xc = (x - rect.width / 2) / (rect.width / 2)
    const yc = (y - rect.height / 2) / (rect.height / 2)

    // Calculate tilt angles (max 8 degrees)
    const rotateX = -yc * 8
    const rotateY = xc * 8

    // Calculate shadow offsets (max 12px shift in opposite direction)
    const shadowX = -xc * 12
    const shadowY = 15 - yc * 10

    element.style.setProperty('--rotateX', `${rotateX}deg`)
    element.style.setProperty('--rotateY', `${rotateY}deg`)
    element.style.setProperty('--shadowX', `${shadowX}px`)
    element.style.setProperty('--shadowY', `${shadowY}px`)
  }

  const handleMouseLeave = () => {
    const element = cardRef.current
    if (!element) return
    
    element.style.removeProperty('--rotateX')
    element.style.removeProperty('--rotateY')
    element.style.removeProperty('--shadowX')
    element.style.removeProperty('--shadowY')
  }

  // 3. Heart Click Scale Bounce + Particle Burst
  const handleFavClick = async (e: React.MouseEvent) => {
    e.stopPropagation()
    onFavToggle(exercise.id)

    if (shouldReduceMotion) return

    // Trigger spring-based scale bounce sequence (1 -> 1.3 -> 0.9 -> 1.1 -> 1)
    await heartControls.start({
      scale: [1, 1.3, 0.9, 1.1, 1],
      transition: { duration: 0.5, ease: 'easeInOut' }
    })

    // Spawn 6 explosion particles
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

  // 4. Play Button Click ripples
  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onStart(exercise.id)

    if (shouldReduceMotion) return

    // Click scale-down bounce
    setIsClicked(true)
    setTimeout(() => setIsClicked(false), 150)

    // Concentric Ripples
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

  // 64px circular progress properties (circumference = 188.5)
  const targetOffset = 188.5 * (1 - completionPct / 100)
  const themeColor = exercise.category.theme_color ?? '#c8f04d'

  return (
    <div
      ref={cardRef}
      className={`el-v2-ex-card ${nowPlaying ? 'now-playing-active' : ''} ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => onStart(exercise.id)}
      role="button"
      tabIndex={0}
      aria-label={`Start recommended exercise: ${exercise.name}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onStart(exercise.id)
        }
      }}
      style={{
        '--target-offset': targetOffset
      } as React.CSSProperties}
    >
      {/* Marching Ants SVG Border for Active Now Playing Card */}
      {nowPlaying && (
        <svg className="marching-ants-border" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', rx: 16, zIndex: 10 }}>
          <rect x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="16" fill="none" stroke="#c8f04d" strokeWidth="2" strokeDasharray="6,4" />
        </svg>
      )}

      {/* 1. Full Bleed Background Image (Parallax layer 30px) */}
      <div className="el-v2-ex-image-container">
        <img
          src={resolveCardImage(exercise)}
          alt=""
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none'
          }}
        />
      </div>

      {/* 2. Gradient Overlay (Parallax layer 10px) */}
      <div className="el-v2-ex-overlay" />

      {/* 3. Top Badges (Duration + Favorites Heart) */}
      <div className="el-v2-ex-duration-badge">
        {formatDuration(exercise.duration_sec)}
      </div>

      <div className="el-v2-ex-fav-wrap" onClick={(e) => e.stopPropagation()}>
        <motion.button
          animate={heartControls}
          whileHover={shouldReduceMotion ? {} : { scale: 1.2 }}
          onClick={handleFavClick}
          style={{
            background: 'none',
            border: 'none',
            padding: '6px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isFav ? '#c8f04d' : '#ffffff',
            opacity: isFav ? 1 : 0.6,
            transition: 'color 0.2s, opacity 0.2s',
            position: 'relative'
          }}
          aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
        >
          {/* Heart Particles Burst */}
          {particles.map((p) => (
            <span
              key={p.id}
              className="el-v2-fav-particle"
              style={{
                top: '50%',
                left: '50%',
                style: {
                  '--tx': p.tx,
                  '--ty': p.ty
                }
              } as React.CSSProperties}
            />
          ))}

          {/* SVG Heart Icon */}
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill={isFav ? 'var(--accent, #C8F135)' : 'none'}
            stroke={isFav ? 'var(--accent, #C8F135)' : '#ffffff'}
            strokeWidth="2.2"
            style={{
              transition: 'fill 0.3s ease, stroke 0.3s ease'
            }}
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </motion.button>
      </div>

      {/* 4. Bottom Left Info Block (Parallax layers) */}
      <div className="el-v2-ex-info-block">
        <span className="el-v2-ex-category-pill" style={{ color: themeColor, borderColor: `${themeColor}40`, background: `${themeColor}1f` }}>
          {exercise.category.name}
        </span>
        <h4>{exercise.name}</h4>
        <p>{exercise.description}</p>
      </div>

      {/* 5. Bottom Right Progress Ring & Play Button (Parallax layer 40px base, 50px hover) */}
      <div className="el-v2-ex-action-block">
        <div className={`el-v2-ex-progress-ring ${isCompleted ? 'completed' : ''}`}>
          {/* Circular Progress Ring (64px) */}
          <svg>
            <circle className="track" cx="32" cy="32" r="30" />
            <circle className="progress" cx="32" cy="32" r="30" />
          </svg>

          {/* Centered Play Button (48px) */}
          <button
            className={`el-v2-ex-play-btn ${isClicked ? 'clicked' : ''}`}
            aria-label={nowPlaying ? `Pause recommended workout: ${exercise.name}` : `Start recommended workout: ${exercise.name}`}
            onClick={handlePlayClick}
          >
            {/* Click concentric ripples */}
            {ripples.map((r) => (
              <span key={r.id} className={`el-v2-ex-ripple ${r.type}`} />
            ))}

            {/* Play/Pause SVG Morph based on Now Playing */}
            <svg viewBox="0 0 24 24" width="16" height="16">
              {nowPlaying ? (
                // Pause Bars
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              ) : (
                // Play Triangle
                <path d="M8 5v14l11-7z" />
              )}
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
