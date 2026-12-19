import type { Exercise } from '../../../hooks/useExercises'

// Static map of all bundled local exercise thumbnails (offline-first, hashed by Vite in prod)
const localAssetModules = import.meta.glob('../../../assets/exercise-*.png', {
  eager: true,
  import: 'default',
}) as Record<string, string>

const LOCAL_EXERCISE_IMAGES: Record<string, string> = {}
for (const [filePath, assetUrl] of Object.entries(localAssetModules)) {
  const match = filePath.match(/exercise-([^/]+)\.png$/)
  if (match && assetUrl) {
    LOCAL_EXERCISE_IMAGES[match[1]] = assetUrl
  }
}

/**
 * Returns the bundled local asset URL for an exercise slug, or null if none exists.
 */
export function resolveLocalExerciseImage(slug?: string): string | null {
  if (!slug) return null
  return LOCAL_EXERCISE_IMAGES[slug] ?? null
}

/**
 * Resolves the display image URL for an exercise.
 * Tier 1: Bundled local Vite asset (`src/assets/exercise-{slug}.png`) — offline-first & avoids missing storage buckets.
 * Tier 2: Database-seeded thumbnail or primary media URL.
 *
 * @param exercise The exercise object
 * @returns A string URL to be used as src for <img>
 */
export function resolveExerciseImage(exercise?: Exercise): string {
  if (!exercise) return ''

  // Tier 1: Prefer bundled local asset when available
  const localImg = resolveLocalExerciseImage(exercise.slug)
  if (localImg) {
    return localImg
  }

  // Tier 2: Fall back to database-seeded thumbnail or primary media URL
  const dbThumbnail = exercise.media?.find((m) => m.type === 'thumbnail' && m.is_primary)
    || exercise.media?.find((m) => m.type === 'thumbnail')
    || exercise.media?.find((m) => m.is_primary)

  if (dbThumbnail?.url) {
    return dbThumbnail.url
  }

  return ''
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

