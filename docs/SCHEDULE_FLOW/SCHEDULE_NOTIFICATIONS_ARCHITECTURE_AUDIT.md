# MicroMove — Schedule & Notifications Module
# Complete Engineering Architecture Audit & Analysis Report

**Audit date:** 2026-08-10  
**Scope:** `/schedule` page — UI → React → API → Backend → Supabase → PostgreSQL → Auth → Notification Engine  
**Target Page:** `src/pages/Schedule/Schedule.tsx`  
**Core Engine:** `micromove-api/src/services/scheduler.ts`  

---

## 1. Executive Summary

The Schedule & Notifications page is a **visually complete, functionally partial** control center module.

What is genuinely production-real:
- Settings persistence round-trip (UI $\rightarrow$ TanStack Query $\rightarrow$ Express API $\rightarrow$ Supabase `user_settings` upsert with RLS-scoped client).
- Centralized schedule generator engine (`scheduler.ts`) powering Today's Schedule timeline, Next Break hero cards, and exercise matching.
- Supabase schema support for multi-device registries, notification logging, and calendar caching.

What is fake or broken behind the UI:
- `scheduler.ts` ignores `active_days` (generates schedules 7 days/week).
- No Web Worker or background service fires in-browser break reminders when due.
- Misleading Calendar Sync UI (*"Syncs with Google Calendar / Outlook"*) without active OAuth sync flow.
- Notification toggles (`notif_eye`, `notif_pos`, `notif_morn`) are saved to JSONB but ignored during slot generation.
- Hardcoded 11:00–12:00 DND block on visual timeline.

---

## 2. Page Purpose & User Flow

### 2.1 Main Function
The Schedule page is MicroMove’s **notification control center and timeline manager**. Its primary job is to let desk workers configure when wellness breaks happen throughout their workday, how frequent they are, and how break reminders behave across devices.

### 2.2 User Problem Solved
Desk workers frequently suffer from prolonged sitting, computer vision syndrome (eye strain), and posture degeneration because back-to-back work causes them to forget regular movement breaks. The Schedule page solves this by establishing a personalized, automated, non-intrusive reminder cadence tailored to their exact working hours and preferences.

### 2.3 MicroMove MVP Fit
The Schedule page defines the input parameters for the core MVP gamification loop:
$$\text{Reminder Alert} \longrightarrow \text{Guided Exercise} \longrightarrow \text{Complete Session} \longrightarrow \text{Log Progress} \longrightarrow \text{Increment Streak} \longrightarrow \text{Award Badge / XP}$$

It does **not** generate schedules locally; instead, it persists settings (`work_start`, `work_end`, `break_interval_min`, `preferences`) into Supabase `user_settings`. These parameters are consumed by `micromove-api/src/services/scheduler.ts` (`generateDailySchedule()`), which acts as the single source of truth for daily schedule generation across the platform.

---

## 3. Current Feature Matrix & Implementation Status

| Feature | Status | Evidence | Severity / Notes |
|---|---|---|---|
| Work hours (start/end) persistence | **Implemented** | `Schedule.tsx:869-930`, `schedule.ts:327-455` | ✅ Fully data-backed |
| Active days selection | **Partially Implemented** | Saved in `preferences.active_days` JSONB, ignored by `scheduler.ts` | 🔴 High — generates weekend schedules |
| Break interval slider & presets | **Implemented (persist)** | `Schedule.tsx:349-621`, `useScheduleSettings.ts` | ✅ Fully saved |
| Custom interval chip | **Broken (Cosmetic Only)** | Preset chip missing `onClick` handler | 🟡 Medium |
| Snooze (enable/max/delay) | **Persisted, Not Connected** | Saved in `preferences` JSONB; zero reads in break overlays | 🟡 Medium |
| Notification type toggles (7 types) | **Persisted, Partially Connected** | `notif_*` flags saved; `scheduler.ts` only checks exercise pool | 🔴 High |
| Morning prompt / EOD summary | **Missing (UI toggle only)** | Toggles persist, no background cron or engine code | 🟡 Medium |
| DND — Google Calendar | **Coming Soon UI (Default OFF)** | `Schedule.tsx:1367-1374`; toggle displays Coming Soon modal alert on interaction | 🔴 High (UI label misleading) |
| DND — active typing / focus mode | **Mocked** | Saved in JSONB, no detection code | 🟡 Medium |
| Display & sound controls | **Persisted, Not Connected** | `notif_style`, `sound_mode`, `volume` saved; no Audio API triggers | 🟡 Medium |
| Today's Schedule timeline | **Data-Driven (w/ 14-item cap)** | Driven by `useDashboard()`, capped at `.slice(0, 14)` | 🟡 Medium |
| Duplicate stat cards | **UX Bug** | `EXERCISES` and `BREAKS` cards mirror same `breaks_today` value | 🟢 Low |

---

## 4. Database / Supabase Schema Audit

### 4.1 Exhaustive Table Audit (16 Tables)

| Table Name | Primary Keys & Foreign Keys | Main Columns & Schema | Schedule System Connection | Usage Status |
|---|---|---|---|---|
| `user_settings` | `id` (PK $\rightarrow$ `profiles.id`) | `work_start`, `work_end`, `break_interval_min`, `break_duration_min`, `preferences` (JSONB) | Primary settings store for Schedule page | **Directly Used (GET/PATCH)** |
| `scheduled_sessions` | `id` (PK), `user_id` ($\rightarrow$ `profiles.id`) | `title`, `scheduled_at`, `duration_min`, `status`, `completed_at`, `metadata` | Stores break slots created & completed | **Directly Used (via scheduler.ts)** |
| `user_onboarding` | `id` (PK $\rightarrow$ `profiles.id`) | `fitness_level`, `primary_goals`, `breaks_per_day` | Read by `scheduler.ts` to filter exercise difficulty | **Indirectly Used** |
| `profiles` | `id` (PK $\rightarrow$ `auth.users.id`) | `display_name`, `timezone`, `profile_public` | Timezone synced on every schedule settings save | **Indirectly Used** |
| `notification_preferences` | `user_id` (PK $\rightarrow$ `profiles.id`) | `push_breaks`, `push_streaks`, `quiet_hours_enabled` | Legacy push table | ❌ **Orphaned (Not Used)** |
| `calendar_events_cache` | `id` (PK), `user_id` ($\rightarrow$ `profiles.id`) | `provider`, `external_event_id`, `start_time`, `end_time` | Stores cached meeting times for DND | ❌ **Unused (No Sync Engine)** |
| `user_devices` | `id` (PK), `user_id` ($\rightarrow$ `profiles.id`) | `token`, `platform`, `created_at` | Push notification device registry | ❌ **Unused (No Push Engine)** |
| `notifications` | `id` (PK), `user_id` ($\rightarrow$ `profiles.id`) | `title`, `message`, `type`, `is_read` | In-app notification log | ❌ **Indirectly Used** |
| `user_integrations` | `id` (PK), `user_id` ($\rightarrow$ `profiles.id`) | `provider_name`, `is_connected`, `scopes` | OAuth connection registry | ❌ **Unused** |
| `integration_credentials` | `id` (PK), `user_id` ($\rightarrow$ `profiles.id`) | `access_token`, `refresh_token`, `expires_at` | Encrypted OAuth tokens | ❌ **Unused** |
| `focus_sessions` | `id` (PK), `user_id` ($\rightarrow$ `profiles.id`) | `duration_mins`, `breaks_completed`, `focus_score` | Deep focus work sessions | ❌ **Unused** |
| `session_exercises` | `id` (PK), `session_id` ($\rightarrow$ `scheduled_sessions.id`) | `exercise_id`, `sort_order`, `duration_sec` | Links break sessions to exercise library | **Indirectly Used** |
| `recurrence_rules` | `id` (PK) | `freq`, `interval_val`, `days_of_week`, `rrule_raw` | iCal recurrence patterns | ❌ **Unused** |
| `progress_logs` | `id` (PK), `user_id` ($\rightarrow$ `profiles.id`) | `metric_type`, `value_numeric`, `logged_at` | Analytics event log | ❌ **Unused by Schedule** |
| `hydration_goals` | `id` (PK $\rightarrow$ `profiles.id`) | `daily_target_ml`, `glass_size_ml` | Water intake goals | ❌ **Unused by Schedule** |
| `hydration_logs` | `id` (PK), `user_id` ($\rightarrow$ `profiles.id`) | `amount_ml`, `logged_at` | Water intake logs | **Indirectly Used (in scheduler.ts)** |

---

## 5. API Endpoints

- `GET /api/schedule/settings` — Returns user work hours, break intervals, and `preferences` JSONB.
- `PATCH /api/schedule/settings` — Updates `user_settings` and syncs `profiles.timezone`.
- `GET /api/schedule/today` — Invokes `generateDailySchedule()` for today's slots.
- `GET /api/dashboard` — Returns `today_schedule` and stats in a single round-trip.

---

## 6. Development Roadmap & Phased Implementation

```
Phase 1: Critical Business Logic Fixes (MVP)
   ├── Enforce active_days in scheduler.ts
   ├── Remove misleading Calendar Sync label
   ├── Add Skeleton Loading & Error Retry UI
   ├── Align DB break_interval_min default (60 -> 45)
   └── Add Post-Save Toast Feedback

Phase 2: Reliability & Reminder Delivery
   ├── Wire notification toggles (notif_*) into scheduler.ts
   ├── Implement Web Worker break reminder timer
   ├── Implement Manual DND block with expiry timestamp
   ├── Add Snooze tracking endpoint (POST /api/schedule/sessions/:id/snooze)
   ├── Make lunch break window user-configurable
   └── Fix RLS policy roles (public -> authenticated)

Phase 3: Premium Web Features
   ├── Google Calendar / Outlook OAuth Integration
   ├── Web Push Notification Delivery (FCM / APNs)
   ├── Voice Coaching & Screen Dimming Overlays
   ├── AI-driven Schedule Adaptation
   └── Real-time Cross-Device Sync

Phase 4: Mobile Application (React Native / Expo)
   ├── Native Push Notifications & Haptic Patterns
   ├── iOS Focus Mode & Android DND Sync
   ├── Apple HealthKit & Google Fit Integration
   └── Home Screen Widgets & Apple Watch Complications
```

---

## 7. Cross-Page Impact Summary

Modifying `scheduler.ts` or `user_settings` impacts **6 key areas** across the codebase:

1. **Dashboard Page (`/dashboard`)**: Updates Next Break hero card countdown and Today's Schedule timeline.
2. **Exercise Library (`/exercises`)**: Controls "Up Next" badges on exercise cards.
3. **Exercise Player (`/exercise/:id/start`)**: Determines `nextSlot` navigation after exercise completion.
4. **App Header (`AppLayout.tsx`)**: Controls top bar `"Next Break in XXm"` timer pill.
5. **Teams Break Toast (`TeamsBreakToast.tsx`)**: Controls timing for pre-break toast alerts.
6. **Backend Push Worker (`reminderScheduler.ts`)**: Controls background push notification dispatching.
