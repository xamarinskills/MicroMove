// src/components/dashboard/FeaturedExerciseCard.tsx
// A featured exercise card for the dashboard.
// Uses exercise images from /assets/exercise-{slug}.png.
// Picks today's recommended exercise based on time of day + conditions.

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GlassCard } from '../ui/GlassCard';
import { MagneticButton } from '../ui/MagneticButton';
import { transitionPremium } from '../../lib/motionTokens';

// ── Static asset imports — processed by Vite for correct hashed paths in prod ─
import imgMorningActivation from '../../assets/exercise-shoulder-blade-squeeze.png';
import imgPostureReset from '../../assets/exercise-cervical-rotation.png';
import imgBoxBreathing from '../../assets/exercise-physiological-sigh.png';
import imgNeckStretch from '../../assets/exercise-neck-side-stretch.png';

// ── Slug → static import map ─────────────────────────────────────────────────
const EXERCISE_IMAGES: Record<string, string> = {
  'morning-activation':    imgMorningActivation,
  'seated-posture-check':  imgPostureReset,
  'box-breathing':         imgBoxBreathing,
  'neck-side-stretch':     imgNeckStretch,
};

// Returns the correct hashed asset URL or null if the slug is not mapped
function getExerciseImage(slug: string): string | null {
  return EXERCISE_IMAGES[slug] ?? null;
}

// ── Time-based exercise recommendation ───────────────────────────────────────
// TODO: Replace with featured_exercise field from /api/dashboard once added by backend
const TIME_BASED_EXERCISES = [
  {
    slug: 'morning-activation',
    name: 'Morning Activation',
    category: 'Energize',
    duration: 5,
    description: 'Wake up your body with this full-body morning activation sequence.',
    hours: [5, 6, 7, 8, 9, 10],
  },
  {
    slug: 'seated-posture-check',
    name: 'Posture Reset',
    category: 'Posture',
    duration: 3,
    description: 'Quick posture reset to counteract desk hunch and tension.',
    hours: [11, 12, 13, 14],
  },
  {
    slug: 'box-breathing',
    name: 'Box Breathing',
    category: 'Mindfulness',
    duration: 4,
    description: 'Calm your nervous system with this structured breathing technique.',
    hours: [15, 16, 17],
  },
  {
    slug: 'neck-side-stretch',
    name: 'Neck & Shoulders',
    category: 'Relief',
    duration: 5,
    description: 'Release accumulated tension from a long day at your desk.',
    hours: [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4],
  },
];

function getCurrentExercise() {
  const hour = new Date().getHours();
  return TIME_BASED_EXERCISES.find(ex => ex.hours.includes(hour))
    ?? TIME_BASED_EXERCISES[1];
}

const CATEGORY_COLORS: Record<string, string> = {
  Energize:    'var(--dv2-accent)',
  Posture:     'var(--dv2-accent-teal)',
  Mindfulness: 'var(--dv2-accent-blue)',
  Relief:      'var(--dv2-accent-amber)',
};

interface FeaturedExerciseCardProps {
  onStartBreak?: () => void;
}

export const FeaturedExerciseCard = React.memo(function FeaturedExerciseCard({ onStartBreak }: FeaturedExerciseCardProps) {
  const reduceMotion = useReducedMotion();
  const exercise = getCurrentExercise();
  const catColor = CATEGORY_COLORS[exercise.category] ?? 'var(--dv2-accent)';
  const imgSrc = getExerciseImage(exercise.slug);

  return (
    <GlassCard
      id="dv2-featured-exercise"
      glow="accent"
      style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
    >
      {/* Image header with parallax feel */}
      <div style={{ position: 'relative', height: 160, overflow: 'hidden', flexShrink: 0 }}>
        {imgSrc ? (
          <motion.img
            src={imgSrc}
            alt={exercise.name}
            loading="lazy"
            style={{
              width: '100%', height: '100%',
              objectFit: 'cover',
              objectPosition: 'center top',
            }}
            whileHover={!reduceMotion ? { scale: 1.04 } : undefined}
            transition={transitionPremium}
          />
        ) : (
          <div style={{
            width: '100%', height: '100%',
            background: `linear-gradient(135deg, ${catColor}33, rgba(7,8,13,0.9))`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '3rem',
          }}>
            🧘
          </div>
        )}
        {/* Gradient overlay */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 80,
          background: 'linear-gradient(transparent, var(--dv2-card))',
        }} />

        {/* Category chip */}
        <div style={{
          position: 'absolute', top: 12, left: 12,
          background: `${catColor}22`,
          border: `1px solid ${catColor}44`,
          borderRadius: 'var(--dv2-radius-pill)',
          padding: '3px 10px',
          fontFamily: 'var(--dv2-font-body)',
          fontSize: '0.65rem', fontWeight: 700,
          color: catColor,
          letterSpacing: '0.08em', textTransform: 'uppercase',
          backdropFilter: 'blur(8px)',
        }}>
          {exercise.category}
        </div>

        {/* Duration chip */}
        <div style={{
          position: 'absolute', top: 12, right: 12,
          background: 'rgba(7,8,13,0.7)',
          border: '1px solid var(--dv2-glass-border)',
          borderRadius: 'var(--dv2-radius-pill)',
          padding: '3px 10px',
          fontFamily: 'var(--dv2-font-mono)',
          fontSize: '0.65rem', fontWeight: 700,
          color: 'var(--dv2-text)',
          backdropFilter: 'blur(8px)',
        }}>
          ⏱ {exercise.duration}min
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
        <div>
          <div style={{
            fontFamily: 'var(--dv2-font-display)',
            fontWeight: 700, fontSize: '1rem',
            color: 'var(--dv2-text)', letterSpacing: '-0.02em',
          }}>
            {exercise.name}
          </div>
          <div style={{
            fontFamily: 'var(--dv2-font-body)',
            fontSize: '0.78rem', color: 'var(--dv2-text-sub)',
            lineHeight: 1.5, marginTop: 4,
          }}>
            {exercise.description}
          </div>
        </div>

        {/* CTA */}
        <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 4 }}>
          <MagneticButton
            variant="primary"
            onClick={onStartBreak}
            style={{ flex: 1, justifyContent: 'center', padding: '10px 0' }}
          >
            ▶ Start Now
          </MagneticButton>
          <MagneticButton
            variant="ghost"
            onClick={() => window.location.href = '/exercises'}
            style={{ padding: '10px 14px' }}
          >
            Browse →
          </MagneticButton>
        </div>
      </div>
    </GlassCard>
  );
});

export default FeaturedExerciseCard;
