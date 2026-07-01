# 05 — Schedule Flow

## Purpose

The Schedule page (`/schedule`) allows users to configure **when** they take breaks during the workday. It manages two things:
1. **Schedule Settings** — working hours, break frequency, notification preferences
2. **Session Management** — viewing and managing individual scheduled sessions

---

## How Data Loads

The `useScheduleSettings` hook calls:

```
GET /api/schedule/settings   → Load current schedule configuration
```

**Table read:** `user_settings`

If no settings have been saved yet, the API returns these defaults:
```json
{
  "work_start": "09:00",
  "work_end": "18:00",
  "break_interval_min": 45,
  "break_duration_min": 5,
  "notif_ex": true,
  "notif_pos": true,
  "notif_hyd": true,
  "notif_eye": true,
  "notif_eod": true,
  "notif_morn": false,
  "notif_hrv": false,
  "preferences": {
    "active_days": ["Mon","Tue","Wed","Thu","Fri"],
    "sound_mode": "on",
    "volume": 60,
    "theme": "chime",
    "voice": false,
    "allow_snooze": true,
    "snooze_min": 5,
    "snooze_max": 2
  }
}
```

---

## Schedule Settings Controls

| Setting | Type | Saved To | Effect |
|---|---|---|---|
| Work Start Time | Time picker | `user_settings.work_start` | Sets when breaks begin |
| Work End Time | Time picker | `user_settings.work_end` | Sets when breaks stop |
| Break Interval | Slider (10–120 min) | `user_settings.break_interval_min` | How often breaks are scheduled |
| Break Duration | Slider (1–30 min) | `user_settings.break_duration_min` | How long each break is |
| Active Days | Day toggle buttons | `user_settings.preferences.active_days` | Which days breaks are scheduled |
| Exercise Notifications | Toggle | `user_settings.preferences.notif_ex` | Notify when a break is due |
| Posture Notifications | Toggle | `user_settings.preferences.notif_pos` | Posture reminder alerts |
| Hydration Notifications | Toggle | `user_settings.preferences.notif_hyd` | Water reminder alerts |
| Eye Break Notifications | Toggle | `user_settings.preferences.notif_eye` | 20-20-20 eye break reminders |
| End-of-Day Summary | Toggle | `user_settings.preferences.notif_eod` | Daily completion summary |
| Morning Check-in | Toggle | `user_settings.preferences.notif_morn` | Morning readiness check |
| Sound Mode | Select | `user_settings.preferences.sound_mode` | on / off / vibrate |
| Allow Snooze | Toggle | `user_settings.preferences.allow_snooze` | Let user snooze a reminder |

---

## Saving Settings

**Button:** "Save Schedule" (or auto-save on change)

**API Called:** `PATCH /api/schedule/settings`

**Request body example:**
```json
{
  "work_start": "08:30",
  "work_end": "17:30",
  "break_interval_min": 60,
  "break_duration_min": 10,
  "preferences": {
    "active_days": ["Mon","Tue","Wed","Thu","Fri","Sat"],
    "notif_ex": true
  }
}
```

**Validation rules:**
- `work_end` must be later than `work_start`
- `break_interval_min` must be between 10 and 120
- `break_duration_min` must be between 1 and 30
- Both times must be in `HH:mm` format

**Table written:** `user_settings` (upserted on conflict)

**UI Update:** Settings form refreshes with saved values; success toast shown.

---

## Session Management (Scheduled Breaks List)

**API Called:** `GET /api/schedule/sessions`

Shows the user's upcoming and past sessions with options to:

| Button | API | Table | Effect |
|---|---|---|---|
| **Edit session** | `PATCH /api/schedule/sessions/{id}` | `scheduled_sessions` | Update time/title/notes |
| **Delete session** | `DELETE /api/schedule/sessions/{id}` | `scheduled_sessions` | Remove session |

---

## How `next_session` Gets Populated on the Dashboard

> This is the most important flow to understand.

**The Schedule page settings do NOT automatically create session rows.** A session row must exist in `scheduled_sessions` before it can appear on the dashboard.

**The flow is:**
```
1. User saves schedule settings → user_settings updated
2. (Missing pipeline) A scheduler/system creates session rows for the day
   → Writes to scheduled_sessions
3. Dashboard reads scheduled_sessions for today
4. next_session = first row where status='scheduled'
```

**Current state:** Step 2 is not yet automated. Sessions must be manually inserted into `scheduled_sessions`.

---

## Notification System

Notifications are configured in `user_settings.preferences` and control which types of push/in-app alerts the user receives:

| Notification Key | What It Does |
|---|---|
| `notif_ex` | Alert when a movement break is due |
| `notif_pos` | Posture check reminder |
| `notif_hyd` | "Drink water" reminder |
| `notif_eye` | 20-20-20 eye break (look 20 feet away for 20 sec every 20 min) |
| `notif_eod` | End-of-day summary of breaks completed |
| `notif_morn` | Morning readiness check-in |

Completing a hydration notification → contributes to Hydration badges  
Completing an eye break → contributes to Eye Care badges

---

## Tables Used

| Table | Purpose |
|---|---|
| `user_settings` | Work hours, break frequency, notification flags |
| `scheduled_sessions` | Individual break instances (read, update, delete) |

---

## Example Scenario

**User sets up their schedule:**

1. Open Schedule page
2. Set work hours 9:00–18:00
3. Set break every 45 minutes for 10 minutes
4. Enable all notification types
5. Select Mon–Fri as active days
6. Click Save
7. → `PATCH /api/schedule/settings` called
8. → `user_settings` row upserted
9. → "Schedule Master" badge potentially awarded (if first time)
10. → Schedule settings saved; dashboard will use these preferences
