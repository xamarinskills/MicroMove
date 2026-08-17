/**
 * Shared Active-Days Streak Calculation Utility
 * 
 * Calculates consecutive active workday streaks respecting user's configured active_days.
 * Non-active days (e.g., weekends for Mon-Fri workers) are skipped during backward gap evaluation
 * and neither increment nor reset the streak count.
 */

export interface ActiveDaysStreakResult {
  currentStreak: number;
  longestStreak: number;
}

export const DEFAULT_ACTIVE_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Returns true if a given Date falls on one of the user's active days.
 */
export function isDayActive(date: Date, activeDays: string[] = DEFAULT_ACTIVE_DAYS): boolean {
  const dayName = DAY_NAMES[date.getUTCDay()];
  return activeDays.includes(dayName);
}

/**
 * Calculates current streak and longest streak by traversing backwards from today.
 *
 * @param completedDates Array of YYYY-MM-DD strings representing dates when the user met their daily break goal.
 * @param activeDays Array of active day short names e.g. ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].
 * @param todayStr Target date in YYYY-MM-DD format (defaults to current UTC date).
 * @param dailyGoal Minimum completed sessions required per active day (default 1).
 */
export function calculateActiveDaysStreak(
  completedDates: string[],
  activeDays: string[] = DEFAULT_ACTIVE_DAYS,
  todayStr?: string
): ActiveDaysStreakResult {
  const activeDaysSet = new Set(activeDays.length > 0 ? activeDays : DEFAULT_ACTIVE_DAYS);
  const completedSet = new Set(completedDates);

  const baseDate = todayStr ? new Date(`${todayStr}T00:00:00Z`) : new Date();
  
  let currentStreak = 0;
  let longestStreak = 0;
  let runningStreak = 0;
  let foundMissedActiveDay = false;

  // Evaluate last 365 days backwards
  const curr = new Date(baseDate);

  for (let i = 0; i < 365; i++) {
    const dateStr = curr.toISOString().substring(0, 10);
    const dayName = DAY_NAMES[curr.getUTCDay()];

    if (activeDaysSet.has(dayName)) {
      if (completedSet.has(dateStr)) {
        runningStreak++;
        if (!foundMissedActiveDay) {
          currentStreak++;
        }
        if (runningStreak > longestStreak) {
          longestStreak = runningStreak;
        }
      } else {
        // Missed an active workday
        if (dateStr !== todayStr) {
          // If missed day is in the past, stop extending current streak
          foundMissedActiveDay = true;
        }
        runningStreak = 0;
      }
    }
    // Inactive days (e.g. Sat & Sun) are skipped without resetting runningStreak or currentStreak

    curr.setUTCDate(curr.getUTCDate() - 1);
  }

  return {
    currentStreak,
    longestStreak: Math.max(currentStreak, longestStreak),
  };
}
