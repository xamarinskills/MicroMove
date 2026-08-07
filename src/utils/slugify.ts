/**
 * Centralized utility to convert exercise title/name into a clean, valid URL slug.
 * Correctly converts special characters like en-dashes ('–'), em-dashes ('—'), spaces, etc.
 */
export function slugifyExerciseName(name?: string | null): string {
  if (!name || typeof name !== 'string') return 'seated-cat-cow';
  const clean = name
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return clean || 'seated-cat-cow';
}
