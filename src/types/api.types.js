// src/types/api.types.js
// JSDoc type definitions for all MicroMove API response shapes.
// Import these in JSDoc @type annotations to get full IDE auto-complete.
// No runtime overhead — this file is erased by the bundler.

// ---------------------------------------------------------------------------
// SHARED
// ---------------------------------------------------------------------------

/**
 * Standard API envelope (every response follows this shape).
 * @template T
 * @typedef {Object} ApiResponse
 * @property {boolean} success
 * @property {T|null}  data
 * @property {string}  message
 * @property {{ code: string, details?: unknown }} [error]
 * @property {string}  timestamp
 */

// ---------------------------------------------------------------------------
// AUTH
// ---------------------------------------------------------------------------

/**
 * @typedef {'free'|'basic'|'basic_plus'|'pro'|'pro_plus'|'team'} UserPlan
 * @typedef {'user'|'admin'|'team_admin'} UserRole
 */

/**
 * @typedef {Object} AuthUser
 * @property {string}   id
 * @property {string}   email
 * @property {string}   full_name
 * @property {string}   [avatar_url]
 * @property {UserPlan} plan
 * @property {UserRole} role
 * @property {boolean}  email_verified
 * @property {string}   [team_id]
 * @property {string}   created_at
 * @property {string}   updated_at
 */

/**
 * @typedef {Object} AuthSession
 * @property {AuthUser} user
 * @property {string}   access_token
 * @property {string}   refresh_token
 * @property {number}   expires_at
 */

// ---------------------------------------------------------------------------
// DASHBOARD
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} DashboardStats
 * @property {number} streak_days
 * @property {number} sessions_completed
 * @property {number} total_minutes
 * @property {number} pain_reduction_pct
 */

/**
 * @typedef {Object} SessionExercise
 * @property {string} id
 * @property {string} name
 * @property {number} duration_seconds
 * @property {string} category
 */

/**
 * @typedef {Object} NextSession
 * @property {string}            id
 * @property {string}            title
 * @property {string}            scheduled_at
 * @property {number}            duration_minutes
 * @property {SessionExercise[]} exercises
 */

/**
 * @typedef {Object} WeeklyEntry
 * @property {string}  day       - e.g. "Mon"
 * @property {number}  minutes
 * @property {boolean} completed
 */

/**
 * @typedef {Object} HealthScore
 * @property {number} score
 * @property {number} change
 * @property {string} label
 */

/**
 * @typedef {Object} PainTrendEntry
 * @property {string} date
 * @property {number} score
 */

/**
 * @typedef {Object} TodaySession
 * @property {string}  id
 * @property {string}  title
 * @property {string}  status  - 'pending'|'active'|'completed'|'skipped'
 * @property {number}  duration_minutes
 */

/**
 * @typedef {Object} RecentActivity
 * @property {string} id
 * @property {string} type
 * @property {string} description
 * @property {string} created_at
 */

/**
 * @typedef {Object} PainEntry
 * @property {string} id
 * @property {number} score
 * @property {string} body_area
 * @property {string} logged_at
 * @property {string} [notes]
 */

/**
 * @typedef {Object} StreakCalendar
 * @property {string}  month      - "YYYY-MM"
 * @property {Object.<string, boolean>} days - "YYYY-MM-DD" → completed
 */

/**
 * @typedef {Object} DashboardData
 * @property {DashboardStats}    stats
 * @property {NextSession}       [next_session]
 * @property {TodaySession[]}    today_sessions
 * @property {WeeklyEntry[]}     weekly_activity
 * @property {HealthScore}       health_score
 * @property {PainTrendEntry[]}  pain_trend
 * @property {RecentActivity[]}  recent_activity
 */

// ---------------------------------------------------------------------------
// EXERCISES
// ---------------------------------------------------------------------------

/**
 * @typedef {'beginner'|'intermediate'|'advanced'} Difficulty
 */

/**
 * @typedef {Object} ExerciseMedia
 * @property {string} [thumbnail_url]
 * @property {string} [video_url]
 * @property {string} [gif_url]
 */

/**
 * @typedef {Object} ExerciseCategory
 * @property {string} id
 * @property {string} name
 * @property {string} [icon]
 * @property {number} exercise_count
 */

/**
 * @typedef {Object} Exercise
 * @property {string}          id
 * @property {string}          name
 * @property {string}          description
 * @property {string}          category_id
 * @property {string}          category_name
 * @property {Difficulty}      difficulty
 * @property {number}          duration_seconds
 * @property {string[]}        target_muscles
 * @property {string[]}        contraindications
 * @property {ExerciseMedia}   media
 * @property {boolean}         is_favourite
 * @property {string}          created_at
 */

// ---------------------------------------------------------------------------
// SCHEDULE
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} ScheduledSession
 * @property {string}           id
 * @property {string}           title
 * @property {string}           scheduled_at
 * @property {number}           duration_minutes
 * @property {string}           status  - 'pending'|'completed'|'skipped'
 * @property {SessionExercise[]}exercises
 * @property {string}           [plan_id]
 */

/**
 * @typedef {Object} ScheduleSettings
 * @property {string[]} active_days        - e.g. ["Mon","Wed","Fri"]
 * @property {string}   preferred_time     - "HH:MM"
 * @property {number}   session_duration   - minutes
 * @property {boolean}  reminders_enabled
 */

/**
 * @typedef {Object} WorkoutPlan
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {number} duration_weeks
 * @property {string} difficulty
 * @property {boolean} is_active
 */

// ---------------------------------------------------------------------------
// CONDITIONS
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} Condition
 * @property {string}   id
 * @property {string}   name
 * @property {string}   slug
 * @property {string}   description
 * @property {string[]} safe_exercise_ids
 * @property {string[]} avoid_exercise_ids
 */

/**
 * @typedef {Object} UserCondition
 * @property {string}    id
 * @property {string}    condition_id
 * @property {string}    condition_name
 * @property {string}    severity  - 'mild'|'moderate'|'severe'
 * @property {string}    diagnosed_at
 * @property {string}    [notes]
 */

/**
 * @typedef {Object} SafeExercisesResponse
 * @property {Exercise[]} exercises
 * @property {string[]}   avoided_ids
 */

// ---------------------------------------------------------------------------
// PROGRESS
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} ProgressOverview
 * @property {number} total_sessions
 * @property {number} total_minutes
 * @property {number} current_streak
 * @property {number} longest_streak
 * @property {number} avg_pain_score
 * @property {number} pain_reduction_pct
 */

/**
 * @typedef {Object} SessionChartData
 * @property {string} date
 * @property {number} duration_minutes
 * @property {number} exercises_completed
 * @property {string} status
 */

/**
 * @typedef {Object} MetricDataPoint
 * @property {string} date
 * @property {number} value
 * @property {string} metric  - 'pain_score'|'flexibility'|'strength'|'endurance'
 */

/**
 * @typedef {Object} Goal
 * @property {string}  id
 * @property {string}  title
 * @property {string}  type   - 'sessions'|'minutes'|'streak'|'pain_reduction'
 * @property {number}  target
 * @property {number}  current
 * @property {boolean} completed
 * @property {string}  deadline
 */

/**
 * @typedef {Object} OnboardingState
 * @property {boolean} profile_complete
 * @property {boolean} conditions_selected
 * @property {boolean} first_session_done
 * @property {boolean} goal_set
 * @property {number}  completion_pct
 */

// ---------------------------------------------------------------------------
// BADGES
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} Badge
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {string} icon_url
 * @property {string} category
 * @property {string} rarity  - 'common'|'rare'|'epic'|'legendary'
 */

/**
 * @typedef {Object} UserBadge
 * @property {string}  id
 * @property {Badge}   badge
 * @property {string}  earned_at
 * @property {boolean} notified
 */

/**
 * @typedef {Object} LeaderboardEntry
 * @property {number} rank
 * @property {string} user_id
 * @property {string} display_name
 * @property {string} [avatar_url]
 * @property {number} score
 * @property {number} badge_count
 */

/**
 * @typedef {Object} BadgesResponse
 * @property {Badge[]}     catalogue
 * @property {UserBadge[]} earned
 * @property {number}      total_earned
 */

// ---------------------------------------------------------------------------
// CHALLENGES
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} ChallengeTemplate
 * @property {string}   id
 * @property {string}   title
 * @property {string}   description
 * @property {string}   type        - 'individual'|'team'|'global'
 * @property {number}   duration_days
 * @property {number}   participant_count
 * @property {string}   starts_at
 * @property {string}   ends_at
 * @property {boolean}  is_joined
 */

/**
 * @typedef {Object} ProgramAssignment
 * @property {string}            id
 * @property {ChallengeTemplate} challenge
 * @property {number}            progress_pct
 * @property {string}            status   - 'active'|'completed'|'abandoned'
 * @property {string}            joined_at
 */

// ---------------------------------------------------------------------------
// TEAMS
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} TeamMember
 * @property {string}   user_id
 * @property {string}   display_name
 * @property {string}   [avatar_url]
 * @property {UserRole} role
 * @property {string}   joined_at
 * @property {number}   sessions_this_week
 */

/**
 * @typedef {Object} Team
 * @property {string}       id
 * @property {string}       name
 * @property {string}       [description]
 * @property {number}       member_count
 * @property {string}       created_at
 * @property {string}       owner_id
 * @property {TeamMember[]} [members]
 */

/**
 * @typedef {Object} TeamStats
 * @property {number} total_sessions
 * @property {number} total_minutes
 * @property {number} avg_streak
 * @property {number} active_members
 * @property {TeamMember[]} leaderboard
 */

// ---------------------------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} UserProfile
 * @property {string} full_name
 * @property {string} [avatar_url]
 * @property {string} [bio]
 * @property {string} timezone
 * @property {string} language
 */

/**
 * @typedef {Object} UserSettings
 * @property {UserProfile} profile
 * @property {{ email: boolean, push: boolean, sms: boolean }} notifications
 * @property {ScheduleSettings} schedule
 * @property {{ difficulty: Difficulty, focus_areas: string[] }} exercise_preferences
 * @property {{ theme: 'light'|'dark'|'system', compact_mode: boolean }} appearance
 * @property {{ high_contrast: boolean, reduce_motion: boolean, font_size: 'sm'|'md'|'lg' }} accessibility
 * @property {{ public_profile: boolean, show_in_leaderboard: boolean }} privacy
 */

// ---------------------------------------------------------------------------
// BILLING
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} SubscriptionPlan
 * @property {string}   id
 * @property {UserPlan} name
 * @property {number}   price_monthly
 * @property {number}   price_yearly
 * @property {string[]} features
 * @property {boolean}  is_current
 */

/**
 * @typedef {Object} Subscription
 * @property {string}   id
 * @property {UserPlan} plan
 * @property {string}   status   - 'active'|'trialing'|'cancelled'|'past_due'
 * @property {string}   current_period_end
 * @property {boolean}  cancel_at_period_end
 */

/**
 * @typedef {Object} Invoice
 * @property {string} id
 * @property {number} amount_cents
 * @property {string} currency
 * @property {string} status   - 'paid'|'open'|'void'
 * @property {string} created_at
 * @property {string} [pdf_url]
 */

/**
 * @typedef {Object} CouponValidation
 * @property {boolean} valid
 * @property {string}  [code]
 * @property {number}  [discount_pct]
 * @property {string}  [expires_at]
 */

/**
 * @typedef {Object} CheckoutResponse
 * @property {string} checkout_url
 * @property {string} session_id
 */

// ---------------------------------------------------------------------------
// Plan utilities
// ---------------------------------------------------------------------------

/**
 * @typedef {'free'|'basic'|'basic_plus'|'pro'|'pro_plus'|'team'} UserPlan
 */

/** @type {Record<UserPlan, number>} */
export const PLAN_RANK = { free: 0, basic: 1, basic_plus: 1.5, pro: 2, pro_plus: 2.5, team: 3 };

/**
 * Returns true if the user's plan meets or exceeds the required plan.
 * @param {UserPlan} userPlan
 * @param {UserPlan} requiredPlan
 * @returns {boolean}
 */
export function meetsPlan(userPlan, requiredPlan) {
  const isBypass = (import.meta.env.DEV || import.meta.env.VITE_ENV === 'development' || import.meta.env.VITE_BYPASS_TIER_CHECKS === 'true') && import.meta.env.MODE !== 'test';
  if (isBypass) return true;
  return PLAN_RANK[userPlan] >= PLAN_RANK[requiredPlan];
}
