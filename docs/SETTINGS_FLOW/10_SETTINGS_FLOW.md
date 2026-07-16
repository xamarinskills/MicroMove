# 10 — Settings Flow

## Purpose

The Settings page (`/settings`) lets users control their personal preferences, privacy, notifications, and appearance. It also manages the user's account and subscription.

---

## How Data Loads

The `useSettings` hook calls:

```
GET /api/settings   → Load all user settings in one call
GET /api/auth/me    → Load profile (name, email, avatar, plan)
```

**Tables read:** `user_settings`, `profiles`

---

## Settings Sections

---

### Profile Settings

**Endpoint:** `PATCH /api/settings/profile`  
**Table:** `profiles`

| Field | Description |
|---|---|
| Display name | Name shown on dashboard, leaderboard |
| Avatar URL | Profile picture |
| Bio | Short bio (optional) |
| Username | Unique username (optional) |

---

### Notification Settings

**Endpoint:** `PATCH /api/settings/notifications`  
**Table:** `user_settings`

| Setting | Field | Default |
|---|---|---|
| Break reminders | `notif_breaks` | true |
| Goal reminders | `notif_reminders` | true |
| Achievement alerts | `notif_achievements` | true |
| Coach messages | `notif_coach_msgs` | true |
| Quiet hours start | `notif_quiet_start` | null |
| Quiet hours end | `notif_quiet_end` | null |

Notification types also controlled via Schedule page:
| Setting | Field | Description |
|---|---|---|
| Exercise breaks | `preferences.notif_ex` | When a break is due |
| Posture checks | `preferences.notif_pos` | Posture reminder |
| Hydration reminders | `preferences.notif_hyd` | Water reminder |
| Eye breaks (20-20-20) | `preferences.notif_eye` | Eye strain prevention |
| End-of-day summary | `preferences.notif_eod` | Daily wrap-up |
| Morning check-in | `preferences.notif_morn` | Morning readiness |
| HRV / Recovery | `preferences.notif_hrv` | Heart rate variability tip |

---

### Schedule Settings

**Endpoint:** `PATCH /api/settings/schedule`  
**Table:** `user_settings`

*(Mirrors the Schedule page settings — see 05_SCHEDULE_FLOW.md)*

| Setting | Field |
|---|---|
| Work start | `work_start` |
| Work end | `work_end` |
| Break interval | `break_interval_min` |
| Break duration | `break_duration_min` |

---

### Exercise Preferences

**Endpoint:** `PATCH /api/settings/exercise-preferences`  
**Table:** `user_settings.preferences`

| Setting | Description |
|---|---|
| Preferred difficulty | beginner / intermediate / advanced |
| Equipment available | none / chair / desk / resistance_band |
| Focus areas | Which body zones to prioritize |

---

### Appearance Settings

**Endpoint:** `PATCH /api/settings/appearance`  
**Table:** `user_settings`

| Setting | Field | Options |
|---|---|---|
| Theme | `theme` | light / dark / auto |
| Accent color | `accent_color` | Color hex code |
| Font size | `font_size` | small / medium / large |

---

### Accessibility Settings

**Endpoint:** `PATCH /api/settings/accessibility`  
**Table:** `user_settings`

| Setting | Field | Default |
|---|---|---|
| Reduce motion | `reduce_motion` | false |
| High contrast | `high_contrast` | false |

---

### Privacy Settings

**Endpoint:** `PATCH /api/settings/privacy`  
**Table:** `user_settings`

| Setting | Field | Default |
|---|---|---|
| Analytics enabled | `analytics_enabled` | true |
| Profile public (leaderboard) | `profile_public` | true |

When `profile_public = false`, the user is hidden from all leaderboards (global and team).

---

### Account Settings

**Endpoint:** `PATCH /api/settings/account`  
**Actions:**
- Change email
- Change password
- Delete account

---

## Billing / Subscription

**Endpoints:**
```
GET  /api/billing/plans           → Available subscription plans
GET  /api/billing/subscription    → Current subscription
POST /api/billing/checkout        → Upgrade plan
POST /api/billing/subscription/cancel → Cancel subscription
GET  /api/billing/invoices        → Invoice history
GET  /api/billing/payment-methods → Saved cards
```

**Tables:** `subscriptions`, `invoices`, `payment_methods`, `subscription_plans`

### Plan Tiers

| Plan | Price | Features |
|---|---|---|
| Free | $0 | Basic breaks, exercise library |
| Basic | Paid | + Weekly chart, Health Score, Pain Charts |
| Pro | Paid | + All Basic + priority support |
| Team | Paid | + All Pro + Team dashboard |

> **Note:** Upgrading changes `profiles.plan` which unlocks premium widgets on the Dashboard.

---

## Settings Impact on App Behaviour

| Setting Changed | Where You See the Effect |
|---|---|
| Notification toggles | Push/in-app alerts stop/start appearing |
| Quiet hours | No alerts between those hours |
| Theme (dark/light) | Entire app UI changes |
| Work hours | Basis for break scheduling |
| Profile public = false | Removed from leaderboards |
| Analytics = false | No usage tracking |
| Plan upgrade | Dashboard premium widgets unlock (blur removed) |

---

## Tables Used

| Table | Role |
|---|---|
| `profiles` | Name, email, avatar, plan |
| `user_settings` | All preferences, notifications, appearance |
| `subscriptions` | Current plan subscription |
| `subscription_plans` | Available plan catalog |
| `invoices` | Billing history |
| `payment_methods` | Saved payment cards |
