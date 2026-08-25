import React from 'react'
import { motion } from 'framer-motion'
import { type Exercise } from '../../../../hooks/useExercises'

// ── Difficulty → pip count ────────────────────────────────────────────────────
const DIFF_PIPS: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
}

// ── Theme color → card background (low alpha) ─────────────────────────────────
function themeColorToBg(hex?: string): string {
  if (!hex || !hex.startsWith('#') || hex.length < 7) return 'rgba(255,255,255,0.04)'
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},0.08)`
}

// ── Theme color → badge bg (semi-transparent) ─────────────────────────────────
function themeColorToBadgeBg(hex?: string): string {
  if (!hex || !hex.startsWith('#') || hex.length < 7) return 'rgba(200,241,53,0.12)'
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},0.15)`
}

// ── Short badge name for exercise card (UPPERCASE) ────────────────────────────
const CAT_BADGE_NAME: Record<string, string> = {
  'neck-upper-back': 'NECK',
  'lower-back-core': 'BACK',
  'shoulders-chest': 'SHOULDERS',
  'wrists-forearms': 'WRIST',
  'hips-hip-flexors': 'HIPS',
  'legs-ankles': 'LEGS',
  'eyes-focus': 'EYES & FOCUS',
  'breathing-mindset': 'BREATHING',
  'full-body-flow': 'FULL BODY FLOW',
  'posture-reset': 'POSTURE',
}

function repsLabel(ex: Exercise): string {
  if (ex.reps_default) return `${ex.reps_default} reps`
  if (ex.sets_default) return `${ex.sets_default} sets`
  return `${ex.duration_sec}s`
}

// ── Difficulty pips ───────────────────────────────────────────────────────────
function DiffPips({ difficulty }: { difficulty: Exercise['difficulty'] }) {
  const count = DIFF_PIPS[difficulty] ?? 1
  return (
    <div className="diff-pips">
      {[0, 1, 2].map((i) => (
        <div key={i} className={`diff-pip${i < count ? ' on' : ''}`} />
      ))}
    </div>
  )
}

interface ExerciseCardProps {
  exercise: Exercise
  isFav: boolean
  onFavToggle: (id: string) => void
  onStart: (idOrSlug: string) => void
  isPremiumLocked?: boolean
  onLocked?: () => void
  index?: number
}

export default function ExerciseCard({
  exercise,
  isFav,
  onFavToggle,
  onStart,
  isPremiumLocked = false,
  onLocked,
}: ExerciseCardProps) {
  const themeColor = exercise.category?.theme_color || '#C8F135'
  const bgColor = themeColorToBg(themeColor)
  const badgeBg = themeColorToBadgeBg(themeColor)
  const badgeColor = themeColor || 'var(--accent, #C8F135)'

  const isFeatured = exercise.is_featured && (exercise.slug === 'seated-cat-cow' || exercise.slug === 'five-minute-desk-flow')

  const handleCardClick = () => {
    if (isPremiumLocked && onLocked) {
      onLocked()
    } else {
      onStart(exercise.slug || exercise.id)
    }
  }

  return (
    <motion.div
      className={`ex-card${isFeatured ? ' featured' : ''}`}
      style={{ cursor: isPremiumLocked ? 'not-allowed' : 'pointer' }}
      onClick={handleCardClick}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.98 }}
    >
      {/* Lock overlay for free plan users */}
      {isPremiumLocked && (
        <div
          className="ec-lock"
          onClick={(e) => {
            e.stopPropagation()
            if (onLocked) onLocked()
          }}
        >
          <div style={{ fontSize: '1.8rem' }}>🔒</div>
          <div style={{ fontWeight: 700, fontSize: '.85rem', marginTop: 6, color: '#fff' }}>
            Premium Exercise
          </div>
          <div style={{ fontSize: '.75rem', color: 'var(--muted, #9AA0AE)', marginTop: 4 }}>
            Upgrade to unlock
          </div>
        </div>
      )}

      <div className="ex-card-visual" style={{ background: bgColor }}>
        <div className="ex-card-visual-bg" style={{ background: themeColor }} />
        <div className="ex-card-emoji">{exercise.category?.icon || '🧘'}</div>
      </div>

      <div className="ex-card-body">
        <div className="ex-card-row">
          <span
            className="ex-badge"
            style={{ background: badgeBg, color: badgeColor }}
          >
            {CAT_BADGE_NAME[exercise.category?.slug] ?? exercise.category?.name?.toUpperCase() ?? 'EXERCISE'}
          </span>
          <DiffPips difficulty={exercise.difficulty} />
        </div>

        <div className="ex-card-name">{exercise.name}</div>
        <div className="ex-card-desc">{exercise.description}</div>

        <div className="ex-card-meta">
          <div className="ex-meta-item">⏱ {exercise.duration_sec}s</div>
          <div className="ex-meta-item">🔄 {repsLabel(exercise)}</div>
          {exercise.muscle_groups?.[0] && (
            <div className="ex-meta-item">💊 {exercise.muscle_groups[0]}</div>
          )}
        </div>

        <div className="ex-card-actions">
          <button
            type="button"
            className="ex-start-btn"
            onClick={(e) => {
              e.stopPropagation()
              onStart(exercise.slug || exercise.id)
            }}
          >
            ▶ Start
          </button>
          <button
            type="button"
            className={`ex-fav-btn${isFav ? ' fav' : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              onFavToggle(exercise.id)
            }}
            aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
            title={isFav ? 'Remove favourite' : 'Add favourite'}
          >
            {isFav ? '★' : '☆'}
          </button>
        </div>
      </div>
    </motion.div>
  )
}
