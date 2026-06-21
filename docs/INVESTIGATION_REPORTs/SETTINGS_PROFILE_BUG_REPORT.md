# Settings Profile Bug Report & Investigation

This report documents the detailed investigation, root causes, and resolutions for data binding, validation, and layout bugs on the **Settings page (`/settings`)**.

---

## 1. Issue Summary & Root Causes

### 🚨 Issue 1: First Name and Last Name Not Showing
* **Symptom:** The user profile card displays the user's name (e.g., "sumit sisodia"), but the **First Name** and **Last Name** input fields are blank or fail to bind.
* **Root Cause:** 
  * The backend profile endpoints (`/api/settings` and `/api/auth/me`) loaded settings by querying `profiles` table columns but omitted `first_name`, `last_name`, `department`, `phone`, and `job_title`.
  * The React state loaded fallback values (empty strings) as it was never populated from the server payload.
* **Resolution:** 
  * Updated select statements in `getSettings.ts` and `me.ts` to fetch the five columns.
  * Updated `Settings.tsx` to bind input fields directly to `local?.profile?.first_name` and `local?.profile?.last_name`.

---

### 🚨 Issue 2: Null Database Values Causing Validation Failures (422)
* **Symptom:** Saving the user profile failed with a `422 Unprocessable Entity` validation error if the user had empty/null values for timezone, locale, or username.
* **Root Cause:**
  * In `updateProfile.ts`, the express-validator checks utilized standard `.optional()` validation checks.
  * In `express-validator`, `.optional()` only suppresses validation for `undefined` fields. If fields are explicitly present in the request payload as `null` (since they are nullable in Postgres), the validation fails (e.g. `null` is not a string).
* **Resolution:**
  * Updated validator chains for `display_name`, `username`, `avatar_url`, `bio`, `timezone`, and `locale` to use `.optional({ nullable: true, checkFalsy: true })`.
  * Normalised empty strings `""` for `avatar_url` to `null` before sending updates to Postgres.

---

### 🚨 Issue 3: Role / Job Title Mismatch
* **Symptom:** Selecting a Role / Job Title (e.g., "Software Engineer") did not save correctly, or threw database constraint errors.
* **Root Cause:**
  * The frontend form bound the Job Title dropdown to `profile.role`.
  * However, `role` in the database is a protected postgres enum restricted to `['user', 'coach', 'admin']` with role-based policies.
  * The actual user-supplied designation belongs in the `job_title` text column in the `profiles` table.
* **Resolution:**
  * Modified `Settings.tsx` to bind the select dropdown to `local?.profile?.job_title` instead of `local?.profile?.role`.
  * Whitelisted `job_title` inside the backend `updateProfile.ts` patch router.

---

### 🚨 Issue 4: Layout Alignment Collisions (Card Headers & Plan Cards)
* **Symptom 1: Card Headers Alignment**
  * **Symptom:** Card headers (Your Profile, Contact Info, Developer Tools) floated to the far right.
  * **Root Cause:** `Schedule.css` defines a global selector `.scard-head` with `justify-content: space-between` to separate the header title from controls on that page. Because this stylesheet is loaded globally, it overrode the flex layout in `Settings.css` which lacked a specific horizontal alignment rule for `.scard-head`.
  * **Resolution:** Scoped the settings card header selector as `.settings-page-shell .scard-head` in `Settings.css` and added `justify-content: flex-start !important;` to enforce left-alignment.
* **Symptom 2: MicroMove Pro Plan Card Layout**
  * **Symptom:** The plan card displayed centered/vertical styling rather than left-aligned/horizontal styling, and content/buttons were shifted.
  * **Root Cause:** `Pricing.css` defines global layout selectors for `.plan-card`, `.plan-badge`, `.plan-name`, etc. Because `Pricing.css` is loaded globally, its rules overrode the styling defined in `Settings.css`, forcing the plan card layout to distort.
  * **Resolution:** Scoped all `.plan-*` classes under `.settings-page-shell` in `Settings.css` and used `!important` to completely isolate the settings plan card layout from pricing styles.

---

### 🚨 Issue 5: Photo Upload is UI-Only / Fails
* **Symptom:** Clicking "Upload Photo" does nothing or shows a "Coming soon" toast.
* **Root Cause:**
  * No file upload logic was implemented.
  * No public storage bucket was created or configured in Supabase to host avatar images securely.
* **Resolution:**
  * Created a public storage bucket named `avatars` in Supabase with RLS policies allowing public read access, and restricted upload/update/delete access matching `auth.uid()`.
  * Added a hidden `<input type="file" ref={fileInputRef} accept="image/*" />` to `Settings.tsx`.
  * Implemented file upload flow calling the Supabase client `supabase.storage.from('avatars').upload()`.
  * Implemented avatar preview rendering using an `<img>` element inside `.avatar-big`.

---

## 2. Code Changes Matrix

| File Path | Description |
|---|---|
| [getSettings.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/getSettings.ts) | Added `first_name`, `last_name`, `department`, `phone`, and `job_title` to profile queries. |
| [me.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/auth/me.ts) | Updated profile fields in GET `/api/auth/me` selector list. |
| [updateProfile.ts](file:///Users/sumit/Documents/Posture/Test/micromove-api/src/routes/settings/updateProfile.ts) | Changed express-validator optional constraints to `{ nullable: true, checkFalsy: true }`. Added validations/whitelisting for new profile fields. |
| [useSettings.ts](file:///Users/sumit/Documents/Posture/Test/src/hooks/useSettings.ts) | Connected Zustand state sync handler (`refreshSession`) inside `onSuccess` callback. |
| [Settings.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/Settings/Settings.tsx) | Bound profile form inputs to database columns. Added file upload input ref, preview rendering, and supabase storage functions. |
| [Settings.css](file:///Users/sumit/Documents/Posture/Test/src/pages/Settings/Settings.css) | Scoped and isolated `.settings-page-shell .scard-head` and `.plan-*` styles using `!important` to enforce left-alignment. |

---

## 3. Verification

* **Unit Tests:** Ran `npm test` inside both frontend and API directories. All 169 frontend tests and 41 API tests passed successfully.
* **Type Safety:** Ran `npx tsc --noEmit` on the API project. Completed compilation with zero errors.
