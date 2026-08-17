import type { Exercise } from '../../../hooks/useExercises'

/**
 * Resolves the display image URL for an exercise.
 * First tries to locate a matching local asset in the Vite assets folder.
 * If that fails or does not exist, falls back to the database primary media URL.
 *
 * @param exercise The exercise object
 * @returns A string URL to be used as src for <img>
 */
export function resolveExerciseImage(exercise?: Exercise): string {
  if (!exercise) return ''

  // Tier 1: Check for database-seeded thumbnail or primary media URL
  const dbThumbnail = exercise.media?.find((m) => m.type === 'thumbnail' && m.is_primary)
    || exercise.media?.find((m) => m.type === 'thumbnail')
    || exercise.media?.find((m) => m.is_primary)

  if (dbThumbnail?.url) {
    return dbThumbnail.url
  }

  if (!exercise.slug) return ''

  try {
    // Relative path from src/pages/ExercisePlayer/lib/media.ts to src/assets is exactly 3 levels up
    return new URL(`../../../assets/exercise-${exercise.slug}.png`, import.meta.url).href
  } catch {
    return ''
  }
}

/**
 * Resolves the step image URL for a specific exercise step.
 * Returns the matching step image URL from database media if found,
 * otherwise falls back to the main exercise thumbnail URL.
 *
 * @param exercise The exercise object
 * @param stepOrder 1-based step index (1, 2, 3...)
 * @returns Image URL string for the step
 */
export function resolveStepImage(exercise?: Exercise, stepOrder?: number): string {
  if (!exercise) return ''
  if (stepOrder != null) {
    const stepImg = exercise.media?.find(
      (m) => m.type === 'image' && m.metadata?.step_order === stepOrder
    )
    if (stepImg?.url) {
      return stepImg.url
    }
  }
  return resolveExerciseImage(exercise)
}

