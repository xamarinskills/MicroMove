// categoryTheme.ts
// Single source of truth for Exercise Library category theming.
// Derives CSS badge class, card background, filter chip class, and dot colour
// from the category slug returned by GET /api/exercises/categories.
//
// When `theme_color` is present on the API category object (post-migration),
// the runtime helpers below use it directly — the static fallback map only
// fires for slugs not yet seeded.

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CategoryTheme {
  /** Hex accent colour — matches the `theme_color` column in exercise_categories */
  themeColor: string
  /** rgba at 7% opacity — used as card visual background */
  cardBg: string
  /** rgba at 10% opacity — used as filter chip / badge background when active */
  badgeBg: string
  /** rgba at 30% opacity — used as filter chip border when active */
  badgeBorder: string
  /** CSS class name applied to the badge element on exercise cards */
  badgeClass: string
  /** CSS class name applied to the filter chip button */
  filterClass: string
}

// ── Static theme map (slug → theme) ──────────────────────────────────────────
// Keyed by exercise_categories.slug from the live database.
// These values mirror the theme_color seeded via migration.

export const CATEGORY_THEME_MAP: Record<string, CategoryTheme> = {
  // Neck & Upper Back — #C8F135 (lime/accent)
  'neck-upper-back': {
    themeColor:   '#C8F135',
    cardBg:       'rgba(200,241,53,.07)',
    badgeBg:      'rgba(200,241,53,.10)',
    badgeBorder:  'rgba(200,241,53,.30)',
    badgeClass:   'badge-neck',
    filterClass:  'a-neck',
  },

  // Lower Back & Core — #35F1C8 (teal/a2)
  'lower-back-core': {
    themeColor:   '#35F1C8',
    cardBg:       'rgba(53,241,200,.07)',
    badgeBg:      'rgba(53,241,200,.10)',
    badgeBorder:  'rgba(53,241,200,.30)',
    badgeClass:   'badge-back',
    filterClass:  'a-back',
  },

  // Shoulders & Chest — #FF6B35 (amber-orange)
  'shoulders-chest': {
    themeColor:   '#FF6B35',
    cardBg:       'rgba(255,107,53,.07)',
    badgeBg:      'rgba(255,107,53,.10)',
    badgeBorder:  'rgba(255,107,53,.30)',
    badgeClass:   'badge-shoulders',
    filterClass:  'a-shoulders',
  },

  // Wrists & Forearms — #F1358C (pink/a3)
  'wrists-forearms': {
    themeColor:   '#F1358C',
    cardBg:       'rgba(241,53,140,.07)',
    badgeBg:      'rgba(241,53,140,.10)',
    badgeBorder:  'rgba(241,53,140,.30)',
    badgeClass:   'badge-wrist',
    filterClass:  'a-wrist',
  },

  // Hips & Hip Flexors — #F1A935 (amber/a4)
  'hips-hip-flexors': {
    themeColor:   '#F1A935',
    cardBg:       'rgba(241,169,53,.07)',
    badgeBg:      'rgba(241,169,53,.10)',
    badgeBorder:  'rgba(241,169,53,.30)',
    badgeClass:   'badge-hips',
    filterClass:  'a-hip',
  },

  // Legs & Ankles — #8C35F1 (purple/a5)
  'legs-ankles': {
    themeColor:   '#8C35F1',
    cardBg:       'rgba(140,53,241,.07)',
    badgeBg:      'rgba(140,53,241,.10)',
    badgeBorder:  'rgba(140,53,241,.30)',
    badgeClass:   'badge-legs',
    filterClass:  'a-legs',
  },

  // Eyes & Focus — #35F1C8 (teal — same family as back but distinct context)
  'eyes-focus': {
    themeColor:   '#35F1C8',
    cardBg:       'rgba(53,241,200,.07)',
    badgeBg:      'rgba(53,241,200,.10)',
    badgeBorder:  'rgba(53,241,200,.30)',
    badgeClass:   'badge-eyes',
    filterClass:  'a-eyes',
  },

  // Breathing & Mindset — #358CF1 (blue/a6)
  'breathing-mindset': {
    themeColor:   '#358CF1',
    cardBg:       'rgba(53,140,241,.07)',
    badgeBg:      'rgba(53,140,241,.10)',
    badgeBorder:  'rgba(53,140,241,.30)',
    badgeClass:   'badge-breathing',
    filterClass:  'a-full',
  },

  // Full Body Flow — #358CF1 (blue/a6)
  'full-body-flow': {
    themeColor:   '#358CF1',
    cardBg:       'rgba(53,140,241,.07)',
    badgeBg:      'rgba(53,140,241,.10)',
    badgeBorder:  'rgba(53,140,241,.30)',
    badgeClass:   'badge-full',
    filterClass:  'a-full',
  },

  // Posture Reset — #C8F135 (lime/accent — same family as neck)
  'posture-reset': {
    themeColor:   '#C8F135',
    cardBg:       'rgba(200,241,53,.07)',
    badgeBg:      'rgba(200,241,53,.10)',
    badgeBorder:  'rgba(200,241,53,.30)',
    badgeClass:   'badge-posture',
    filterClass:  'a-neck',
  },
}

// ── Fallback theme ─────────────────────────────────────────────────────────────

const FALLBACK_THEME: CategoryTheme = {
  themeColor:   '#C8F135',
  cardBg:       'rgba(200,241,53,.07)',
  badgeBg:      'rgba(200,241,53,.10)',
  badgeBorder:  'rgba(200,241,53,.30)',
  badgeClass:   'badge-neck',
  filterClass:  'a-neck',
}

// ── Runtime helper ─────────────────────────────────────────────────────────────

/**
 * Resolves the CategoryTheme for a given category slug.
 *
 * Priority:
 * 1. Static map lookup (instant, no computation)
 * 2. Dynamic derivation from API-provided theme_color (future-proof)
 * 3. Hardcoded fallback
 *
 * @param slug     - exercise_categories.slug (e.g. 'neck-upper-back')
 * @param apiColor - Optional theme_color from the API response
 */
export function getCategoryTheme(slug: string, apiColor?: string | null): CategoryTheme {
  // 1. Static map — most common path
  const staticTheme = CATEGORY_THEME_MAP[slug]
  if (staticTheme) return staticTheme

  // 2. Derive from API theme_color if the slug is new/unknown
  if (apiColor) {
    return deriveCategoryTheme(slug, apiColor)
  }

  // 3. Ultimate fallback
  return FALLBACK_THEME
}

/**
 * Derives a CategoryTheme dynamically from a hex colour string.
 * Used for categories that exist in the DB but are not yet in the static map.
 */
export function deriveCategoryTheme(slug: string, hex: string): CategoryTheme {
  // Parse hex to RGB
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)

  return {
    themeColor:   hex,
    cardBg:       `rgba(${r},${g},${b},.07)`,
    badgeBg:      `rgba(${r},${g},${b},.10)`,
    badgeBorder:  `rgba(${r},${g},${b},.30)`,
    badgeClass:   `badge-${slug.split('-')[0]}`,
    filterClass:  `a-${slug.split('-')[0]}`,
  }
}

/**
 * Returns the card background colour for a given category slug.
 * Convenience wrapper used by ExerciseCard.
 */
export function getCategoryCardBg(slug: string, apiColor?: string | null): string {
  return getCategoryTheme(slug, apiColor).cardBg
}

/**
 * Returns the CSS badge class for a given category slug.
 * Convenience wrapper used by ExerciseCard and ExerciseModal.
 */
export function getCategoryBadgeClass(slug: string, apiColor?: string | null): string {
  return getCategoryTheme(slug, apiColor).badgeClass
}
