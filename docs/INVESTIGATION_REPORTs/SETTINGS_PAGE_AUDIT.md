# Settings Page Audit & Gap Analysis

**Page:** `/settings`  
**API Prefix:** `/api/settings`  
**Target User for Validation:** `99b0e0d6-30b5-44fa-8ab8-0e7c749ce9a4`  
**Status:** Completed Investigation  

---

## Current Architecture

The Settings module is split across three layers:
1. **Frontend:** The settings dashboard `/settings` is implemented in [Settings.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/Settings/Settings.tsx). It uses the custom hook [useSettings.ts](file:///Users/sumit/Documents/Posture/Test/src/hooks/useSettings.ts) which wraps **TanStack Query** (`useQuery` and `useMutation`) for API calls. State is managed via local working state (`local`) cloned from the query cache, and changes are tracked in a `dirtyMap` to show a floating save bar.
2. **Backend API:** An Express router registered at `/api/settings` and defined in [index.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/index.ts). It splits requests into sub-routes (e.g., `/profile`, `/notifications`, `/schedule`) which validate inputs using `express-validator` and execute database queries via a Supabase JS client.
3. **Database (Supabase):** Stored primarily in two Postgres tables: `public.profiles` (storing core account info like display name, plan, and timezone) and `public.user_settings` (storing app settings, custom preferences JSONB, work hours, and visual options).

```mermaid
graph TD
    UI[Settings Page UI] -->|Local Changes| LocalState[useSettings State]
    LocalState -->|Save Section| ReactQuery[TanStack Query Mutation]
    ReactQuery -->|PATCH /api/settings/*| Express[Express API Router]
    Express -->|Supabase Client| Postgres[(Supabase Postgres)]
    Postgres -->|RLS / CASCADE| Tables[profiles & user_settings]
```

---

## Settings Inventory

| Section | UI Exists? | API Exists? | DB Storage? | Logic Exists? | Complete? | User Impact |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Profile & Account** | Yes | Yes | Yes | Yes | **Partial** | Updates display name and timezone, but other fields are ignored. |
| **Notifications** | Yes | Yes | Yes | No | **No** | None. All payload keys mismatch, saving is ignored. |
| **Schedule & Breaks** | Yes | Yes | Yes | No | **No** | None. Payload mismatches prevent saving break frequency/duration. |
| **Exercise Preferences**| Yes | Yes | Yes | No | **No** | None. Key name and structure mismatches result in ignored updates. |
| **Appearance** | Yes | Yes | Yes | No | **No** | Theme updates but light mode styling is missing; accent/font-size fail to save. |
| **Accessibility** | Yes | Yes | Yes | No | **No** | Motion/contrast settings save to DB but are never read or applied in the app. |
| **Integrations** | Yes | No | No | No | **No** | None. Saves call non-existent endpoint (returns 404). |
| **Security** | Yes | No | No | No | **No** | None. Saves call non-existent endpoint (returns 404). |
| **Privacy & Data** | Yes | Yes | Yes | No | **No** | Almost all features are cosmetic; delete account crashes on password. |

---

## Database Mapping

The audit of Supabase Postgres tables reveals the following schema definitions for user metadata and settings:

### 1. `public.profiles`
Stores core user information. Integrates with `auth.users` via a foreign key constraint.
* **Columns:**
  * `id` (`uuid`, Primary Key): References `auth.users.id`.
  * `username` (`text`, unique, nullable): Unique identifier.
  * `display_name` (`text`): Displayed name.
  * `avatar_url` (`text`, nullable): URL to avatar image.
  * `bio` (`text`, nullable): User biography.
  * `role` (`user_role`, Enum: `user`, `coach`, `admin`): User role.
  * `plan` (`text`, default: `'free'`): Subscription plan (`free`, `basic`, `basic_plus`, `pro`).
  * `is_active` (`boolean`): Active status.
  * `timezone` (`text`, nullable): Preferred timezone.
  * `locale` (`text`, nullable): Preferred language locale.
* **Usage:**
  * **Frontend:** Read via `useAuthStore` to display greeting, avatar, and active plan. Timezone is read by Settings.
  * **Backend:** Used by `/api/auth/me` and `/api/settings/profile`.

### 2. `public.user_settings`
Stores customized configurations for break timings, notification triggers, and visual options.
* **Columns:**
  * `id` (`uuid`, Primary Key): References `public.profiles.id` with `ON DELETE CASCADE`.
  * `notif_breaks` (`boolean`, default: `true`): Toggle break notifications.
  * `notif_reminders` (`boolean`, default: `true`): Toggle general reminder notifications.
  * `notif_achievements` (`boolean`, default: `true`): Toggle achievement celebrations.
  * `notif_coach_msgs` (`boolean`, default: `true`): Toggle messaging alerts.
  * `notif_quiet_start` (`time`, nullable): Time at which notifications pause.
  * `notif_quiet_end` (`time`, nullable): Time at which notifications resume.
  * `work_start` (`time`, nullable): Daily start time of work hours.
  * `work_end` (`time`, nullable): Daily end time of work hours.
  * `break_interval_min` (`integer`, default: `60`): Frequency of breaks in minutes.
  * `break_duration_min` (`integer`, default: `5`): Length of breaks in minutes.
  * `theme` (`text`, default: `'dark'`): App stylesheet theme.
  * `accent_color` (`text`, default: `'#C8F135'`): Hex highlight color.
  * `font_size` (`text`, default: `'medium'`): Font scaling size (`sm`, `md`, `lg`).
  * `reduce_motion` (`boolean`, default: `false`): UI transition flag.
  * `high_contrast` (`boolean`, default: `false`): High contrast stylesheet flag.
  * `analytics_enabled` (`boolean`, default: `true`): Usage tracking toggle.
  * `profile_public` (`boolean`, default: `false`): Visibility on public leaderboards.
  * `preferences` (`jsonb`, default: `'{}'`): Flexible JSON block for custom/dynamic settings.
* **Usage:**
  * **Frontend:** Read in `/settings` load state.
  * **Backend:** Queried when generating schedules in `/api/schedule` and updated in settings sub-routes.

---

## API Mapping

The following table maps user interactions on the `/settings` screen to the actual API requests, payloads, database updates, and UI updates:

| User Action | API Endpoint called | Request Payload | Response Payload | DB Table & Columns | Frontend State Sync |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Edit Profile Info** | `PATCH /api/settings/profile` | `{ display_name, timezone, ... }` | `{ display_name, timezone, ... }` | `profiles` (`display_name`, `timezone`) | TanStack Query cache `['settings']` updated. **Gaps:** `useAuthStore` does not update (sidebar stays stale). `first_name`, `last_name`, `role`, `department`, `phone` are silently ignored. |
| **Save Notifications** | `PATCH /api/settings/notifications` | `{ sound_alerts, desktop_banner, posture_check, ... }` | `{ id, ... }` | `user_settings` (none updated) | Cache updated but database values are untouched because frontend payload keys do not match whitelisted parameters. |
| **Save Work Schedule** | `PATCH /api/settings/schedule` | `{ interval, work_start, work_end, ... }` | `{ id, ... }` | `user_settings` (`work_start`, `work_end`) | Updates `work_start` and `work_end`. **Gap:** Break interval/duration cannot be updated because of key type mismatches (frontend sends string `interval` and `break_duration_sec`). |
| **Save Exercises** | `PATCH /api/settings/exercise-preferences` | `{ categories, difficulty, pain_areas, ... }` | `{ preferences: { ... } }` | `user_settings` (none updated) | Cache updated but preferences are NOT saved to DB due to name mismatches (e.g., `categories` vs `preferred_categories`). |
| **Save Appearance** | `PATCH /api/settings/appearance` | `{ theme, accent, ... }` | `{ preferences: { theme } }` | `user_settings` (`preferences.theme`) | Theme updates in database `preferences`. **Gaps:** `accent` and `font_size` are ignored. Changes do not update app stylesheet. |
| **Save Accessibility** | `PATCH /api/settings/accessibility` | `{ reduce_motion, high_contrast, ... }` | `{ preferences: { reduce_motion, high_contrast } }` | `user_settings` (`preferences`) | `reduce_motion` and `high_contrast` are successfully updated in DB. **Gap:** Changes do not affect app behavior. |
| **Toggle Integrations** | `PATCH /api/settings/integrations` | `{ connections: [...] }` | `404 Not Found` | None | **Broken:** Endpoint does not exist in backend. |
| **Update Password** | `PATCH /api/settings/security` | `{ current_password, new_password }` | `404 Not Found` | None | **Broken:** Endpoint does not exist in backend. |
| **Toggle Privacy Option** | `PATCH /api/settings/privacy` | `{ usage_analytics, team_visibility }` | `{ ... }` | None (or Database Error) | **Broken:** Keys mismatch (`analytics_enabled`, `profile_public`). If keys matched, backend attempts to update `profile_public` on the `profiles` table which lacks this column, causing a Postgres error. |
| **Delete Account** | `DELETE /api/settings/account` | `{ confirmation: "DELETE MY ACCOUNT", password: "" }` | `400 Bad Request` | None | **Broken:** The confirmation modal lacks a password input. Frontend sends an empty string, which fails password validation. |

---

## Frontend Data Binding

The data-binding architecture in the frontend is plagued by structural mismatches between the states handled by the React components and the schemas expected by the Express API. 

### 1. The `useSettings` State Hook
The `useSettings.ts` hook retrieves settings via TanStack Query and duplicates them into a mutable local copy:
```typescript
const [local, setLocal] = useState<any>(null);
```
When user inputs change, they call:
```typescript
updateField(section, path, value);
```
Which splits the path (e.g. `notifications.sound_alerts`) and nests it inside `local.notifications`.
When saving a section, the hook extracts only the sub-object matching the section name:
```typescript
const payload = local[section] || {};
saveMutation.mutate({ section, payload });
```
This design isolates sections, but leads to critical data loss because several fields are edited at the wrong nesting levels or have mismatched keys.

### 2. Quiet Hours Binding Gap
In the UI, quiet hours are updated as:
```typescript
updateField('notifications', 'notif_quiet_start', e.target.value)
```
Because the path lacks a dot, it gets stored at the top level of the settings state (`local.notif_quiet_start`) instead of inside the `notifications` sub-object (`local.notifications.notif_quiet_start`). As a result, when `saveSection('notifications')` is called, `payload` is `local.notifications`, and the values for `notif_quiet_start` and `notif_quiet_end` are **omitted from the request payload** entirely.

### 3. Schedule Binding Gap
In the schedule tab, the break interval is represented as a string selection (`'20 min'`, `'30 min'`, etc.) and stored under `local.schedule.interval`. The break duration is represented in seconds (e.g. `90`) and stored at the top level `local.break_duration_sec`. 
The backend expects integer values in minutes (`break_interval_min` and `break_duration_min`). Because the frontend does not map or convert these values, the payload sent contains `{ interval: "45 min" }` and is completely ignored by the backend.

---

## Backend Logic

The backend uses a strict whitelisting model designed to prevent mass-assignment vulnerabilities. However, because the whitelisted properties do not match the keys sent by the frontend, the backend silently ignores updates.

### 1. Whitelisting and Silent Ignores
In [updateNotifications.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/updateNotifications.ts), the backend validates and updates:
```typescript
const {
  notif_breaks, notif_reminders, notif_achievements,
  notif_coach_msgs, notif_quiet_start, notif_quiet_end,
} = req.body;
```
If the frontend sends `{ sound_alerts: true, posture_check: true }`, these keys are omitted from the whitelisted `updates` map. The endpoint then returns a successful response without modifying anything in the database.

### 2. Postgres Schema Errors
In [updatePrivacy.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/updatePrivacy.ts), the backend contains logic to update `profile_public`:
```typescript
if (profile_public !== undefined) {
   tasks.push(
     userClient.from('profiles').update({ profile_public }).eq('id', userId)
   );
}
```
However, `profile_public` is a column on the `user_settings` table, not the `profiles` table. If the frontend ever sent `profile_public: true`, this SQL update would fail with a Postgres error:
> `column "profile_public" of relation "profiles" does not exist`

### 3. Account Deletion and Cascade Logic
The backend deletion endpoint in [deleteAccount.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/deleteAccount.ts) validates that a password is provided and matches the user's password using:
```typescript
const { error: signInErr } = await supabaseAnon.auth.signInWithPassword({ email, password });
```
If verification passes, it calls `supabaseAdmin.auth.admin.deleteUser(userId)` using service role privileges. 
In Supabase, foreign keys on all settings-related tables are configured with `ON DELETE CASCADE` referencing the profile ID (which references the auth user ID). Therefore, when the auth user is deleted, Postgres automatically cleans up and deletes the user's settings, streakes, pain logs, and badges.

---

## Missing Features

Compared against a production-ready wellness SaaS, the settings page is missing critical components:

### Critical Missing
* **Functional Password and Email Changes:** The Security screen is currently 100% cosmetic, and saves return 404. There is no route in the API to change passwords or emails.
* **Correct Payload Mappings:** Bindings for notifications, break schedules, and exercise categories must be rewritten to match backend keys and value types (e.g. converting seconds to minutes).
* **Password Verification for Deletion:** The UI delete confirmation modal must include a password input field to pass validation on the backend.

### Recommended
* **Active Session Management:** The active sessions card is hardcoded (macbook and iPhone 15). Revoking a session must call `supabase.auth.admin.signOut()` or target custom session trackers.
* **Visual Mode Application:** The theme toggle must write class configurations to the DOM (like `document.documentElement.classList.add('light-theme')`), and a light-theme stylesheet must be implemented.
* **Global Store Sync:** Saving a profile display name must trigger an update event on the global Zustand `useAuthStore` so that the layout re-renders the name instantly.

### Future Roadmap
* **Wearable Integration Handlers:** Apple Health, Garmin, and Fitbit integrations require Oauth2 redirect routes and webhooks to synchronize wearable metrics with the dashboard.
* **Data Export Compilation:** The "Export Data" button should trigger an asynchronous job that compiles the user's histories into a downloadable ZIP containing CSV and JSON files.

---

## UI/UX Gaps
* **Cosmetic Photo Upload:** The profile photo card shows buttons for "Upload Photo" and "Remove" but clicking them displays generic toasts. No image uploads to Supabase storage bucket are implemented.
* **No Validation Errors Display:** If the user updates their profile timezone and the save fails, or if a password change is attempted, the Settings page displays a generic "Settings saved successfully" toast because the frontend save function displays success toasts unconditionally:
  ```typescript
  const handleSave = () => { 
    if (activeSection) saveSection(activeSection);
    showToast('✓ Settings saved successfully'); 
  };
  ```
  It does not wait for the mutation to finish or catch errors!
* **Empty Form Inputs:** Profiles have fields in the backend for Username, Bio, and Locale, but the UI has no inputs for them, preventing users from filling them in.

---

## Security Gaps
* **Integrations & Security 404 Endpoint Exposure:** The frontend attempts to patch to `/api/settings/integrations` and `/api/settings/security` which do not exist, exposing standard 404 stack traces or routers to clients.
* **Lack of Re-Authentication for Email Changes:** If email editing is enabled, it must require the current password to prevent session takeover if a device is left unattended.

---

## Privacy Gaps
* **Cosmetic Privacy Options:** All tracking/AI switches in the privacy section are cosmetic. The user's choices are never saved, and even if they were, there is no logic in the application that checks `user_settings.analytics_enabled` before logging telemetry or loading charts.

---

## Recommended Improvements
1. **Unify Settings Payloads:** Align the frontend settings state keys directly with the DB columns in `user_settings` and `profiles`. Avoid separate nested objects if the backend expects a flat structure.
2. **Implement Password Input in Delete Account:** Update the confirmation modal in `Settings.tsx` to display a password input field when the action is `delete`. Bind it to the mutation request.
3. **Connect State to DOM:** Write a theme-listener script that reads `user_settings.theme` on load and applies it, and create a CSS design system for light-mode styling.
4. **Synchronize Store on Save:** Inside `useSettings.ts`, trigger a reload of the auth session or update the Zustand store directly when a profile update succeeds:
   ```typescript
   onSuccess: (data, variables) => {
     if (variables.section === 'profile') {
       useAuthStore.getState().setUser({
         ...useAuthStore.getState().user!,
         display_name: data.display_name,
       });
     }
   }
   ```

---

## Production Readiness Score

### **Readiness Score:** `15%`

#### **Justification:**
While the Settings page looks premium and visually complete (earning a high aesthetic score), the underlying data plumbing is **highly dysfunctional**. 
* Out of 9 configuration sections, only **two features actually work** (updating a user's `display_name` and `timezone` in `profiles`, and saving `reduce_motion`/`high_contrast` to the DB - though the latter does nothing in the UI).
* 4 sections fail to save because of frontend/backend key mismatches (Notifications, Schedule, Exercises, Privacy).
* 2 sections return `404 Not Found` errors when attempting to save (Integrations, Security).
* Account deletion crashes due to a lack of password input fields.
* Settings changes (like theme and accessibility) do not affect any application behavior.

The module is currently a visual prototype and is not ready for a production release.
