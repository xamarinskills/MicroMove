import { calculateActiveDaysStreak, isDayActive } from '../services/streakCalculator';

describe('Active-Days Streak Calculator', () => {
  const monToFri = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const monToSat = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  test('isDayActive accurately identifies active vs inactive days', () => {
    const monday = new Date('2026-08-10T00:00:00Z'); // Monday
    const sunday = new Date('2026-08-09T00:00:00Z'); // Sunday

    expect(isDayActive(monday, monToFri)).toBe(true);
    expect(isDayActive(sunday, monToFri)).toBe(false);
  });

  test('Mon-Fri schedule over weekend continues streak without resetting', () => {
    // Completed Mon 8/3, Tue 8/4, Wed 8/5, Thu 8/6, Fri 8/7, Mon 8/10
    // Sat 8/8 & Sun 8/9 skipped (inactive)
    const completedDates = [
      '2026-08-03',
      '2026-08-04',
      '2026-08-05',
      '2026-08-06',
      '2026-08-07',
      '2026-08-10',
    ];

    const result = calculateActiveDaysStreak(completedDates, monToFri, '2026-08-10');
    expect(result.currentStreak).toBe(6);
    expect(result.longestStreak).toBe(6);
  });

  test('Mon-Sat schedule requires Saturday to continue streak', () => {
    // Completed Mon-Fri, Sat skipped, Mon completed
    const completedDates = [
      '2026-08-03',
      '2026-08-04',
      '2026-08-05',
      '2026-08-06',
      '2026-08-07',
      '2026-08-10',
    ];

    // With Mon-Sat schedule, missing Saturday breaks streak on Monday
    const result = calculateActiveDaysStreak(completedDates, monToSat, '2026-08-10');
    expect(result.currentStreak).toBe(1); // Saturday was active & missed
  });

  test('Missed active workday in past resets current streak to 1 on next active day', () => {
    // Completed Mon, Tue, Wed; missed Thu; completed Fri
    const completedDates = [
      '2026-08-03', // Mon
      '2026-08-04', // Tue
      '2026-08-05', // Wed
      '2026-08-07', // Fri (Thu 8/06 missed)
    ];

    const result = calculateActiveDaysStreak(completedDates, monToFri, '2026-08-07');
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(3); // Mon-Wed = 3
  });

  test('Returns 0 streak when no completed dates exist', () => {
    const result = calculateActiveDaysStreak([], monToFri, '2026-08-10');
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(0);
  });
});
