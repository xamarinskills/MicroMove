# Settings Page Architecture & Gap Audit

**Target URL:** `http://localhost:5173/settings`  
**API Endpoint Directory:** `micromove-api/src/routes/settings/`  
**Database Scheme Project:** `yibuufuvvxdlltagsaex`  
**Audit Mode:** Analysis Only (No mutations/deployments)  

---

## 1. Current Settings Architecture

The Settings subsystem operates as a decoupled module with the following boundaries:

```
[React Page: Settings.tsx] 
       │ (State duplication & dirty tracking)
       ▼
[React Hook: useSettings.ts]
       │ (TanStack Query: GET /api/settings & PATCH /api/settings/:section)
       ▼
[Express API: micromove-api]
       │ (Input validation via express-validator & Whitelisted sanitization)
       ▼
[Postgres Database: Supabase] (profiles & user_settings tables)
```

*   **Frontend State Lifecycle:** Settings data is fetched via `useSettings` and deep-cloned into a local React state `local` for editing. Changes to inputs update individual paths (e.g., `local.notifications.sound_alerts`). When the user clicks "Save Changes" on a section, only the sub-object corresponding to the active tab (e.g., `local.notifications`) is sent to the backend as the request body.
*   **Backend Validation & Storage:** The backend whitelists parameters to block mass-assignment, then performs database updates. User profile details are stored in `profiles`, while app settings are stored in `user_settings` as columns or as key-value pairs inside a `preferences` JSONB column.

---

## 2. UI Audit

An evaluation of the `/settings` screen UI identifies several structural and cosmetic issues:

*   **Layout & Grid:** The layout uses a side-by-side vertical navigation bar and scrollable content panel. While visually clean, the layout lacks a mechanism to scroll directly to sections on hash routes or handle deep linking.
*   **Information Hierarchy:** The hierarchy is logically categorized under *Preferences*, *Personalisation*, and *System*. However, critical account security controls (like password changing) are grouped under *System > Security* as a sub-item of third-party integrations, reducing their discoverability.
*   **Mobile Responsiveness:** The two-column grid collapses on narrow screens, but sidebar navigation items lack sticky indicators, forcing mobile users to scroll back up to switch categories.
*   **Visual Inconsistencies:**
    *   **Initials Generation Mismatch:** In [Settings.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/Settings/Settings.tsx#L65), initials are generated using a `.substring(0, 2)` operation with `AK` as a fallback, while in [AppLayout.tsx](file:///Users/sumit/Documents/Posture/Test/src/components/AppLayout.tsx#L47), the layout sidebar uses `.slice(0, 2)` with `U` as a fallback.
    *   **Plan Badge Styles:** The plan-card uses custom badges (`PRO ✦`, `BASIC+ ✦`, `BASIC ✦`, `FREE`) which do not match the global badge styles in the layout or dashboard sidebar.
*   **Empty and State Indicators:**
    *   **Loading State:** Replaces the entire page with a plain text string `Loading settings...` which disrupts the layout skeleton and visual design.
    *   **Error State:** No visual error boundary or state exists. If fetching fails, the page remains blank or stuck in the loading phase.
    *   **Validation Gaps:** Frontend inputs lack native pattern validation (e.g. timezone select, phone input). If backend validation fails, the UI shows a generic toast and fails silently without pointing out the invalid fields.

---

## 3. UX Audit

*   **Floating Save Bar:** The floating bar at the bottom correctly tracks unsaved changes using `dirtyMap` and prompts the user to save or discard. This is a strong UX design pattern.
*   **Cosmetic Action Buttons:** Multiple primary buttons are non-functional and only present mock toast alerts:
    *   *Upload Photo / Remove* (Profile)
    *   *Manage Plan / View Invoice* (Billing)
    *   *Connect* (Integrations: Calendar, Outlook, Slack, Apple Watch, Fitbit, Garmin)
    *   *Revoke / Sign Out All* (Active Sessions)
    *   *Export Data / Download Report / View Policy* (Data & Privacy)
    *   *Reset All Progress* (Danger Zone)
*   **Stale Header Sync:** Saving a new `display_name` successfully updates the database but **fails to synchronize with the global layout header** ("Good evening, Sumit Sisodia 👋"). The sidebar and topbar remain stale because they read from the Zustand `useAuthStore` which is never re-hydrated or updated on settings saves.

---

## 4. API Audit

| Endpoint | Exists in Backend? | Called by Frontend? | Database Table | Status / Gaps |
| :--- | :---: | :---: | :--- | :--- |
| `GET /api/settings` | Yes | Yes | `user_settings` LEFT JOIN `profiles` | **Working.** Aggregates profile info and user settings. |
| `GET /api/auth/me` | Yes | Yes (on init) | `profiles` | **Working.** Synchronizes session auth store. |
| `PATCH /api/settings/profile` | Yes | Yes | `profiles` | **Partial.** Updates `display_name` and `timezone`. Ignores role, phone, and department. |
| `PATCH /api/settings/notifications` | Yes | Yes | `user_settings` | **Broken.** Key naming mismatch. None of the UI keys are whitelisted by the API. |
| `PATCH /api/settings/schedule` | Yes | Yes | `user_settings` | **Broken.** Interval and duration keys mismatch. Only work hours update. |
| `PATCH /api/settings/exercise-preferences`| Yes | Yes | `user_settings` | **Broken.** Key naming mismatch (`categories` vs `preferred_categories`). |
| `PATCH /api/settings/appearance` | Yes | Yes | `user_settings` | **Broken.** Saves `theme` in JSONB. Ignores `accent` and `font_size` keys. |
| `PATCH /api/settings/accessibility` | Yes | Yes | `user_settings` | **Partial.** Saves `reduce_motion` and `high_contrast` to JSONB. |
| `PATCH /api/settings/privacy` | Yes | Yes | `user_settings` | **Broken.** Mismatched keys. Backend crashes if `profile_public` is updated. |
| `DELETE /api/settings/account` | Yes | Yes | `auth.users` | **Broken.** Modal lacks password input; sends `""` which fails API validation. |
| `PATCH /api/settings/security` | **No** | Yes | None | **Broken.** Save returns `404 Not Found`. |
| `PATCH /api/settings/integrations` | **No** | Yes | None | **Broken.** Save returns `404 Not Found`. |

---

## 5. Database Audit

Settings data maps to the `profiles` and `user_settings` tables in Supabase Postgres:

| Table | Column | Used By (Frontend) | Used By (Backend API) | Schema Status |
| :--- | :--- | :--- | :--- | :--- |
| `profiles` | `display_name` | Profile Form / Sidebar | `/api/settings/profile` | Active |
| `profiles` | `timezone` | Timezone Dropdown | `/api/settings/profile` | Active |
| `profiles` | `plan` | Plan Card / Sidebar | `/api/auth/me` | Active |
| `profiles` | `role` | Role text display | `/api/auth/me` | Active |
| `user_settings` | `work_start` | Work starts input | `/api/settings/schedule` | Active |
| `user_settings` | `work_end` | Work ends input | `/api/settings/schedule` | Active |
| `user_settings` | `break_interval_min` | None | `/api/schedule` (schedules) | **Dead Column:** Never saved by frontend. |
| `user_settings` | `break_duration_min` | None | `/api/schedule` (schedules) | **Dead Column:** Never saved by frontend. |
| `user_settings` | `theme` | None | None | **Dead Column:** Theme saved inside JSONB preferences instead. |
| `user_settings` | `accent_color` | None | None | **Dead Column:** Accent is never saved due to key mismatch. |
| `user_settings` | `font_size` | None | None | **Dead Column:** Font size is never saved. |
| `user_settings` | `reduce_motion` | None | None | **Dead Column:** Saved inside JSONB preferences instead. |
| `user_settings` | `high_contrast` | None | None | **Dead Column:** Saved inside JSONB preferences instead. |
| `user_settings` | `analytics_enabled` | None | None | **Dead Column:** Mismatched key prevents save. |
| `user_settings` | `profile_public` | None | None | **Dead Column:** Mismatched key prevents save. |
| `user_settings` | `preferences` (jsonb) | Accessibility / Theme | `/api/settings/*` | Active (holds merged frontend preferences). |

### Unused & Dead Database Columns
Columns like `user_settings.theme`, `notif_breaks`, `reduce_motion`, and `high_contrast` are present as native table columns in PostgreSQL. However, the API endpoints write these values inside the `user_settings.preferences` JSONB column as merged fields, leaving the native columns empty or defaulted. 

---

## 6. Frontend Binding Audit

There is a systematic key-mapping gap between frontend state paths and backend parameters:

1.  **Nesting & Section Splitting:**
    The `useSettings` hook isolates sections using:
    ```typescript
    const payload = local[section] || {};
    ```
    This means if `updateField` saves a value outside `local[section]`, it is excluded from the mutation payload.
2.  **Quiet Hours Binding Error:**
    In [Settings.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/Settings/Settings.tsx#L321), quiet hours are bound via:
    ```typescript
    updateField('notifications', 'notif_quiet_start', e.target.value)
    ```
    Because the path contains no dots, the hook sets `local.notif_quiet_start` directly on the root state. Since the mutation payload for the notifications section only fetches `local.notifications`, the quiet hours values are completely excluded from the HTTP payload.
3.  **Visual Mismatches:**
    *   **Theme:** Saved inside `preferences.theme` instead of the root `theme` column.
    *   **Accent Color:** Sent as `accent` by the frontend, but the backend expects `accent_color`, causing it to be silently ignored.
    *   **Font Size:** Sent as a pixel integer (`14`) under `preferences.font_size` instead of the backend's expected string enum (`'sm'`, `'md'`, `'lg'`).
    *   **Break Durations:** Sent as a second-based integer (`local.break_duration_sec`) instead of the backend's expected minute-based integer (`break_duration_min`).

---

## 7. Backend Logic Audit

*   **Strict Whitelisting Silently Discards Data:**
    The settings controllers extract only whitelisted keys. For example, in [updateNotifications.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/updateNotifications.ts):
    ```typescript
    const { notif_breaks, notif_reminders, notif_achievements, ... } = req.body;
    ```
    If the body contains `{ sound_alerts: true, posture_check: true }`, the API process succeeds but ignores these properties, returning the unmodified database settings.
*   **Postgres Column Lookup Errors:**
    In [updatePrivacy.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/updatePrivacy.ts#L69), the backend executes:
    ```typescript
    userClient.from('profiles').update({ profile_public }).eq('id', userId)
    ```
    Because `profile_public` is located in the `user_settings` table and does not exist on the `profiles` table, any request containing `profile_public` will trigger a database exception.

---

## 8. User Impact Mapping

Trace of data updates and their immediate vs. permanent visual impacts across the application for the active user:

```
[User Action] ──► [API Patch] ──► [Database Update] ──► [App Side-Effects]
```

*   **Display Name Change:** Updates the `profiles` table. Refreshes the local settings cache, but does not update the `useAuthStore` session. The sidebar and topbar headers stay stale until page refresh.
*   **Timezone Update:** Updates the `profiles` table. Stored successfully but has no visual side-effects since timezone configurations are not integrated with scheduling components.
*   **Theme Toggle:** Updates `user_settings.preferences.theme`. It does not apply any style configurations because the frontend lacks a light theme stylesheet and does not read theme values.
*   **Accent Swatch Selection:** Modifies `document.documentElement.style.setProperty('--accent')` in the DOM instantly. However, since the API discards the mismatching `accent` key, the setting is not persisted and resets to default lime on page reload.
*   **Schedule Toggles:** Ignored by the API. The background schedule generator (`/api/schedule`) continues to run on default intervals (60 minutes).
*   **Exercise Categories/Difficulty:** Ignored by the API. The Exercise Library fetches all categories and difficulties statically and does not customize its rotation.
*   **Leaderboard Opt-Out:** Toggling team visibility sends `team_visibility` which is ignored by the API, having no effect on leaderboards.

---

## 9. Security Audit

*   **Missing Password/Email Updates:** The Security tab allows inputting current and new passwords, but updates fail with a `404 Not Found` because there is no security or authentication path configured on `/api/settings/security`.
*   **Cosmetic Session Management:** The active sessions panel displays hardcoded device cards (MacBook Pro, iPhone 15) and mock buttons. The user cannot view actual active sessions or revoke them via Supabase Auth.
*   **Broken 2FA:** The Two-Factor Authentication switch only triggers temporary toast alerts and lacks backend integration.
*   **Account Deletion Validation Defect:** The deletion modal ([Settings.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/Settings/Settings.tsx#L990)) has no password text field. It calls:
    ```typescript
    deleteAccountMutation.mutate('');
    ```
    This sends an empty string for the password, which fails the express-validation check `body('password').notEmpty()` in [deleteAccount.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/deleteAccount.ts#L62) and blocks account deletion.

---

## 10. Privacy Audit

*   **GDPR Readiness Gap:** The settings page claims to support GDPR data portability via the "Export All My Data" button. However, the action is mocked and does not compile a ZIP containing CSV or JSON exports.
*   **Cosmetic Analytics Opt-out:** The usage tracking switch does not save to the database due to key mismatch. Telemetry systems do not check `analytics_enabled` before logging events.
*   **Leaderboard Privacy:** Opting out of the public leaderboard sends `team_visibility` which is discarded. If the key is updated directly in the database, the backend `updatePrivacy.ts` route crashes due to the `profiles` table column look-up error.

---

## 11. Missing Features & Production-Ready SaaS Standards

Compared to production-ready wellness platforms (such as *Headspace*, *Fitbit*, and *StretchMinder*), the platform is currently missing several key features:

*   **Sound Catalog & Volume Control:** A standard wellness platform requires multiple chime options and volume sliders that customize notification sounds. Currently, sound controls are cosmetic.
*   **True Calendar Scheduling:** Integrations must be connected end-to-end to read calendar events and automatically pause reminders during busy blocks.
*   **Device-Specific Settings:** Mobile/desktop push notification preferences must be handled independently via web push registrations.
*   **Telemetry Privacy:** Consent management systems (like Cookiebot or custom consent banners) must read analytics flags to block or allow third-party scripts.

---

## 12. Recommended Improvements

1.  **Unify Frontend Payload Schema:** Refactor the settings forms to match the DB columns exactly. Avoid mapping states under custom nested hooks if the backend expects a flat structure.
2.  **Fix Deletion Modal:** Add a password input field to the deletion confirmation modal, and bind it to the delete mutation payload.
3.  **Correct Privacy DB Query:** Update [updatePrivacy.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/updatePrivacy.ts) to update `profile_public` on the `user_settings` table instead of the `profiles` table:
    ```typescript
    userClient.from('user_settings').update({ profile_public }).eq('id', userId)
    ```
4.  **Sync Auth Store on Save:** Re-sync the Zustand store in the mutation's `onSuccess` hook so that the topbar and sidebar display name updates immediately without a page refresh:
    ```typescript
    useAuthStore.getState().refreshSession();
    ```

---

## 13. Production Readiness Score

### **Readiness Score:** `15%`

#### **Justification:**
The Settings module looks complete and has clean, interactive components. However, **almost all settings fail to save** due to mismatched frontend-backend key bindings, missing endpoint routes (Security and Integrations return 404s), and structural defects (the account deletion request crashes, and privacy updates trigger database schema errors). The settings do not integrate with the rest of the application.
