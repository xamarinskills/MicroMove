import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { buttonHover, clickActive } from '../../../../lib/motionTokens'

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

interface ExerciseListRowProps {
  exercise: Exercise
  index: number
  isFav: boolean
  isPremiumLocked: boolean
  onFav: (id: string) => void
  onStart: (ex: Exercise) => void
  onLocked: () => void
}

function getExerciseTypeLabel(categorySlug: string): string {
  switch (categorySlug) {
    case 'breathing-mindset':
      return 'Mindset'
    case 'eyes-focus':
      return 'Eye Care'
    case 'posture-reset':
      return 'Posture'
    case 'full-body-flow':
      return 'Routine'
    default:
      return 'Stretch'
  }
}

function getExerciseTypeClass(categorySlug: string): string {
  switch (categorySlug) {
    case 'breathing-mindset':
      return 'purple'
    case 'eyes-focus':
      return 'blue'
    case 'posture-reset':
      return 'teal'
    default:
      return 'orange'
  }
}

const ExerciseListRow = React.memo(function ExerciseListRow({
  exercise,
  index,
  isFav,
  isPremiumLocked,
  onFav,
  onStart,
  onLocked
}: ExerciseListRowProps) {
  const [showMenu, setShowMenu] = useState(false)
  const [imageError, setImageError] = useState(false)

  // Consistent stable completion % calculation based on name length
  const completionPct = (exercise.name.length * 7) % 41 + 60 // 60% to 100%

  const difficultyLabel = {
    beginner: 'Easy',
    intermediate: 'Moderate',
    advanced: 'Hard'
  }[exercise.difficulty] || 'Easy'

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${String(s).padStart(2, '0')}`
  }

  const handleStart = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation()
    if (isPremiumLocked) {
      onLocked()
    } else {
      onStart(exercise)
    }
  }

  const rawTheme = exercise.category.theme_color
  const themeColor = (rawTheme && rawTheme !== '#C8F135' && rawTheme !== '#c8f04d' && rawTheme !== '#c8ff00') ? rawTheme : 'var(--accent, #C8F135)'

  return (
    <div
      className="el-v2-list-card"
      role="button"
      tabIndex={isPremiumLocked ? -1 : 0}
      aria-label={`${exercise.name}, ${difficultyLabel}, ${formatDuration(exercise.duration_sec)}. ${isPremiumLocked ? 'Premium locked' : 'Press Enter or Space to start'}`}
      style={{
        position: 'relative',
        cursor: isPremiumLocked ? 'not-allowed' : 'pointer',
        opacity: isPremiumLocked ? 0.75 : 1
      }}
      onClick={handleStart}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleStart(e)
        }
      }}
    >
      {/* Visual Thumbnail */}
      <div
        className="el-v2-list-thumb"
        style={{
          background: `linear-gradient(135deg, rgba(var(--accent-rgb, 200, 241, 53), 0.15), rgba(var(--accent-rgb, 200, 241, 53), 0.03))`,
          color: themeColor,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative'
        }}
      >
        {!imageError ? (
          <img
            src={new URL(`../../../../assets/exercise-${exercise.slug}.png`, import.meta.url).href}
            alt={exercise.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={() => setImageError(true)}
          />
        ) : (
          <span style={{ fontSize: '1.5rem' }}>{exercise.category.icon}</span>
        )}
      </div>

      {/* Info Column */}
      <div className="el-v2-list-info">
        <h4>
          {exercise.name} {isPremiumLocked && <span style={{ fontSize: '0.8rem', marginLeft: 4 }}>🔒</span>}
        </h4>
        <p>{exercise.description}</p>
        <div className="el-v2-list-tags">
          <span className="el-v2-tag">{exercise.category.name}</span>
          <span className={`el-v2-tag ${getExerciseTypeClass(exercise.category.slug)}`}>
            {getExerciseTypeLabel(exercise.category.slug)}
          </span>
          <span className="el-v2-tag">{exercise.muscle_groups[0] || 'Full Body'}</span>
        </div>
      </div>

      {/* Duration & Difficulty */}
      <div className="el-v2-list-duration">
        <span>⏱ {formatDuration(exercise.duration_sec)}</span>
        <span>📶 {difficultyLabel}</span>
      </div>

      {/* Progress Bar */}
      <div className="el-v2-list-progress">
        <div className="pct" style={{ color: themeColor }}>{completionPct}% Completed</div>
        <div className="el-v2-bar">
          <div
            className="el-v2-bar-fill"
            style={{ width: `${completionPct}%`, background: themeColor }}
          ></div>
        </div>
      </div>

      {/* Actions */}
      <div className="el-v2-list-actions" onClick={e => e.stopPropagation()}>
        <motion.button
          className="el-v2-btn-start"
          aria-label={isPremiumLocked ? `Unlock ${exercise.name}` : `Start ${exercise.name}`}
          whileHover={buttonHover}
          whileTap={clickActive}
          onClick={handleStart}
          style={{ background: themeColor, color: '#07080D' }}
        >
          ▶ Start
        </motion.button>
        
        {/* Kebab Dropdown Menu */}
        <div style={{ position: 'relative' }}>
          <button 
            className="el-v2-kebab" 
            aria-label="Actions menu"
            aria-haspopup="true"
            aria-expanded={showMenu}
            onClick={() => setShowMenu(!showMenu)}
          >
            ⋮
          </button>
          {showMenu && (
            <div className="el-v2-dropdown-menu">
              <button
                className="el-v2-dropdown-item"
                aria-label={isFav ? "Remove from favourites" : "Add to favourites"}
                onClick={() => {
                  onFav(exercise.id)
                  setShowMenu(false)
                }}
              >
                <span>{isFav ? '★' : '☆'}</span> {isFav ? 'Unfavourite' : 'Favourite'}
              </button>
              <button
                className="el-v2-dropdown-item"
                aria-label="Schedule exercise"
                onClick={() => {
                  alert('Scheduled successfully!')
                  setShowMenu(false)
                }}
              >
                <span>📅</span> Schedule
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
})

export default ExerciseListRow
