import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { useExercises, type Exercise, type DifficultyFilter } from '../../../hooks/useExercises'
import { api, ROUTES } from '../../../lib/api'
import { inv } from '../../../lib/queryClient'
import { useDashboard } from '../../../hooks/useDashboard'
import { useFocusTrap } from '../../../hooks/useFocusTrap'
import { useAuth } from '../../../hooks/useAuth'
import { useConditions } from '../../../hooks/useConditions'
import { staggerContainer, staggerItem, buttonHover, clickActive } from '../../../lib/motionTokens'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

// Child components
import RightSidebar from './components/RightSidebar'
import RecommendationHero from './components/RecommendationHero'
import CategoryGrid from './components/CategoryGrid'
import ExerciseListRow from './components/ExerciseListRow'
import ProgressRing from './components/ProgressRing'
import CinematicExCard from './components/CinematicExCard'
import BentoExerciseCard from './components/BentoExerciseCard'
import BentoAmbientParticles from './components/BentoAmbientParticles'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'

import './ExerciseLibraryV2.css'

// SVG Timer constants
const RADIUS = 54
const CIRC = 2 * Math.PI * RADIUS

function ringColor(pct: number) {
  if (pct > 0.5) return 'var(--lime, #C8F135)'
  if (pct > 0.25) return '#F1A935'
  return '#ef4444'
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

// ── Exercise Playback Modal ──
interface ExerciseModalProps {
  exerciseId: string | null
  isOpen: boolean
  onClose: () => void
  onNext: () => void
}

function ExerciseModal({ exerciseId, isOpen, onClose, onNext }: ExerciseModalProps) {
  const detailQuery = useQuery<Exercise>({
    queryKey: ['exercise', exerciseId],
    queryFn: () => api.get<Exercise>(ROUTES.EX.detail(exerciseId!)),
    enabled: !!exerciseId && isOpen,
    staleTime: 5 * 60_000,
  })

  const ex = detailQuery.data

  const totalSecs = ex?.duration_sec ?? 90
  const steps = ex?.instructions?.split('\n').filter(Boolean) ?? []
  const secsPerStep = steps.length > 0 ? Math.floor(totalSecs / steps.length) : totalSecs

  const [timeLeft, setTimeLeft] = useState(totalSecs)
  const [isRunning, setIsRunning] = useState(false)
  const [isDone, setIsDone] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  useFocusTrap(modalRef, isOpen, onClose)

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const [sessionId, setSessionId] = useState<string | null>(null)

  const startSessionMutation = useMutation({
    mutationFn: () =>
      api.post<{ id: string }>(ROUTES.SCHED.sessions, {
        exercise_id: exerciseId,
        status: 'in_progress',
      }),
    onSuccess: (data) => {
      setSessionId(data.id)
      setIsRunning(true)
    },
  })

  const handleStartToggle = () => {
    if (!isRunning) {
      if (timeLeft === totalSecs && !sessionId) {
        startSessionMutation.mutate()
      } else {
        setIsRunning(true)
      }
    } else {
      setIsRunning(false)
    }
  }

  useEffect(() => {
    setTimeLeft(totalSecs)
    setIsRunning(false)
    setIsDone(false)
    setCurrentStep(0)
    setSessionId(null)
  }, [exerciseId, isOpen, totalSecs])

  useEffect(() => {
    if (!isRunning) {
      clearTimer()
      return
    }
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearTimer()
          setIsRunning(false)
          setIsDone(true)
          return 0
        }
        const elapsed = totalSecs - (prev - 1)
        setCurrentStep(Math.min(Math.floor(elapsed / secsPerStep), steps.length - 1))
        return prev - 1
      })
    }, 1000)
    return clearTimer
  }, [isRunning, clearTimer, totalSecs, secsPerStep, steps.length])

  useEffect(() => {
    if (!isOpen) return
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [isOpen, onClose])

  const { mutate: complete, isPending: completePending } = useMutation({
    mutationFn: () => {
      if (sessionId) {
        return api.patch(ROUTES.DASH.completeSession(sessionId), {
          completed_at: new Date().toISOString(),
        })
      } else if (exerciseId) {
        const now = new Date().toISOString()
        return api.post(ROUTES.SCHED.sessions, {
          exercise_id: exerciseId,
          status: 'completed',
          scheduled_at: now,
          completed_at: now,
        })
      }
      return Promise.resolve()
    },
    onSuccess: () => {
      inv.allOnComplete()
      onClose()
    },
  })

  const pct = timeLeft / totalSecs
  const svgOffset = CIRC * (1 - pct)
  const stroke = ringColor(pct)

  if (!isOpen) return null

  return (
    <div
      ref={modalRef}
      className={`ex-modal-overlay open`}
      role="dialog"
      aria-modal="true"
      aria-label="Exercise modal"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="ex-modal">
        <button
          className="modal-close"
          onClick={isDone ? () => complete() : onClose}
          style={{ zIndex: 10 }}
          disabled={completePending}
        >
          ✕
        </button>

        {!isDone && (
          <div id="exV" style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div className="modal-badge-row">
              <div className="modal-live-dot" />
              <span className="modal-badge">{ex?.category?.name ?? '…'}</span>
            </div>

            <div style={{
              background: 'rgba(255,255,255,0.03)',
              borderRadius: '20px',
              padding: '16px',
              width: '80px',
              height: '80px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '24px',
              border: '1px solid var(--border)',
              boxShadow: '0 8px 30px rgba(0,0,0,0.3)'
            }}>
              <span style={{ fontSize: '2.5rem' }}>{ex?.category?.icon ?? '💪'}</span>
            </div>

            <h2 className="modal-name">{ex?.name ?? (detailQuery.isLoading ? 'Loading…' : '—')}</h2>
            <p className="modal-cat">{ex?.description}</p>

            <div className="ring-wrap">
              <svg className="ring-svg" viewBox="0 0 120 120">
                <circle className="ring-track" cx="60" cy="60" r={RADIUS} />
                <circle
                  className="ring-fill"
                  cx="60"
                  cy="60"
                  r={RADIUS}
                  stroke={stroke}
                  strokeDasharray={CIRC}
                  strokeDashoffset={svgOffset}
                  style={{ filter: `drop-shadow(0 0 8px ${stroke})` }}
                />
              </svg>
              <div className="ring-center">
                <div className="ring-time">{fmt(timeLeft)}</div>
                <div className="ring-label">
                  {isRunning ? 'In Progress' : timeLeft === totalSecs ? 'Ready' : 'Paused'}
                </div>
              </div>
            </div>

            <div className="modal-steps">
              {steps.map((step, i) => (
                <div
                  key={i}
                  className={`modal-step${i === currentStep ? ' current' : ''}${i < currentStep ? ' done' : ''}`}
                >
                  <span className="step-num">{i + 1}. </span>
                  <span className="step-name">{step}</span>
                </div>
              ))}
            </div>

            <div className="modal-controls">
              <button
                className={`ctrl-btn ${isRunning ? 'ctrl-pause' : 'ctrl-start'}`}
                onClick={handleStartToggle}
                disabled={startSessionMutation.isPending}
              >
                {startSessionMutation.isPending
                  ? 'Loading...'
                  : isRunning
                    ? '⏸ Pause'
                    : timeLeft === totalSecs
                      ? '▶ Start'
                      : '▶ Resume'}
              </button>
              <button
                className="ctrl-btn ctrl-skip"
                onClick={() => {
                  clearTimer()
                  setIsRunning(false)
                  setIsDone(true)
                  setTimeLeft(0)
                }}
                aria-label="Skip exercise"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ display: 'block' }}>
                  <path d="M5 4l10 8-10 8V4zM19 5v14" fill="currentColor" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {isDone && (
          <div className="done-view" id="dV">
            <div className="done-confetti">🎉</div>
            <h2 className="done-title">Nailed it!</h2>
            <p className="done-msg">{ex?.name ?? 'Exercise'} complete! +1 break · Streak safe 🔥</p>
            <div className="done-actions">
              <button
                className="done-btn done-btn-primary"
                onClick={() => { complete(); onNext() }}
                disabled={completePending}
              >
                Next Exercise →
              </button>
              <button
                className="done-btn done-btn-secondary"
                onClick={() => complete()}
                disabled={completePending}
              >
                Back to Library
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main Page Component ──
export default function ExerciseLibraryV2() {
  const navigate = useNavigate()
  const { meetsplan, user } = useAuth()
  const isPremium = meetsplan('basic')

  const {
    search,
    setSearch,
    category,
    setCategory,
    difficulty,
    setDifficulty,
    page,
    setPage,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    categories,
    exercises,
    favourites,
    isFavourite,
    toggleFavourite,
  } = useExercises(12)

  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])



  const { data: dashData } = useDashboard()
  const { safeExercises: userSafeQuery } = useConditions()
  const userSafeList = userSafeQuery?.data ?? []

  // Derive sorted schedule items (UP NEXT first, then upcoming chronologically, then completed/skipped chronologically)
  const sortedTodaySchedule = useMemo(() => {
    const rawSchedule = dashData?.today_schedule || [];
    if (rawSchedule.length === 0) return [];

    // Check if there is an active UP NEXT item (in_progress = 'current' in some scheduler responses)
    const hasUpNext = rawSchedule.some((item: any) => item.status === 'current' || item.status === 'in_progress');
    if (!hasUpNext) {
      // Default: chronologically ordered if no UP NEXT exists
      return [...rawSchedule];
    }

    const upNextItems = rawSchedule.filter((item: any) => item.status === 'current' || item.status === 'in_progress');
    const upcomingItems = rawSchedule.filter((item: any) => item.status === 'scheduled');
    const pastItems = rawSchedule.filter((item: any) => item.status === 'completed' || item.status === 'skipped');

    return [...upNextItems, ...upcomingItems, ...pastItems];
  }, [dashData?.today_schedule]);

  // Recommended Tabs local state
  const [activeTab, setActiveTab] = useState<'all' | 'trending' | 'new' | 'favorites'>('all')

  // Modal playback state (kept for quick-preview; primary launch now navigates to full player)
  const [openExId, setOpenExId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const openExercise = useCallback((id: string) => {
    // Navigate to full-screen Exercise Player page
    navigate(`/exercise/${id}/start`)
  }, [navigate])

  const closeModal = useCallback(() => {
    setModalOpen(false)
    setTimeout(() => setOpenExId(null), 320)
  }, [])

  // Derive all active exercises
  const allExercises = exercises.data?.exercises ?? []

  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!prefersReduced) {
      const lenis = new Lenis({
        duration: 1.5,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      })
      lenisRef.current = lenis
      gsap.ticker.add((time: number) => lenis.raf(time * 1000))
      lenis.on('scroll', ScrollTrigger.update)
    }

    return () => {
      ScrollTrigger.getAll().forEach((t) => t.kill())
      if (lenisRef.current) {
        lenisRef.current.destroy()
        lenisRef.current = null
      }
    }
  }, [])

  const bentoGridRef = useRef<HTMLDivElement>(null)

  const sortOptions = [
    { value: 'default-asc', label: 'Sort: Recommended', sortBy: 'display_order', sortOrder: 'asc' },
    { value: 'name-asc', label: 'Sort: Name (A-Z)', sortBy: 'name', sortOrder: 'asc' },
    { value: 'name-desc', label: 'Sort: Name (Z-A)', sortBy: 'name', sortOrder: 'desc' },
    { value: 'duration_sec-asc', label: 'Sort: Duration (Shortest)', sortBy: 'duration_sec', sortOrder: 'asc' },
    { value: 'duration_sec-desc', label: 'Sort: Duration (Longest)', sortBy: 'duration_sec', sortOrder: 'desc' },
    { value: 'difficulty-asc', label: 'Sort: Difficulty (Beginner First)', sortBy: 'difficulty', sortOrder: 'asc' },
    { value: 'difficulty-desc', label: 'Sort: Difficulty (Advanced First)', sortBy: 'difficulty', sortOrder: 'desc' },
  ]
  const currentOption = sortOptions.find(o =>
    o.sortBy === sortBy && o.sortOrder === sortOrder
  ) || sortOptions[0]

  const [sortDropdownOpen, setSortDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSortDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  // Scattered grid assembly animation on mount / page change (NetEase DHXY Style)
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const cards = bentoGridRef.current?.querySelectorAll('.bento-card')
    if (!cards || cards.length === 0) return

    // Fade in grid container scale up
    gsap.fromTo(bentoGridRef.current,
      { opacity: 0, scale: 0.95 },
      { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }
    )

    // Assembly stagger from center outwards
    const centerIdx = Math.floor(cards.length / 2)
    cards.forEach((card, idx) => {
      const dist = Math.abs(idx - centerIdx)
      const staggerDelay = dist * 0.08

      const scatteredX = (Math.random() - 0.5) * 200 // ±100px
      const scatteredY = (Math.random() - 0.5) * 200 // ±100px
      const scatteredRot = (Math.random() - 0.5) * 10 // ±5deg

      gsap.fromTo(card,
        {
          opacity: 0,
          x: scatteredX,
          y: scatteredY,
          rotate: scatteredRot
        },
        {
          opacity: 1,
          x: 0,
          y: 0,
          rotate: 0,
          duration: 0.8,
          ease: 'power3.out',
          delay: staggerDelay,
          clearProps: 'transform,rotate'
        }
      )
    })
  }, [allExercises, page])

  // Scroll-triggered layout morphing (Digitalists Inspired)
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const cards = bentoGridRef.current?.querySelectorAll('.bento-card')
    if (!cards || cards.length === 0) return

    const triggers: ScrollTrigger[] = []

    cards.forEach((card) => {
      const trigger = ScrollTrigger.create({
        trigger: card,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          const rect = card.getBoundingClientRect()
          const viewportHeight = window.innerHeight
          const cardCenter = rect.top + rect.height / 2
          const distanceToViewportCenter = Math.abs(cardCenter - viewportHeight / 2)

          const maxDistance = viewportHeight / 2 + rect.height / 2
          const factor = Math.min(1, distanceToViewportCenter / maxDistance)

          const scale = 1.01 - factor * 0.03
          const brightness = 1.05 - factor * 0.15

          gsap.to(card, {
            scale: scale,
            filter: `brightness(${brightness})`,
            duration: 0.1,
            overwrite: 'auto'
          })
        }
      })
      triggers.push(trigger)
    })

    return () => {
      triggers.forEach(t => t.kill())
    }
  }, [allExercises, page])

  const recRowRef = useRef<HTMLDivElement>(null)
  const scheduleRowRef = useRef<HTMLDivElement>(null)
  const [centerIndex, setCenterIndex] = useState<number>(0)

  const scrollRow = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (!ref.current) return
    const scrollAmount = direction === 'left' ? -340 : 340
    ref.current.scrollBy({ left: scrollAmount, behavior: 'smooth' })
  }

  const handleRecScroll = useCallback(() => {
    const row = recRowRef.current
    if (!row) return
    const cards = row.querySelectorAll('.el-v2-ex-card')
    if (!cards || cards.length === 0) return

    const rowRect = row.getBoundingClientRect()
    const rowCenter = rowRect.left + rowRect.width / 2

    let minDiff = Infinity
    let closestIdx = 0

    cards.forEach((card, idx) => {
      const rect = card.getBoundingClientRect()
      const cardCenter = rect.left + rect.width / 2
      const diff = Math.abs(cardCenter - rowCenter)
      if (diff < minDiff) {
        minDiff = diff
        closestIdx = idx
      }
    })

    if (closestIdx !== centerIndex) {
      setCenterIndex(closestIdx)
    }
  }, [centerIndex])

  useEffect(() => {
    const timer = setTimeout(handleRecScroll, 250)
    return () => clearTimeout(timer)
  }, [handleRecScroll])

  // ── Today's Recommendation (Personalized Daily 5 sequence rotation) ──
  const userId = user?.id ?? ''
  const userSeed = userId ? userId.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) : 0

  // 1. Determine day of the year (1 - 365) to rotate exactly once per day
  const now = new Date()
  const start = new Date(now.getFullYear(), 0, 0)
  const diff = now.getTime() - start.getTime()
  const oneDay = 1000 * 60 * 60 * 24
  const dayOfYear = Math.floor(diff / oneDay)

  const pool = userSafeList.length > 0
    ? userSafeList.filter((e) => e.is_featured)
    : allExercises.filter((e) => e.is_featured)

  const finalPool = pool.length > 0
    ? pool
    : (userSafeList.length > 0 ? userSafeList : allExercises)

  // 2. Select a stable set of 5 exercises for the day
  const daily5 = (() => {
    if (finalPool.length === 0) return []
    const poolSize = finalPool.length
    const startIndex = (dayOfYear + userSeed) % poolSize
    const selected = []
    for (let i = 0; i < Math.min(5, poolSize); i++) {
      selected.push(finalPool[(startIndex + i) % poolSize])
    }
    return selected
  })()

  // 3. Find which exercises have been completed today by the user
  const completedTodayNames = (() => {
    const recent = dashData?.recent_activity ?? []
    const todayStr = new Date().toDateString()
    return new Set(
      recent
        .filter((act: any) => {
          const dateStr = act.time_iso || act.time
          if (!dateStr) return false
          try {
            const parsedDate = new Date(dateStr)
            if (isNaN(parsedDate.getTime())) {
              // If it's not a full ISO date (e.g. short local time string "10:30 AM"),
              // it came from today's active dashboard response, so treat it as completed today.
              return true
            }
            return parsedDate.toDateString() === todayStr
          } catch {
            return false
          }
        })
        .map((act: any) => act.title?.toLowerCase().trim())
    )
  })()

  // 4. Determine the currently active recommended exercise
  const featuredExercise = (() => {
    if (daily5.length === 0) return null
    const nextUncompleted = daily5.find(e => !completedTodayNames.has(e.name.toLowerCase().trim()))
    return nextUncompleted || daily5[0]
  })()

  // 5. Count how many of the daily 5 have been completed today
  const dailyCompletedCount = daily5.filter(e => completedTodayNames.has(e.name.toLowerCase().trim())).length

  // Shuffle logic
  const handleShuffle = () => {
    if (allExercises.length <= 1) return
    let randomEx = featuredExercise
    while (randomEx?.id === featuredExercise?.id) {
      randomEx = allExercises[Math.floor(Math.random() * allExercises.length)]
    }
    if (randomEx) openExercise(randomEx.id)
  }

  // Listen to global Topbar Random Break clicks
  useEffect(() => {
    const handleRandomBreak = () => handleShuffle()
    window.addEventListener('trigger-random-break', handleRandomBreak)
    return () => window.removeEventListener('trigger-random-break', handleRandomBreak)
  }, [allExercises, featuredExercise])

  // Next exercise skip in modal
  const handleNext = () => {
    const pool = allExercises.filter((e) => e.id !== openExId)
    if (!pool.length) return
    setOpenExId(pool[Math.floor(Math.random() * pool.length)].id)
  }

  // ── Recommended row filter based on Tab selection ──
  const recommendedList = (() => {
    if (activeTab === 'favorites') {
      return favourites.data ?? []
    }
    if (activeTab === 'trending') {
      return allExercises.filter((e) => e.is_featured)
    }
    if (activeTab === 'new') {
      return allExercises.filter((e) => e.difficulty === 'advanced' || e.difficulty === 'intermediate')
    }
    // Default tab ('all' / 'Recommended for You'): Use user-specific safe exercises
    if (userSafeList.length > 0) {
      return userSafeList.slice(0, 5)
    }
    return allExercises.slice(0, 5)
  })()

  // ── Completed Today (uses enriched API fields — filtered for Today in local timezone) ──
  const completedToday = useMemo(() => {
    const recent = dashData?.recent_activity ?? []
    if (recent.length === 0) return []

    const todayStr = new Date().toDateString()

    // Deduplicate by exercise_slug (keep only the most recent completion per exercise)
    const seen = new Set<string>()
    return recent
      .filter(activity => {
        // 1. Must be completed
        if (activity.completed === false) return false

        // 2. Filter for Today in local timezone
        const dateStr = activity.time_iso || activity.completed_at || activity.scheduled_at
        if (!dateStr) return false
        try {
          const parsedDate = new Date(dateStr)
          if (isNaN(parsedDate.getTime())) {
            if (activity.time && !activity.time.toLowerCase().includes('today')) {
              return false
            }
          } else if (parsedDate.toDateString() !== todayStr) {
            return false
          }
        } catch {
          return false
        }

        // 3. Deduplicate by exercise_slug or title
        const key = activity.exercise_slug || activity.title?.toLowerCase().trim()
        if (!key || seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, 8)
  }, [dashData?.recent_activity])

  return (
    <div className="el-v2">

      {/* ─── Main Two Column Content (Hero and Progress Sidebar) ─── */}
      <div className="el-v2-grid" style={{ marginBottom: '32px' }}>

        {/* Left Column (Hero Card) */}
        <div className="el-v2-main-col" style={{ display: 'flex', flexDirection: 'column' }}>
          <RecommendationHero
            exercise={featuredExercise}
            hydrationText={dashData?.stats?.breaks_today != null ? `${(dashData.stats.breaks_today * 0.5 + 1.2).toFixed(1)}L / 3L` : '2.1L / 3L'}
            onStart={openExercise}
            onShuffle={handleShuffle}
            completedCount={dailyCompletedCount}
            totalCount={daily5.length}
            dailyList={daily5}
          />
        </div>

        {/* Right Column Sidebar Panel */}
        <RightSidebar stats={dashData?.stats} todaySchedule={dashData?.today_schedule || []} />

      </div>

      {/* ─── Full Width Sections Below Top Grid ─── */}

      {/* Today's Schedule Exercise */}
      <div style={{ marginBottom: '32px' }}>
        <div className="el-v2-section-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3>Today's Schedule Exercise</h3>
          <div className="el-v2-scroll-controls">
            <button
              className="el-v2-scroll-btn"
              onClick={() => scrollRow(scheduleRowRef, 'left')}
              aria-label="Previous exercises in schedule"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className="el-v2-scroll-btn"
              onClick={() => scrollRow(scheduleRowRef, 'right')}
              aria-label="Next exercises in schedule"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div
          ref={scheduleRowRef}
          className="el-v2-rec-row"
          style={{ position: 'relative' }}
        >
          {/* Ambient drifting orb behind cards */}
          <div className="el-v2-ex-ambient-orb" />

          {sortedTodaySchedule.map((item: any, idx: number) => {
            const isCompleted = item.status === 'completed';
            const isSkipped = item.status === 'skipped';
            const isCurrent = item.status === 'current';

            // Use slug/id from the schedule API directly (set by backend scheduler).
            // Fall back to name-based match from paginated list only as last resort.
            const schedExSlug: string | null = item.exercise_slug ?? null;
            const schedExDbId: string | null = item.exercise_db_id ?? null;
            const matchedEx = schedExDbId
              ? allExercises.find((ex: any) => ex.id === schedExDbId)
              : allExercises.find((ex: any) => ex.name.toLowerCase() === item.exercise.toLowerCase());

            // Build virtual exercise structure to pass to CinematicExCard.
            // The "id" here is only used for favourites lookup — navigation uses schedExSlug.
            const displayEx = matchedEx || {
              id: schedExDbId || item.id || `sched-${idx}`,
              slug: schedExSlug || item.exercise.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'stretch',
              name: item.exercise,
              description: 'Intelligent posture & stretch break',
              category: { id: 'sched', slug: 'stretches', name: 'Schedule', icon: '⏰' },
              difficulty: 'beginner' as const,
              duration_sec: item.duration_secs || 90,
              reps_default: null,
              sets_default: null,
              muscle_groups: ['Schedule Break'],
              is_featured: false
            };

            const isFav = isFavourite(displayEx.id);

            // Mapped status styling values
            let badgeText = 'UPCOMING';
            let badgeColor = 'var(--muted)';
            let badgeBg = 'rgba(255,255,255,0.06)';
            if (isCompleted) {
              badgeText = 'COMPLETED';
              badgeColor = 'var(--lime)';
              badgeBg = 'rgba(200, 241, 53, 0.12)';
            } else if (isSkipped) {
              badgeText = 'SKIPPED';
              badgeColor = '#ef4444';
              badgeBg = 'rgba(239, 68, 68, 0.12)';
            } else if (isCurrent) {
              badgeText = 'NEXT UP';
              badgeColor = 'var(--accent-teal, #35f1c8)';
              badgeBg = 'rgba(53, 241, 200, 0.15)';
            }

            return (
              <div key={displayEx.id} style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  zIndex: 10,
                  fontSize: '0.65rem',
                  fontWeight: 800,
                  background: badgeBg,
                  color: badgeColor,
                  padding: '4px 10px',
                  borderRadius: '100px',
                  backdropFilter: 'blur(4px)',
                  fontFamily: 'monospace',
                  border: isCurrent ? '1px solid var(--lime)' : '1px solid rgba(255,255,255,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  {isCurrent && <span className="sched-time-pulse" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#35f1c8' }} />}
                  <span>🕒 {item.time}</span>
                  <span>·</span>
                  <span>{badgeText}</span>
                </div>
                <CinematicExCard
                  exercise={displayEx}
                  isFav={isFav}
                  onFavToggle={toggleFavourite}
                  onStart={() => openExercise(displayEx.slug || displayEx.id)}
                  index={idx}
                  nowPlaying={isCurrent}
                  className={isCurrent ? 'center-focus' : 'side-focus'}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommended Row with Custom Tab selectors */}
      <div style={{ marginBottom: '32px' }}>
        <div className="el-v2-section-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0 }}>Recommended for You</h3>
            <div className="el-v2-tabs">
              <button
                className={activeTab === 'all' ? 'active' : ''}
                onClick={() => setActiveTab('all')}
              >
                All
              </button>
              <button
                className={activeTab === 'trending' ? 'active' : ''}
                onClick={() => setActiveTab('trending')}
              >
                Trending
              </button>
              <button
                className={activeTab === 'new' ? 'active' : ''}
                onClick={() => setActiveTab('new')}
              >
                New
              </button>
              <button
                className={activeTab === 'favorites' ? 'active' : ''}
                onClick={() => setActiveTab('favorites')}
              >
                Favorites
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="el-v2-scroll-controls">
              <button
                className="el-v2-scroll-btn"
                onClick={() => scrollRow(recRowRef, 'left')}
                aria-label="Previous recommended exercises"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                className="el-v2-scroll-btn"
                onClick={() => scrollRow(recRowRef, 'right')}
                aria-label="Next recommended exercises"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <a href="#all-exercises" className="view-all">View all</a>
          </div>
        </div>

        <div
          ref={recRowRef}
          onScroll={handleRecScroll}
          className="el-v2-rec-row"
          style={{ position: 'relative' }}
        >
          {/* Ambient drifting orb behind cards */}
          <div className="el-v2-ex-ambient-orb" />

          {recommendedList.slice(0, 5).map((ex, idx) => {
            const isFav = isFavourite(ex.id)
            return (
              <CinematicExCard
                key={ex.id}
                exercise={ex}
                isFav={isFav}
                onFavToggle={toggleFavourite}
                onStart={openExercise}
                index={idx}
                nowPlaying={idx === 0}
                className={idx === centerIndex ? 'center-focus' : 'side-focus'}
              />
            )
          })}
        </div>
      </div>

      {/* Completed Today Section */}
      <div style={{ marginBottom: '32px' }} data-testid="completed-recently-section">
        <div className="el-v2-section-head">
          <h3 data-testid="completed-recently-title">Completed Today</h3>
          <span
            onClick={() => navigate('/progress')}
            className="view-all"
            style={{ cursor: 'pointer' }}
            data-testid="completed-recently-view-all"
          >
            View all
          </span>
        </div>

        {completedToday.length === 0 ? (
          <div className="el-v2-done-empty" data-testid="completed-recently-empty">
            <span style={{ fontSize: '2.2rem', margin: '0 0 4px 0' }}>🏃</span>
            <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', fontWeight: 700 }}>
              No completed exercises today
            </h4>
            <p style={{ margin: '0 0 16px 0', fontSize: '0.82rem', maxWidth: '340px' }}>
              Your first micro-break is waiting. Take 60–90 seconds to move, reset, and recharge.
            </p>
            <button
              className="el-v2-start-break-btn"
              data-testid="completed-recently-start-btn"
              onClick={() => {
                if (featuredExercise?.slug) {
                  openExercise(featuredExercise.slug)
                } else {
                  openExercise('seated-cat-cow')
                }
              }}
              style={{
                background: 'var(--accent)',
                color: '#07080D',
                border: 'none',
                borderRadius: '100px',
                padding: '9px 20px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(var(--accent-rgb, 200, 241, 53), 0.25)',
                transition: 'all 0.2s ease',
              }}
            >
              Start a Micro-Break
            </button>
          </div>
        ) : (
          <motion.div
            className="el-v2-done-row"
            variants={staggerContainer}
            initial="hidden"
            animate="show"
          >
            {completedToday.map((c, idx) => {
              const slug = c.exercise_slug || c.title?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'stretch'
              const difficultyLabel = c.difficulty
                ? c.difficulty.charAt(0).toUpperCase() + c.difficulty.slice(1)
                : 'Beginner'
              const xpLabel = `+${c.xp_earned ?? 200} XP`

              return (
                <motion.div
                  key={`${c.id}-${idx}`}
                  variants={staggerItem}
                  className="el-v2-done-card"
                  role="button"
                  tabIndex={0}
                  aria-label={`Replay ${c.title}`}
                  data-testid="completed-recently-card"
                  onClick={() => navigate(`/exercise/${slug}/start`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') navigate(`/exercise/${slug}/start`)
                  }}
                  whileHover={{
                    y: -6,
                    scale: 1.03,
                    borderColor: 'var(--accent)',
                    boxShadow: '0 8px 24px rgba(var(--accent-rgb, 200, 241, 53), 0.12)'
                  }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 22 }}
                  style={{ position: 'relative', overflow: 'hidden', cursor: 'pointer' }}
                >
                  {/* Background Image Overlay */}
                  <img
                    src={new URL(`../../../../assets/exercise-${slug}.png`, import.meta.url).href}
                    alt=""
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: 0.25,
                      zIndex: 0
                    }}
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none'
                    }}
                  />

                  {/* Fallback Category Icon */}
                  <span
                    style={{
                      position: 'absolute',
                      top: '40%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      fontSize: '3rem',
                      opacity: 0.08,
                      pointerEvents: 'none',
                      zIndex: 0
                    }}
                  >
                    {c.category_icon || '💪'}
                  </span>

                  <div className="el-v2-done-check" style={{ zIndex: 1 }}>✓</div>
                  <div style={{ zIndex: 1, position: 'relative' }}>
                    <div className="name">{c.title}</div>
                    <div className="meta">
                      {c.duration_sec ? fmt(c.duration_sec) : c.meta} · {difficultyLabel}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
                      <div className="xp">{xpLabel}</div>
                      <div style={{ fontSize: '9px', color: 'var(--muted)', opacity: 0.7, lineHeight: 1 }}>{c.time}</div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        )}
      </div>

      {/* All Exercises Section */}
      <div id="all-exercises" style={{ marginBottom: '32px' }}>
        <div className="el-v2-section-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
          <h3 style={{ margin: 0 }}>All Exercises</h3>
          <div className="el-v2-search" style={{ margin: 0, flex: '1', maxWidth: '380px' }}>
            <span style={{ fontSize: '0.85rem' }}>🔍</span>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search exercises, routines..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <kbd>⌘ K</kbd>
          </div>
        </div>
        <div className="el-v2-filter-row">
          <motion.button
            className={`el-v2-chip${category === 'all' ? ' active' : ''}`}
            onClick={() => setCategory('all')}
            whileTap={{ scale: 0.95 }}
            transition={{ duration: 0.15 }}
          >
            All
          </motion.button>
          {(categories.data ?? []).map((cat) => (
            <motion.button
              key={cat.id}
              className={`el-v2-chip${category === cat.slug ? ' active' : ''}`}
              onClick={() => setCategory(cat.slug)}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.15 }}
            >
              {cat.name}
            </motion.button>
          ))}

          {/* Custom Sort Dropdown */}
          <div className="custom-dropdown" ref={dropdownRef}>
            <motion.button
              className="dropdown-trigger"
              onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              aria-haspopup="listbox"
              aria-expanded={sortDropdownOpen}
            >
              <span>{currentOption.label}</span>
              <ChevronDown
                className="chevron-icon"
                size={16}
                style={{
                  transform: sortDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)'
                }}
              />
            </motion.button>
            <AnimatePresence>
              {sortDropdownOpen && (
                <motion.ul
                  className="dropdown-options"
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: -4 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  role="listbox"
                >
                  {sortOptions.map((opt, i) => {
                    const isSelected = currentOption.value === opt.value;
                    return (
                      <motion.li
                        key={opt.value}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03, duration: 0.2 }}
                        className={`dropdown-opt ${isSelected ? 'selected' : ''}`}
                        role="option"
                        aria-selected={isSelected}
                        tabIndex={0}
                        onClick={() => {
                          setSortBy(opt.sortBy)
                          setSortOrder(opt.sortOrder as 'asc' | 'desc')
                          setSortDropdownOpen(false)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            setSortBy(opt.sortBy)
                            setSortOrder(opt.sortOrder as 'asc' | 'desc')
                            setSortDropdownOpen(false)
                          }
                        }}
                      >
                        <span>{opt.label}</span>
                        {isSelected && (
                          <motion.span
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.2 }}
                            style={{ color: 'var(--accent)', marginLeft: '8px', fontWeight: 'bold' }}
                          >
                            ✓
                          </motion.span>
                        )}
                      </motion.li>
                    );
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Cinematic Bento Grid */}
        <div className="bento-grid" ref={bentoGridRef} style={{ position: 'relative' }}>
          <BentoAmbientParticles />
          <AnimatePresence mode="popLayout" initial={false}>
            {allExercises.map((ex, idx) => {
              const globalIdx = (page - 1) * 12 + idx
              const cardSize = 'standard'
              return (
                <BentoExerciseCard
                  key={ex.id}
                  exercise={ex}
                  size={cardSize}
                  isFav={isFavourite(ex.id)}
                  isPremiumLocked={globalIdx >= 15 && !isPremium}
                  onFavToggle={toggleFavourite}
                  onStart={openExercise}
                  onLocked={() => navigate('/settings?tab=billing')}
                  index={idx}
                />
              )
            })}
          </AnimatePresence>
        </div>

        {/* Dynamic Numbered Pagination Controls */}
        {(() => {
          const totalExercises = exercises.data?.total ?? 0
          const totalPages = Math.ceil(totalExercises / 12)
          if (totalPages <= 1) return null

          const pageNumbers = []
          for (let i = 1; i <= totalPages; i++) {
            pageNumbers.push(i)
          }

          return (
            <div className="el-v2-pagination">
              <button
                className="pagination-btn arrow-btn"
                onClick={() => setPage((p: number) => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>

              <div className="pagination-numbers">
                {pageNumbers.map((num) => (
                  <button
                    key={num}
                    className={`pagination-btn number-btn ${page === num ? 'active' : ''}`}
                    onClick={() => setPage(num)}
                    aria-label={`Go to page ${num}`}
                  >
                    {num}
                  </button>
                ))}
              </div>

              <button
                className="pagination-btn arrow-btn"
                onClick={() => setPage((p: number) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )
        })()}
      </div>

      {/* Playback Modal */}
      <ExerciseModal
        exerciseId={openExId}
        isOpen={modalOpen}
        onClose={closeModal}
        onNext={handleNext}
      />
    </div>
  )
}
