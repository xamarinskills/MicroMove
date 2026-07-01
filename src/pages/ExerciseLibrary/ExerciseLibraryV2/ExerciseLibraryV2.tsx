import React, { useState, useEffect, useRef, useCallback } from 'react'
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

// Child components
import RightSidebar from './components/RightSidebar'
import RecommendationHero from './components/RecommendationHero'
import CategoryGrid from './components/CategoryGrid'
import ExerciseListRow from './components/ExerciseListRow'
import ProgressRing from './components/ProgressRing'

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
        return api.post(ROUTES.SCHED.sessions, {
          exercise_id: exerciseId,
          status: 'completed',
        })
      }
      return Promise.resolve()
    },
    onSuccess: () => {
      inv.dashboard()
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
                  <path d="M5 4l10 8-10 8V4zM19 5v14" fill="currentColor"/>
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
  } = useExercises()



  const { data: dashData } = useDashboard()
  const { safeExercises: userSafeQuery } = useConditions()
  const userSafeList = userSafeQuery?.data ?? []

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

  // ── Completed recently logic (deriving from sessions) ──
  const completedRecently = (() => {
    const recent = dashData?.recent_activity ?? []
    if (recent.length > 0) {
      return recent
        .map(activity => {
          const matched = allExercises.find(e => e.name.toLowerCase() === activity.title?.toLowerCase())
          if (matched) return matched
          // Return a placeholder exercise if not matched in the current query subset
          return {
            id: activity.id,
            slug: activity.title?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'stretch',
            name: activity.title || 'Completed Session',
            duration_sec: 120, // default 2 minutes
            difficulty: 'beginner' as const,
            category: { id: '', slug: '', name: 'Stretch', icon: '💪' },
            muscle_groups: ['Full Body'],
            is_featured: false
          }
        })
    }
    // Fallback to mockup items if no database records are found
    return allExercises.slice(0, 6)
  })()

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
        <RightSidebar stats={dashData?.stats} />

      </div>

      {/* ─── Full Width Sections Below Top Grid ─── */}
      
      {/* Explore by Category */}
      <div style={{ marginBottom: '32px' }}>
        <div className="el-v2-section-head">
          <h3>Explore by Category</h3>
        </div>
        <CategoryGrid
          categories={categories.data ?? []}
          activeCategory={category}
          onSelectCategory={setCategory}
        />
      </div>

      {/* Recommended Row with Custom Tab selectors */}
      <div style={{ marginBottom: '32px' }}>
        <div className="el-v2-section-head">
          <h3>Recommended for You</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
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
            <a href="#all-exercises" className="view-all">View all</a>
          </div>
        </div>

        <motion.div 
          className="el-v2-rec-row"
          variants={staggerContainer}
          initial="hidden"
          animate="show"
        >
          {recommendedList.slice(0, 5).map((ex, idx) => {
            const completionPct = (ex.name.length * 9) % 31 + 60
            const isFav = isFavourite(ex.id)
            const themeColor = ex.category.theme_color ?? '#C8F135'
            return (
              <motion.div 
                key={ex.id} 
                variants={staggerItem}
                className="el-v2-ex-card"
                whileHover={{
                  y: -8,
                  scale: 1.02,
                  borderColor: themeColor,
                  boxShadow: `0 12px 30px ${themeColor}1a, 0 4px 10px ${themeColor}08`
                }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 350, damping: 22 }}
              >
                <div className="el-v2-ex-card-top">
                  {idx === 0 ? <span className="el-v2-now-tag">NOW PLAYING</span> : <span></span>}
                  <span
                    className={`el-v2-fav-ic${isFav ? ' active' : ''}`}
                    onClick={() => toggleFavourite(ex.id)}
                  >
                    {isFav ? '★' : '☆'}
                  </span>
                </div>

                {/* Exercise Cover Image with Category Fallback */}
                <div 
                  className="el-v2-ex-image"
                  style={{
                    width: '100%',
                    height: '110px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    background: `linear-gradient(135deg, ${themeColor}15, ${themeColor}05)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative'
                  }}
                >
                  <span style={{ fontSize: '2.5rem', opacity: 0.6, position: 'absolute' }}>{ex.category.icon}</span>
                  <img
                    src={new URL(`../../../../assets/exercise-${ex.slug}.png`, import.meta.url).href}
                    alt={ex.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', zIndex: 1, position: 'relative' }}
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>

                <div>
                  <h4>{ex.name}</h4>
                  <p
                    style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      minHeight: '33.6px',
                      maxHeight: '33.6px',
                      lineHeight: '1.4'
                    }}
                  >
                    {ex.description}
                  </p>
                </div>
                <div className="el-v2-ex-ring">
                  <div className="ex-ring-wrap">
                    <ProgressRing pct={completionPct} radius={26} strokeWidth={6} color="#C8F135" />
                    <b style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px' }}>
                      {completionPct}%
                    </b>
                  </div>
                </div>
                <div className="el-v2-ex-meta">
                  <span className="dot">⏱ {fmt(ex.duration_sec)}</span>
                  <span className="dot">📶 {ex.difficulty}</span>
                </div>
                <button className="el-v2-ex-btn" onClick={() => openExercise(ex.id)}>
                  ▶ Start
                </button>
              </motion.div>
            )
          })}
        </motion.div>
      </div>

      {/* Completed Recently Section */}
      <div style={{ marginBottom: '32px' }}>
        <div className="el-v2-section-head">
          <h3>Completed Recently</h3>
          <span 
            onClick={() => navigate('/progress')} 
            className="view-all" 
            style={{ cursor: 'pointer' }}
          >
            View all
          </span>
        </div>
        <motion.div 
          className="el-v2-done-row"
          variants={staggerContainer}
          initial="hidden"
          animate="show"
        >
          {completedRecently.map((c, idx) => (
            <motion.div 
              key={`${c.id}-${idx}`} 
              variants={staggerItem}
              className="el-v2-done-card"
              whileHover={{
                y: -6,
                scale: 1.03,
                borderColor: 'var(--lime)',
                boxShadow: '0 8px 24px rgba(200, 241, 53, 0.12)'
              }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 350, damping: 22 }}
              style={{ position: 'relative', overflow: 'hidden' }}
            >
              {/* Background Image Overlay */}
              <img
                src={new URL(`../../../../assets/exercise-${c.slug}.png`, import.meta.url).href}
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
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              
              {/* Fallback Icon behind text */}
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
                {c.category?.icon || '💪'}
              </span>

              <div className="el-v2-done-check" style={{ zIndex: 1 }}>✓</div>
              <div style={{ zIndex: 1, position: 'relative' }}>
                <div className="name">{c.name}</div>
                <div className="meta">{fmt(c.duration_sec)} · Easy</div>
                <div className="xp">{c.slug.includes('sigh') || c.slug.includes('breath') ? '+40 XP' : '+60 XP'}</div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* All Exercises Section */}
      <div id="all-exercises" style={{ marginBottom: '32px' }}>
        <div className="el-v2-section-head">
          <h3>All Exercises</h3>
        </div>
        <div className="el-v2-filter-row">
          <button
            className={`el-v2-chip${category === 'all' ? ' active' : ''}`}
            onClick={() => setCategory('all')}
          >
            All
          </button>
          {(categories.data ?? []).map((cat) => (
            <button
              key={cat.id}
              className={`el-v2-chip${category === cat.slug ? ' active' : ''}`}
              onClick={() => setCategory(cat.slug)}
            >
              {cat.name}
            </button>
          ))}
          <select 
            className="el-v2-sort-select"
            value={sortBy === 'display_order' ? 'default-asc' : `${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const value = e.target.value
              if (value === 'default-asc') {
                setSortBy('display_order')
                setSortOrder('asc')
              } else {
                const [field, order] = value.split('-')
                setSortBy(field)
                setSortOrder(order as 'asc' | 'desc')
              }
            }}
            aria-label="Sort exercises"
          >
            <option value="default-asc" style={{ background: 'var(--panel)', color: 'var(--text)' }}>Sort: Recommended</option>
            <option value="name-asc" style={{ background: 'var(--panel)', color: 'var(--text)' }}>Sort: Name (A-Z)</option>
            <option value="name-desc" style={{ background: 'var(--panel)', color: 'var(--text)' }}>Sort: Name (Z-A)</option>
            <option value="duration_sec-asc" style={{ background: 'var(--panel)', color: 'var(--text)' }}>Sort: Duration (Shortest)</option>
            <option value="duration_sec-desc" style={{ background: 'var(--panel)', color: 'var(--text)' }}>Sort: Duration (Longest)</option>
            <option value="difficulty-asc" style={{ background: 'var(--panel)', color: 'var(--text)' }}>Sort: Difficulty (Beginner First)</option>
            <option value="difficulty-desc" style={{ background: 'var(--panel)', color: 'var(--text)' }}>Sort: Difficulty (Advanced First)</option>
          </select>
        </div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          id="exerciseListRows"
        >
          {allExercises.map((ex, idx) => {
            const globalIdx = (page - 1) * 50 + idx
            return (
              <motion.div key={ex.id} variants={staggerItem}>
                <ExerciseListRow
                  exercise={ex}
                  index={globalIdx}
                  isFav={isFavourite(ex.id)}
                  isPremiumLocked={globalIdx >= 15 && !isPremium}
                  onFav={toggleFavourite}
                  onStart={() => openExercise(ex.id)}
                  onLocked={() => navigate('/settings?tab=billing')}
                />
              </motion.div>
            )
          })}
        </motion.div>

        {/* Dynamic Pagination Controls */}
        {(() => {
          const totalExercises = exercises.data?.total ?? 0
          const totalPages = Math.ceil(totalExercises / 50)
          if (totalPages <= 1) return null
          return (
            <div className="el-v2-pagination">
              <button 
                className="btn btn-ghost" 
                onClick={() => setPage((p: number) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                ← Previous
              </button>
              <span className="el-v2-page-info">Page {page} of {totalPages}</span>
              <button 
                className="btn btn-ghost" 
                onClick={() => setPage((p: number) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next →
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
