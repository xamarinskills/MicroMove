# Settings → Notifications Audit & Gap Analysis

**Page:** `/settings`  
**API Endpoint:** `/api/settings/notifications`  
**Status:** Completed Audit  

---

## 1. Current Architecture

The Settings Notifications module is split across three layers:
1. **Frontend UI:** The Notifications settings tab is rendered by `NotificationsSection` inside [Settings.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/Settings/Settings.tsx). It uses local working state managed by the `useSettings` hook.
2. **Backend API:** The endpoint `/api/settings/notifications` is defined in [updateNotifications.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/updateNotifications.ts). It validates inputs using `express-validator` and saves updates to the database via the user-scoped Supabase client.
3. **Database:** Stored in the `public.user_settings` table in Supabase.

---

## 2. Notification Settings Inventory (Step 1)

The following table documents the settings visible on the UI, whether they are functional (i.e. alter state on client), and whether they are connected to backend database columns:

| Setting | UI Exists | Functional (Client) | Connected (Database/API) | Notes |
| :--- | :---: | :---: | :---: | :--- |
| **Enable Break Reminders** | Yes | No | No | Hardcoded toggle, always checked and disabled. |
| **Sound Alerts** | Yes | Yes (local state) | **No** | Payload key `sound_alerts` is ignored by backend. |
| **Desktop Banners** | Yes | Yes (local state) | **No** | Payload key `desktop_banner` is ignored by backend. |
| **Floating Widget** | Yes | Yes (local state) | **No** | Payload key `floating_widget` is ignored by backend. |
| **Snooze Limit** | Yes | Yes (local state) | **No** | Payload key `max_snoozes` is ignored by backend. |
| **Snooze Duration** | Yes | Yes (local state) | **No** | Payload key `snooze_duration` is ignored by backend. |
| **Posture Check** | Yes | Yes (local state) | **No** | Payload key `posture_check` is ignored by backend. |
| **Hydration Reminder** | Yes | Yes (local state) | **No** | Payload key `hydration_reminder` is ignored by backend. |
| **Eye Break (20-20-20)** | Yes | Yes (local state) | **No** | Payload key `eye_break` is ignored by backend. |
| **End-of-Day Summary** | Yes | Yes (local state) | **No** | Payload key `eod_summary` is ignored by backend. |
| **Streak Risk Alert** | Yes | Yes (local state) | **No** | Payload key `streak_risk` is ignored by backend. |
| **Badge Unlock celebration** | Yes | Yes (local state) | **No** | Payload key `badge_unlock` is ignored by backend. |
| **Enable Quiet Hours** | Yes | Yes (local state) | **No** | Payload key `quiet_hours_enabled` is ignored by backend. |
| **Quiet From** | Yes | Yes (local state) | **No** | Sets root `local.notif_quiet_start` (omitted from save payload). |
| **Quiet Until** | Yes | Yes (local state) | **No** | Sets root `local.notif_quiet_end` (omitted from save payload). |
| **Calendar Meeting Auto-Pause**| Yes | Yes (local state) | **No** | Payload key `pause_calendar` is ignored by backend. |
| **Pause on Weekends** | Yes | Yes (local state) | **No** | Payload key `pause_weekends` is ignored by backend. |

---

## 3. Database Mapping (Step 2)

The tables in the database related to notification storage and state tracking are:

| Table | Purpose |
| :--- | :--- |
| `public.user_settings` | Core table storing user preferences. Contains relational columns (`notif_breaks`, `notif_reminders`, `notif_achievements`, `notif_coach_msgs`, `notif_quiet_start`, `notif_quiet_end`) and a `preferences` JSONB column for schema-less storage. |
| `public.profiles` | Stores user account profiles (timezone, locale) which dictate scheduling. |
| `public.scheduled_sessions`| Tracks scheduled, pending, and completed exercise breaks. |
| `public.user_badges` | Tracks earned badges. Uses the `/unnotified` endpoint to show achievement celebrations. |

---

## 4. Settings Data Mapping & Tracing (Step 3)

The following tracing illustrates the path of state changes when editing settings:

### Standard Toggle Path (e.g. Sound Alerts)
```
Toggle Switch (Settings.tsx)
  ↳ onChange calls updateField('notifications', 'notifications.sound_alerts', true)
  ↳ State stored in local.notifications.sound_alerts (useSettings.ts)
  ↳ saveSection('notifications') extracts local.notifications as payload
  ↳ PATCH request to /api/settings/notifications payload: { sound_alerts: true }
  ↳ Backend (updateNotifications.ts) whitelists only specific DB columns (sound_alerts is not whitelisted)
  ↳ Updates are silently ignored; DB columns are untouched.
```

### Time Settings Path (e.g. Quiet Hours From)
```
Time Input (Settings.tsx)
  ↳ onChange calls updateField('notifications', 'notif_quiet_start', "18:00")
  ↳ Path has no dot, so state is written to root: local.notif_quiet_start (useSettings.ts)
  ↳ saveSection('notifications') extracts only local.notifications as payload
  ↳ Payload sent is { ... } omitting "notif_quiet_start" entirely
  ↳ Backend never receives the field; DB column stays unchanged.
```

---

## 5. API Audit (Step 4)

| API | Method | Used | Working | Notes |
| :--- | :---: | :---: | :---: | :--- |
| `GET /api/settings` | GET | Yes | Yes | Fetches user settings joined with profile. |
| `PATCH /api/settings/notifications`| PATCH | Yes | **No** | Payload keys do not match backend whitelisting, resulting in ignored updates or 400 errors. |
| `GET /api/schedule/settings` | GET | Yes | Yes | Fetches schedule and notification preference parameters. |
| `PATCH /api/schedule/settings`| PATCH | Yes | Yes | Updates work window hours and merges custom preferences into `preferences` JSONB. |
| `GET /api/badges/user/unnotified`| GET | Yes | Yes | Fetches badge awards that haven't been shown to the user yet. |
| `POST /api/badges/user/:id/notify`| POST | Yes | Yes | Flags a badge notification as read/viewed. |

---

## 6. UI/UX & MicroMove-Specific Gap Analysis (Steps 5 & 6)

### Missing Groupings
* **Marketing & System Announcements:** No settings exist to opt-in or opt-out of marketing circulars or service availability emails.
* **Notification Mediums:** No distinction in the UI between push alerts, email summaries, and haptic widget nudges.

### Missing Controls
* **Master Do Not Disturb Toggle:** Quick switch to mute all timers and chimes instantly.
* **Sound Accents Selection:** No dropdown to preview and select different notification sounds (e.g. Chime, Gong, Beep).
* **Test Notification Button:** No trigger to send a mock desktop notification to test system permissions.

---

## 7. Delivery channels (Steps 7 & 8)

* **Browser Push (Notification API):** Frontend lacks any registration flow, permission request, or event listener to dispatch local browser push notifications. The feature is 100% missing.
* **Email Notification System:** No transactional email service provider is configured (no Sendgrid, Resend.com, SMTP, or mail routing setup). Email delivery is unimplemented.

---

## 8. Mobile & Scalability Readiness (Step 9 & 10)

* **Mobile App Support:** Relational schemas and tables do not store device tokens (`FCM`, `APNs`), preventing push routing to iOS/Android devices.
* **Data Model Review:** No database migrations are required to solve the current UI disconnect. The existing `preferences` JSONB column in `user_settings` is perfectly suited to store all UI-specific settings under a `notifications` sub-object.

---

## 9. Recommendations & Priority Matrix

* **P0 — API/UI Integration (Broken):**
  * Update backend `updateNotifications.ts` to merge the frontend's nested `notifications` payload directly into the `preferences` JSONB column.
  * Correct frontend time bindings (`notif_quiet_start` / `notif_quiet_end`) to be nested under `notifications` or properly whitelisted on the backend.
* **P1 — Browser Permissions & Local Alerts (Missing Core):**
  * Add browser Notification API support. Trigger permission requests and dispatch local browser notifications when exercise timers fire.
* **P2 — Sound Selection & Test Trigger (UX Improvement):**
  * Hook up the "Test notification" buttons to send mock alerts.
* **P3 — Wearables & Transactional Mail (Future):**
  * Integrate third-party email APIs and OAuth flows for Apple Watch / Fitbit tracking.
