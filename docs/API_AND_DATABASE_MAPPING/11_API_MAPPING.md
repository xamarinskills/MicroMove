# 11 — API Mapping

## Base URL

```
https://micromove-api.vercel.app
```

All endpoints require a Bearer JWT token (Supabase access token) in the `Authorization` header, unless marked as public.

---

## Auth Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| POST | `/api/auth/signup` | Create new account | `profiles`, `user_settings`, `user_onboarding`, `user_streaks` |
| POST | `/api/auth/signin` | Sign in with email/password | None written |
| POST | `/api/auth/signout` | Revoke session | None |
| GET | `/api/auth/me` | Get current user profile | `profiles` |
| PATCH | `/api/auth/me` | Update profile | `profiles` |
| POST | `/api/auth/forgot-password` | Send password reset email | None |
| POST | `/api/auth/reset-password` | Reset password with token | None |
| GET | `/api/auth/verify-email` | Verify email after signup | `user_onboarding` |
| POST | `/api/auth/resend-verification` | Resend verification email | None |

---

## Dashboard Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| GET | `/api/dashboard` | Load all dashboard data (9 sections) | `profiles`, `user_streaks`, `scheduled_sessions` |
| GET | `/api/dashboard/streak/calendar` | Monthly streak calendar | `scheduled_sessions` |
| PATCH | `/api/dashboard/sessions/{id}/start` | Start a session | `scheduled_sessions` |
| PATCH | `/api/dashboard/sessions/{id}/complete` | Complete a session | `scheduled_sessions` |
| POST | `/api/dashboard/pain-score` | Log a pain score | `user_metrics` or `progress_logs` |
| GET | `/api/dashboard/pain-logs` | Get pain log history | `progress_logs` |
| GET | `/api/dashboard/realtime-config` | Get Supabase Realtime channel config | None |

### GET /api/dashboard — Full Response Structure

```json
{
  "user": {
    "id": "uuid",
    "display_name": "sumit sisodia",
    "avatar_url": null,
    "plan": "pro",
    "initials": "SU"
  },
  "stats": {
    "breaks_today": 0,
    "breaks_target": 5,
    "streak_days": 0,
    "pain_score": 0,
    "time_moved_minutes": 0,
    "breaks_delta": 0,
    "streak_is_best": false,
    "pain_from": 0,
    "time_goal_minutes": 60
  },
  "next_session": null,
  "today_schedule": [],
  "recent_activity": [],
  "weekly_progress": [...],
  "health_score": { "score": 85, ... },
  "pain_trend": [...],
  "pain_tracker": [...]
}
```

### PATCH /api/dashboard/sessions/{id}/start

**Request:** No body required

**Response:**
```json
{
  "id": "session-uuid",
  "status": "in_progress",
  "started_at": "2026-06-19T15:30:00Z"
}
```

**Validation:** Session must belong to user; current status must be `'scheduled'`

### PATCH /api/dashboard/sessions/{id}/complete

**Request body:**
```json
{
  "mood_after": 4,
  "completed_at": "2026-06-19T15:35:00Z"
}
```

**Response:**
```json
{
  "id": "session-uuid",
  "status": "completed",
  "completed_at": "2026-06-19T15:35:00Z",
  "mood_after": 4,
  "streak_update_via": "realtime"
}
```

**Validation:** `completed_at` must be within ±5 minutes of server time. Status must be `in_progress` or `scheduled`.

---

## Exercise Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| GET | `/api/exercises` | List exercises (with filters) | `exercises`, `exercise_categories`, `exercise_media` |
| GET | `/api/exercises/categories` | List exercise categories | `exercise_categories` |
| GET | `/api/exercises/favourites` | Get user's saved exercises | `user_favourite_exercises`, `exercises` |
| GET | `/api/exercises/{id}` | Get exercise details | `exercises`, `exercise_media`, `exercise_tags` |
| POST | `/api/exercises/{id}/favourite` | Add to favourites | `user_favourite_exercises` |
| DELETE | `/api/exercises/{id}/favourite` | Remove from favourites | `user_favourite_exercises` |

### GET /api/exercises — Query Parameters

| Param | Type | Example |
|---|---|---|
| `categorySlug` | string | `neck-shoulders` |
| `difficulty` | string | `beginner` |
| `featuredOnly` | boolean | `true` |
| `search` | string | `stretch` |
| `equipment` | array | `none` |
| `limit` | number | `50` |
| `offset` | number | `0` |

---

## Schedule Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| GET | `/api/schedule/settings` | Get schedule preferences | `user_settings` |
| PATCH | `/api/schedule/settings` | Update schedule preferences | `user_settings` |
| GET | `/api/schedule/sessions` | List scheduled sessions | `scheduled_sessions` |
| PATCH | `/api/schedule/sessions/{id}` | Update a session | `scheduled_sessions` |
| DELETE | `/api/schedule/sessions/{id}` | Delete a session | `scheduled_sessions` |

---

## Conditions Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| GET | `/api/conditions` | List all 30 conditions | `conditions` |
| GET | `/api/conditions/{slug}` | Get condition details | `conditions`, `exercise_restrictions` |
| GET | `/api/conditions/user` | Get user's tracked conditions | `user_conditions`, `conditions` |
| POST | `/api/conditions/user` | Track a condition | `user_conditions` |
| PATCH | `/api/conditions/user/{id}` | Update tracked condition | `user_conditions` |
| DELETE | `/api/conditions/user/{id}` | Remove tracked condition | `user_conditions` |
| GET | `/api/conditions/user/safe-exercises` | Get safe exercise list | `exercises`, `exercise_restrictions`, `user_conditions` |

---

## Progress Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| GET | `/api/progress/overview` | KPI summary | `user_metrics`, `user_streaks`, `progress_logs` |
| GET | `/api/progress/sessions` | Session history | `scheduled_sessions` |
| GET | `/api/progress/metrics` | Metric trend data | `progress_logs`, `user_metrics` |
| GET | `/api/progress/goals` | List goals | `goals` |
| POST | `/api/progress/goals` | Create goal | `goals` |
| PATCH | `/api/progress/goals/{id}` | Update goal | `goals` |
| GET | `/api/progress/onboarding` | Get onboarding state | `user_onboarding` |
| PATCH | `/api/progress/onboarding` | Update onboarding | `user_onboarding` |

### GET /api/progress/overview — Query Parameters

| Param | Values | Default |
|---|---|---|
| `period` | week / month / 3m / year | month |

### GET /api/progress/sessions — Query Parameters

| Param | Values |
|---|---|
| `group_by` | day / date |
| `from` | 7d / 16w / 90d |
| `status` | completed / scheduled / all |
| `limit` | number |

### GET /api/progress/metrics — Query Parameters

| Param | Values |
|---|---|
| `metric` | pain_score / health_score |
| `from` | 90d / 30d |

---

## Badge Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| GET | `/api/badges` | Get full badge catalogue | `badges` |
| GET | `/api/badges/user` | Get user earned + in-progress | `user_badges`, `badges`, `user_streaks` |
| GET | `/api/badges/user/unnotified` | Get unnotified badges | `user_badges`, `badges` |
| POST | `/api/badges/user/{badgeId}/notify` | Mark badge as notified | `user_badges` |
| GET | `/api/badges/leaderboard` | Global leaderboard | `user_streaks`, `profiles` |

---

## Team Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| GET | `/api/teams/my` | Get user's teams | `teams`, `team_members` |
| GET | `/api/teams/{id}` | Get team details | `teams` |
| GET | `/api/teams/{id}/members` | Get team members | `team_members`, `profiles` |
| POST | `/api/teams/{id}/members/invite` | Invite member | `team_members` |
| DELETE | `/api/teams/{id}/members/{userId}` | Remove member | `team_members` |
| GET | `/api/teams/{id}/stats` | Team wellness stats | `team_members`, `user_streaks`, `scheduled_sessions` |
| GET | `/api/teams/{id}/export` | Export team report | All of the above |

---

## Settings Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| GET | `/api/settings` | Get all settings | `user_settings`, `profiles` |
| PATCH | `/api/settings/profile` | Update profile | `profiles` |
| PATCH | `/api/settings/notifications` | Update notifications | `user_settings` |
| PATCH | `/api/settings/schedule` | Update schedule prefs | `user_settings` |
| PATCH | `/api/settings/exercise-preferences` | Exercise preferences | `user_settings` |
| PATCH | `/api/settings/appearance` | Theme, font, accent | `user_settings` |
| PATCH | `/api/settings/accessibility` | Motion, contrast | `user_settings` |
| PATCH | `/api/settings/privacy` | Analytics, profile visibility | `user_settings` |
| PATCH | `/api/settings/account` | Email, password, delete | `profiles`, Supabase Auth |

---

## Billing Endpoints

| Method | Endpoint | Purpose | Tables |
|---|---|---|---|
| GET | `/api/billing/plans` | List subscription plans | `subscription_plans` |
| POST | `/api/billing/validate-coupon` | Validate discount code | `coupons` |
| POST | `/api/billing/checkout` | Start checkout | `subscriptions`, `payment_transactions` |
| GET | `/api/billing/subscription` | Get current subscription | `subscriptions` |
| POST | `/api/billing/subscription/cancel` | Cancel subscription | `subscriptions` |
| GET | `/api/billing/invoices` | Invoice history | `invoices` |
| GET | `/api/billing/payment-methods` | Saved cards | `payment_methods` |

---

## Standard Response Envelope

All API responses follow this structure:

```json
{
  "success": true,
  "data": { ... },
  "message": "Human-readable success message"
}
```

Error responses:
```json
{
  "success": false,
  "message": "Error description",
  "error": {
    "code": "NOT_FOUND",
    "details": null
  }
}
```

## HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Success |
| 400 | Validation error |
| 401 | Not authenticated |
| 403 | Forbidden (wrong user) |
| 404 | Resource not found |
| 409 | Conflict (e.g., invalid status transition) |
| 429 | Rate limit exceeded |
| 500 | Server error |
