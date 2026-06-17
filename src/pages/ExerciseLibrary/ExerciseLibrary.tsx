// src/pages/ExerciseLibrary/ExerciseLibrary.tsx
// Live-data replacement for ExerciseLibrary.jsx
// Replaces hardcoded EX[] array + localStorage favs with API-driven data.
// Every CSS class name from page3_exercise_library.html is preserved exactly.

import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useExercises, type Exercise, type DifficultyFilter } from '../../hooks/useExercises'
import { api, ROUTES } from '../../lib/api'
import { inv }          from '../../lib/queryClient'
import { useDashboard } from '../../hooks/useDashboard'
import './ExerciseLibrary.css'

// ── Category → CSS badge class mapping (from exerciseData.js) ─────────────────
const CAT_BADGE_CLASS: Record<string, string> = {
  neck:  'bn',
  back:  'bb',
  wrist: 'bw',
  hip:   'bh',
  legs:  'bl',
  full:  'bf',
}

// ── Category → card background colour ────────────────────────────────────────
const CAT_BG_MAP: Record<string, string> = {
  neck:  'rgba(200,241,53,.07)',
  back:  'rgba(53,241,200,.07)',
  wrist: 'rgba(241,53,140,.07)',
  hip:   'rgba(241,169,53,.07)',
  legs:  'rgba(140,53,241,.07)',
  full:  'rgba(53,140,241,.07)',
}

// ── Difficulty → pip count ────────────────────────────────────────────────────
const DIFF_PIPS: Record<string, number> = {
  beginner: 1, intermediate: 2, advanced: 3,
}

// ── Difficulty filter labels ──────────────────────────────────────────────────
const DIFF_OPTIONS: { key: DifficultyFilter; label: string }[] = [
  { key: 'all',          label: 'All'      },
  { key: 'beginner',     label: 'Gentle'   },
  { key: 'intermediate', label: 'Moderate' },
  { key: 'advanced',     label: 'Active'   },
]

// ── SVG Ring constants (re-used from BreakModal) ──────────────────────────────
const RADIUS = 54
const CIRC   = 2 * Math.PI * RADIUS

// ── Reps display helper ───────────────────────────────────────────────────────
function repsLabel(ex: Exercise): string {
  if (ex.reps_default) return `${ex.reps_default} reps`
  if (ex.sets_default) return `${ex.sets_default} sets`
  return `${ex.duration_sec}s`
}

// ── Format mm:ss ──────────────────────────────────────────────────────────────
function fmt(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60
  return `${m}:${s.toString().padStart(2,'0')}`
}

// ── Ring stroke colour ────────────────────────────────────────────────────────
function ringColor(pct: number) {
  if (pct > 0.5)  return 'var(--accent,#00d4aa)'
  if (pct > 0.25) return '#F1A935'
  return '#ef4444'
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

// ── Quick Stats strip ─────────────────────────────────────────────────────────
function QuickStats({ total, categories, favCount, stats }: {
  total: number; categories: number; favCount: number
  stats?: { breaks_today: number; streak_days: number; time_moved_minutes: number }
}) {
  return (
    <div className="quick-stats">
      <div className="qs-item">
        <div className="qs-icon">🏋️</div>
        <div className="qs-val">{total}</div>
        <div className="qs-label">Total Exercises</div>
      </div>
      <div className="qs-divider" />
      <div className="qs-item">
        <div className="qs-icon">📂</div>
        <div className="qs-val">{categories}</div>
        <div className="qs-label">Categories</div>
      </div>
      <div className="qs-divider" />
      <div className="qs-item">
        <div className="qs-icon">⭐</div>
        <div className="qs-val">{favCount}</div>
        <div className="qs-label">Favourites</div>
      </div>
      <div className="qs-divider" />
      <div className="qs-item">
        <div className="qs-icon">🔥</div>
        <div className="qs-val">{stats?.streak_days ?? '—'}</div>
        <div className="qs-label">Day Streak</div>
      </div>
      <div className="qs-divider" />
      <div className="qs-item">
        <div className="qs-icon">⏱</div>
        <div className="qs-val">{stats?.time_moved_minutes ?? '—'}m</div>
        <div className="qs-label">Today Moved</div>
      </div>
    </div>
  )
}

// ── Difficulty pips ───────────────────────────────────────────────────────────
function DiffPips({ difficulty }: { difficulty: Exercise['difficulty'] }) {
  const count = DIFF_PIPS[difficulty] ?? 1
  return (
    <div className="diff-pips">
      {[0,1,2].map(i => (
        <div key={i} className={`diff-pip${i < count ? ' on' : ''}`} />
      ))}
    </div>
  )
}

// ── Exercise Card ─────────────────────────────────────────────────────────────
function ExerciseCard({
  exercise, index, isFav, onFav, onStart, isPremiumLocked, onLocked,
}: {
  exercise:        Exercise
  index:           number
  isFav:           boolean
  onFav:           (id: string) => void
  onStart:         (ex: Exercise) => void
  isPremiumLocked: boolean
  onLocked:        () => void
}) {
  const slug       = exercise.category.slug
  const bgColor    = CAT_BG_MAP[slug]  ?? 'rgba(255,255,255,.04)'
  const badgeClass = CAT_BADGE_CLASS[slug] ?? 'bn'

  return (
    <div
      className={`ex-card${exercise.is_featured ? ' featured' : ''}`}
      style={{ cursor: isPremiumLocked ? 'not-allowed' : 'pointer' }}
      onClick={() => isPremiumLocked ? onLocked() : onStart(exercise)}
    >
      {/* Lock overlay for free plan users beyond index 14 */}
      {isPremiumLocked && (
        <div className="ec-lock" onClick={e => { e.stopPropagation(); onLocked() }}>
          <div style={{ fontSize: '1.8rem' }}>🔒</div>
          <div style={{ fontWeight: 700, fontSize: '.85rem', marginTop: 6 }}>Premium Exercise</div>
          <div style={{ fontSize: '.75rem', color: 'var(--muted)', marginTop: 4 }}>Upgrade to unlock</div>
        </div>
      )}

      <div className="ex-card-visual" style={{ background: bgColor }}>
        <div className="ex-card-visual-bg" />
        <div className="ex-card-emoji">{exercise.category.icon}</div>
      </div>

      <div className="ex-card-body">
        <div className="ex-card-row">
          <span className={`ex-badge ${badgeClass}`}>{exercise.category.name}</span>
          <DiffPips difficulty={exercise.difficulty} />
        </div>

        <div className="ex-card-name">{exercise.name}</div>
        <div className="ex-card-desc">{exercise.description}</div>

        <div className="ex-card-meta">
          <div className="ex-meta-item">⏱ {exercise.duration_sec}s</div>
          <div className="ex-meta-item">🔄 {repsLabel(exercise)}</div>
          <div className="ex-meta-item">💊 {exercise.muscle_groups[0]}</div>
        </div>

        <div className="ex-card-actions">
          <button
            className="ex-start-btn"
            onClick={e => { e.stopPropagation(); onStart(exercise) }}
          >
            ▶ Start
          </button>
          <button
            className={`ex-fav-btn${isFav ? ' fav' : ''}`}
            onClick={e => { e.stopPropagation(); onFav(exercise.id) }}
            aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
            title={isFav ? 'Remove favourite' : 'Add favourite'}
          >
            {isFav ? '★' : '☆'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Exercise Modal (with break timer) ─────────────────────────────────────────
function ExerciseModal({
  exerciseId, isOpen, onClose, onNext,
}: {
  exerciseId: string | null
  isOpen:     boolean
  onClose:    () => void
  onNext:     () => void
}) {
  // Fetch full detail (steps etc.) on open
  const detailQuery = useQuery<Exercise>({
    queryKey:  ['exercise', exerciseId],
    queryFn:   () => api.get<Exercise>(ROUTES.EX.detail(exerciseId!)),
    enabled:   !!exerciseId && isOpen,
    staleTime: 5 * 60_000,
  })

  const ex = detailQuery.data

  // ── Timer state ─────────────────────────────────────────────────────────────
  const totalSecs  = ex?.duration_sec ?? 90
  const steps      = ex?.instructions?.split('\n').filter(Boolean) ?? []
  const secsPerStep = steps.length > 0 ? Math.floor(totalSecs / steps.length) : totalSecs

  const [timeLeft,    setTimeLeft]    = useState(totalSecs)
  const [isRunning,   setIsRunning]   = useState(false)
  const [isDone,      setIsDone]      = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const clearTimer = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
  }, [])

  // Reset when exercise changes or modal opens
  useEffect(() => {
    setTimeLeft(totalSecs); setIsRunning(false); setIsDone(false); setCurrentStep(0)
  }, [exerciseId, isOpen, totalSecs])

  // Timer tick
  useEffect(() => {
    if (!isRunning) { clearTimer(); return }
    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearTimer(); setIsRunning(false); setIsDone(true); return 0 }
        const elapsed = totalSecs - (prev - 1)
        setCurrentStep(Math.min(Math.floor(elapsed / secsPerStep), steps.length - 1))
        return prev - 1
      })
    }, 1000)
    return clearTimer
  }, [isRunning, clearTimer, totalSecs, secsPerStep, steps.length])

  // Escape key
  useEffect(() => {
    if (!isOpen) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [isOpen, onClose])

  // Complete mutation (no mood — exercise modal is simpler than break modal)
  const { mutate: complete } = useMutation({
    mutationFn: () => ex
      ? api.patch(ROUTES.DASH.completeSession(ex.id), { completed_at: new Date().toISOString() })
      : Promise.resolve(),
    onSuccess: () => { inv.dashboard(); onClose() },
  })

  const pct       = timeLeft / totalSecs
  const svgOffset = CIRC * (1 - pct)
  const stroke    = ringColor(pct)

  return (
    <div className={`ex-modal-overlay${isOpen ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label="Exercise modal">
      <div className="ex-modal">
        {/* Header */}
        <div className="modal-badge-row">
          <div className="modal-live-dot" />
          <span className="modal-badge">{ex?.category.name ?? '…'}</span>
        </div>
        <button className="modal-close" onClick={onClose}>✕</button>

        <span className="modal-emoji">{ex?.category.icon}</span>
        <h2 className="modal-name">{ex?.name ?? (detailQuery.isLoading ? 'Loading…' : '—')}</h2>
        <p className="modal-cat">{ex?.description}</p>

        {/* SVG ring */}
        <div className="ring-wrap">
          <svg className="ring-svg" viewBox="0 0 120 120">
            <circle className="ring-track" cx="60" cy="60" r={RADIUS} />
            <circle className="ring-fill" cx="60" cy="60" r={RADIUS}
              stroke={stroke}
              strokeDasharray={CIRC}
              strokeDashoffset={svgOffset}
            />
          </svg>
          <div className="ring-center">
            <div className="ring-time">{fmt(timeLeft)}</div>
            <div className="ring-label">{isRunning ? 'Active' : timeLeft === totalSecs ? 'Ready' : 'Paused'}</div>
          </div>
        </div>

        {/* Steps */}
        <div className="modal-steps">
          {steps.map((step, i) => (
            <div key={i} className={`modal-step${i === currentStep ? ' current' : ''}${i < currentStep ? ' done' : ''}`}>
              <span className="step-num">{i + 1}</span>
              <span className="step-name">{step}</span>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div className="modal-controls">
          {!isDone && (
            <>
              <button
                className={`ctrl-btn ${isRunning ? 'ctrl-pause' : 'ctrl-start'}`}
                onClick={() => setIsRunning(r => !r)}
              >
                {isRunning ? '⏸ Pause' : timeLeft === totalSecs ? '▶ Start' : '▶ Resume'}
              </button>
              <button className="ctrl-btn ctrl-skip" onClick={onNext} aria-label="Skip exercise">›</button>
            </>
          )}
          {isDone && (
            <div className="done-view">
              <div className="done-confetti">🎉</div>
              <div className="done-title">Great work!</div>
              <div className="done-msg">You've completed this exercise successfully.</div>
              <div className="done-actions">
                <button className="done-btn done-btn-primary" onClick={() => complete()}>Complete ✓</button>
                <button className="done-btn done-btn-secondary" onClick={onNext}>Next Exercise ›</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

import { useAuth } from '../../hooks/useAuth'

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export default function ExerciseLibrary() {
  const navigate = useNavigate()
  const { meetsplan } = useAuth()
  const isPremium = meetsplan('basic')

  const {
    search, setSearch,
    category, setCategory,
    difficulty, setDifficulty,
    page, setPage,
    categories, exercises, favourites,
    isFavourite, toggleFavourite,
    favouriteCount,
  } = useExercises()

  // Dashboard stats for quick-stats strip
  const { data: dashData } = useDashboard()

  // Modal state
  const [openExId,   setOpenExId]   = useState<string | null>(null)
  const [modalOpen,  setModalOpen]  = useState(false)

  const openExercise = useCallback((id: string) => {
    setOpenExId(id); setModalOpen(true)
  }, [])

  const closeModal = useCallback(() => {
    setModalOpen(false); setTimeout(() => setOpenExId(null), 320)
  }, [])

  // Random break from current filtered set (or all)
  const handleRandomBreak = () => {
    const pool = exercises.data?.exercises ?? []
    if (!pool.length) return
    const random = pool[Math.floor(Math.random() * pool.length)]
    openExercise(random.id)
  }

  // Next exercise (skip current)
  const handleNext = () => {
    const pool = exercises.data?.exercises ?? []
    const others = pool.filter(e => e.id !== openExId)
    if (!others.length) return
    setOpenExId(others[Math.floor(Math.random() * others.length)].id)
  }

  const exList     = exercises.data?.exercises ?? []
  const totalCount = exercises.data?.total      ?? 0
  const catList    = categories.data            ?? []

  return (
    <div className="ex-main-content">
      {/* ── Topbar ──────────────────────────────────────────────────────── */}
      <header className="ex-topbar">
          <div>
            <h1>Exercise Library</h1>
            <p>
              {exercises.isLoading
                ? 'Loading…'
                : `${totalCount} exercises · ${catList.length} categories · No equipment needed`
              }
            </p>
          </div>
          <div className="ex-topbar-right">
            <div className="ex-search">
              <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>🔍</span>
              <input
                type="text"
                placeholder="Search exercises…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Search exercises"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', fontSize: '.85rem' }}
                  aria-label="Clear search"
                >✕</button>
              )}
            </div>
            <button className="ex-rand-btn" onClick={handleRandomBreak}>
              🎲 Random Break
            </button>
          </div>
        </header>

        <section className="ex-content">
          {/* ── Quick Stats ─────────────────────────────────────────────── */}
          <QuickStats
            total={totalCount}
            categories={catList.length}
            favCount={favouriteCount}
            stats={dashData?.stats}
          />

          {/* ── Category filter tabs ─────────────────────────────────────── */}
          <div className="filter-bar">
            {/* "All" tab always first */}
            <button
              className={`filter-chip${category === 'all' ? ' on' : ''} a-all`}
              onClick={() => setCategory('all')}
            >
              All
            </button>
            {catList.map(cat => (
              <button
                key={cat.slug}
                className={`filter-chip${category === cat.slug ? ' on' : ''} a-${cat.slug}`}
                onClick={() => setCategory(cat.slug)}
              >
                {cat.icon} {cat.name}
              </button>
            ))}
          </div>

          {/* ── Difficulty + result count row ─────────────────────────────── */}
          <div className="filter-bar">
            <div className="diff-group">
              {DIFF_OPTIONS.map(d => (
                <button
                  key={d.key}
                  className={`diff-btn${difficulty === d.key ? ' on' : ''}`}
                  onClick={() => setDifficulty(d.key)}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <div className="result-count" id="rn">
              {exercises.isLoading
                ? 'Loading…'
                : `${totalCount} result${totalCount !== 1 ? 's' : ''}`
              }
            </div>
          </div>

          {/* ── Exercise Grid ────────────────────────────────────────────── */}
          <div className="ex-grid grid">
            {exercises.isLoading && (
              // Skeleton cards
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="ex-card" style={{ opacity: .35, minHeight: 200, background: 'var(--card)' }} />
              ))
            )}

            {!exercises.isLoading && exList.length === 0 && (
              <div className="ex-empty" style={{ gridColumn: '1/-1' }}>
                <div className="ex-empty-icon">🔍</div>
                <div className="ex-empty-title">No exercises found</div>
                <div className="ex-empty-sub">Try a different category or search term</div>
              </div>
            )}

            {!exercises.isLoading && exList.map((ex, idx) => {
              // Calculate global index across pages
              const globalIdx = ((page - 1) * 20) + idx;
              return (
                <ExerciseCard
                  key={ex.id}
                  exercise={ex}
                  index={globalIdx}
                  isFav={isFavourite(ex.id)}
                  onFav={toggleFavourite}
                  onStart={e => openExercise(e.id)}
                  isPremiumLocked={globalIdx >= 15 && !isPremium}
                  onLocked={() => navigate('/settings?tab=billing')}
                />
              )
            })}
          </div>

          {/* ── Pagination ───────────────────────────────────────────────── */}
          {(exercises.data?.pages ?? 1) > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 32 }}>
              <button
                className="diff-btn"
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                ← Prev
              </button>
              <span style={{ color: 'var(--muted)', fontSize: '.85rem', alignSelf: 'center' }}>
                Page {page} of {exercises.data?.pages}
              </span>
              <button
                className="diff-btn"
                disabled={page === (exercises.data?.pages ?? 1)}
                onClick={() => setPage(p => p + 1)}
              >
                Next →
              </button>
            </div>
          )}
        </section>

      {/* ── Exercise Modal ─────────────────────────────────────────────────── */}
      <ExerciseModal
        exerciseId={openExId}
        isOpen={modalOpen}
        onClose={closeModal}
        onNext={handleNext}
      />
    </div>
  )
}
