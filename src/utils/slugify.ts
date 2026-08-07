/**
 * Centralized dictionary mapping exercise names to exact database/asset slugs.
 */
const KNOWN_SLUG_MAP: Record<string, string> = {
  'micro break': 'micro-break-90',
  'micro break — 90 seconds': 'micro-break-90',
  'micro break 90 seconds': 'micro-break-90',
  'micro break 90s': 'micro-break-90',
  'micro break 90': 'micro-break-90',
  'power break': 'power-break-10',
  'power break — 10 minutes': 'power-break-10',
  'power break 10m': 'power-break-10',
  'seated cat-cow': 'seated-cat-cow',
  'seated cat–cow': 'seated-cat-cow',
  'seated cat cow': 'seated-cat-cow',
  '20-20-20 rule': 'twenty-twenty-twenty',
  '20 20 20': 'twenty-twenty-twenty',
  '5-minute desk flow': 'five-minute-desk-flow',
  '4-7-8 breathing': 'four-seven-eight-breathing',
};

/**
 * Centralized utility to convert exercise title/name into a clean, valid URL slug.
 * Correctly converts special characters like en-dashes ('–'), em-dashes ('—'), spaces, etc.
 * Collapses multiple hyphens into a single hyphen.
 */
export function slugifyExerciseName(name?: string | null): string {
  if (!name || typeof name !== 'string') return 'seated-cat-cow';

  const lowerTrimmed = name.toLowerCase().trim();
  if (KNOWN_SLUG_MAP[lowerTrimmed]) {
    return KNOWN_SLUG_MAP[lowerTrimmed];
  }

  let clean = lowerTrimmed
    .replace(/[–—]/g, '-')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

  if (clean.includes('micro-break') && clean.endsWith('-seconds')) {
    clean = clean.replace('-seconds', '');
  }

  return clean || 'seated-cat-cow';
}
