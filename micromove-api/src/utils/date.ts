/**
 * Parses a relative date string (e.g., "7d", "16w", "90d") or a standard date string,
 * and returns a Date object. If standard date string, returns new Date(val).
 * If the string is invalid, returns new Date(NaN).
 */
export function parseRelativeDate(val: string): Date {
  if (!val) return new Date(NaN);
  
  const match = val.trim().match(/^(\d+)([dwmy])$/i);
  if (match) {
    const amount = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();
    const date = new Date();
    
    if (unit === 'd') {
      date.setDate(date.getDate() - amount);
    } else if (unit === 'w') {
      date.setDate(date.getDate() - amount * 7);
    } else if (unit === 'm') {
      date.setMonth(date.getMonth() - amount);
    } else if (unit === 'y') {
      date.setFullYear(date.getFullYear() - amount);
    }
    return date;
  }
  
  return new Date(val);
}
