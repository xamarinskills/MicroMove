/**
 * Utility to convert 6-digit hex color string (e.g. '#C8F135') to 'r, g, b' format for CSS variables.
 */
export function hexToRgb(hex: string): string {
  if (!hex || typeof hex !== 'string') return '200, 241, 53';
  const cleanHex = hex.replace('#', '').trim();
  if (cleanHex.length !== 6) return '200, 241, 53';
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) return '200, 241, 53';
  return `${r}, ${g}, ${b}`;
}

export default hexToRgb;
