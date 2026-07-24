/**
 * Shared mood constants used across ExercisePlayer panels.
 * Single source of truth — do not redeclare in components.
 */

export const MOOD_EMOJIS = ['😣', '😕', '😐', '🙂', '😄'] as const

export const MOOD_LABELS = ['Terrible', 'Bad', 'Okay', 'Good', 'Great'] as const

export type MoodValue = 1 | 2 | 3 | 4 | 5
