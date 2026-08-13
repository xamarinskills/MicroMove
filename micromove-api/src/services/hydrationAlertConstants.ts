/**
 * hydrationAlertConstants.ts
 *
 * Centralised configuration for the server-side hydration alert engine.
 * Change values here — nowhere else. Never scatter magic numbers.
 */

export const HYDRATION_ALERT = {
  /** Minimum gap (minutes) between two consecutive hydration alerts per user. */
  COOLDOWN_MINUTES: 120,

  /** Maximum hydration alerts that may be issued in one calendar day. */
  MAX_ALERTS_PER_DAY: 4,

  /**
   * Minutes after the start of the active workday before the first alert may fire.
   * Gives the user time to settle in before being nudged.
   */
  MIN_MINUTES_AFTER_DAY_START: 60,

  /**
   * Minutes before the end of the active workday after which alerts are suppressed.
   * Avoids last-minute nudges when the user is wrapping up.
   */
  MIN_MINUTES_BEFORE_DAY_END: 60,

  /**
   * Minimum gap (minutes) between a user's last water log and a new alert.
   * Prevents alerting immediately after someone has just had a drink.
   */
  MIN_MINUTES_AFTER_LAST_LOG: 45,

  /**
   * The user must be behind their time-proportional target by at least this
   * fraction before an alert is issued.
   * 0.10 = 10% behind the expected amount at the current time of day.
   */
  BEHIND_THRESHOLD_FRACTION: 0.10,

  /**
   * Fraction behind the time-proportional target considered "very behind".
   * Used to select a stronger but still friendly nudge copy.
   */
  VERY_BEHIND_THRESHOLD_FRACTION: 0.35,

  /**
   * Default active-day start time (24h) when `work_start` is not configured.
   * Stored as "HH:MM".
   */
  DEFAULT_DAY_START: '09:00',

  /**
   * Default active-day end time (24h) when `work_end` is not configured.
   */
  DEFAULT_DAY_END: '18:00',

  /** Notification type written to the `notifications` table. */
  NOTIFICATION_TYPE: 'hydration_alert',

  /** CTA URL used in the notification record. */
  CTA_URL: '/dashboard',
} as const;

// ── Severity Levels ──────────────────────────────────────────────────────────

export type HydrationSeverity =
  | 'COMPLETED'
  | 'ON_TRACK'
  | 'SLIGHTLY_BEHIND'
  | 'BEHIND'
  | 'VERY_BEHIND';

// ── Alert Suppression Reasons (for structured logging) ────────────────────────

export type AlertSuppressionReason =
  | 'goal_completed'
  | 'notification_disabled'
  | 'cooldown_active'
  | 'daily_limit_reached'
  | 'outside_active_hours'
  | 'do_not_disturb'
  | 'weekend_muted'
  | 'insufficient_progress_deficit'
  | 'no_goal'
  | 'recent_water_log'
  | 'duplicate_prevented'
  | 'inactive_account';
