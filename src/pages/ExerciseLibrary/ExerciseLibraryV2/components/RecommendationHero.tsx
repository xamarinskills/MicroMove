import React from 'react'
import { motion } from 'framer-motion'
import { buttonHover, clickActive } from '../../../../lib/motionTokens'
import heroCharacter from '../../../../assets/hero-character.png'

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

interface RecommendationHeroProps {
  exercise: Exercise | null
  hydrationText?: string
  onStart: (id: string) => void
  onShuffle: () => void
  completedCount?: number
  totalCount?: number
  dailyList?: Exercise[]
}

export default function RecommendationHero({
  exercise,
  hydrationText = '2.1L / 3L',
  onStart,
  onShuffle,
  completedCount = 0,
  totalCount = 0,
  dailyList = []
}: RecommendationHeroProps) {
  if (!exercise) return null

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const difficultyLabel = {
    beginner: 'Easy',
    intermediate: 'Moderate',
    advanced: 'Hard'
  }[exercise.difficulty] || 'Easy'

  return (
    <div className="el-v2-hero">
      {/* Ambient Particle Background */}
      <div className="el-v2-ambient-particles">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="el-v2-particle" />
        ))}
      </div>

      <div className="el-v2-hero-content">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px', flexWrap: 'wrap' }}>
          <div className="el-v2-eyebrow" style={{ marginBottom: 0 }}>TODAY'S RECOMMENDATION</div>
          {totalCount > 0 && (
            <div className="el-v2-hero-progress" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              {Array.from({ length: totalCount }).map((_, i) => {
                const isCompleted = i < completedCount
                const isCurrent = i === completedCount
                const item = dailyList[i]
                return (
                  <div
                    key={i}
                    style={{
                      width: '24px',
                      height: '4px',
                      borderRadius: '2px',
                      background: isCompleted 
                        ? 'var(--accent, #C8F135)' 
                        : isCurrent 
                          ? 'rgba(255,255,255,0.7)' 
                          : 'rgba(255,255,255,0.15)',
                      transition: 'background 0.3s ease'
                    }}
                    title={item ? `${item.name} (${isCompleted ? 'Completed' : 'Pending'})` : undefined}
                  />
                )
              })}
              <span style={{ fontSize: '11px', color: 'var(--muted)', marginLeft: '4px', fontWeight: 600, fontFamily: 'monospace' }}>
                {completedCount}/{totalCount}
              </span>
            </div>
          )}
        </div>
        <h2>{exercise.name}</h2>
        <p>{exercise.description}</p>

        <div className="el-v2-hero-meta">
          <div className="el-v2-hero-meta-item">
            <span className="lbl">⏱ Duration</span>
            <span className="val">{formatDuration(exercise.duration_sec)}</span>
          </div>
          <div className="el-v2-hero-meta-item">
            <span className="lbl">📶 Difficulty</span>
            <span className="val">{difficultyLabel}</span>
          </div>
          <div className="el-v2-hero-meta-item">
            <span className="lbl">⚡ Reward</span>
            <span className="val">+80 XP</span>
          </div>
        </div>

        <div className="el-v2-hero-cta">
          <motion.button
            className="btn btn-primary"
            whileHover={buttonHover}
            whileTap={clickActive}
            onClick={() => onStart(exercise.id)}
          >
            ▶ Start Exercise
          </motion.button>
          <motion.button
            className="btn btn-ghost"
            whileHover={buttonHover}
            whileTap={clickActive}
            onClick={onShuffle}
          >
            ⇄ Shuffle
          </motion.button>
        </div>
      </div>

      <div className="el-v2-hero-visual">
        <motion.div
          className="ring"
          animate={{ rotate: 360, scale: [1, 1.05, 1] }}
          transition={{
            rotate: { duration: 25, repeat: Infinity, ease: "linear" },
            scale: { duration: 5, repeat: Infinity, ease: "easeInOut" }
          }}
        />
        <motion.div
          className="figure"
          style={{ overflow: 'hidden' }}
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >

          {<img
            src={heroCharacter}
            alt="Exercise illustration"
            className="figure-img"
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
          />}
        </motion.div>

        <div className="el-v2-hero-stats">
          {[
            { label: 'Posture Score', val: '88', suffix: 'Good', delay: 0 },
            { label: 'Recovery', val: '86%', delay: 0.5 },
            { label: 'Mobility', val: '94%', delay: 1.0 },
            { label: 'Hydration', val: 'Good', suffix: hydrationText, delay: 1.5 }
          ].map((pill, idx) => (
            <motion.div
              key={pill.label}
              className="el-v2-stat-pill"
              initial={{ opacity: 0, x: 20 }}
              animate={{
                opacity: 1,
                x: 0,
                y: [0, -6, 0]
              }}
              transition={{
                x: { duration: 0.5, delay: pill.delay },
                opacity: { duration: 0.5, delay: pill.delay },
                y: {
                  duration: 4.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: idx * 0.6
                }
              }}
              whileHover={{
                scale: 1.05,
                borderColor: 'var(--accent, #C8F135)',
                boxShadow: '0 4px 20px rgba(var(--accent-rgb, 200, 241, 53), 0.15)'
              }}
              style={{ transition: 'border-color 0.2s, box-shadow 0.2s' }}
            >
              <div>
                <div className="lbl">{pill.label}</div>
                <div className="val">
                  {pill.val}
                  {pill.suffix && <span>{pill.suffix}</span>}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
