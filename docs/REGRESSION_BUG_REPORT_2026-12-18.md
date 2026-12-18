# MicroMove — Section-Wise Regression Testing & Bug Report

> **Audit Date:** 2026-12-18  
> **Branch:** `dev-V2`  
> **Environments Verified:**  
> - Frontend Webapp: `http://localhost:5173` (Vite 8 + React 19)  
> - Backend API: `http://localhost:5001` (Express 4 + Supabase `yibuufuvvxdlltagsaex`)

---

## 1. Executive Summary

| Verification Layer | Status | Result |
|---|---|---|
| **Frontend TypeScript (`npx tsc --noEmit`)** | ✅ Pass | `0` errors |
| **Backend TypeScript (`cd micromove-api && npx tsc --noEmit`)** | ✅ Pass | `0` errors |
| **Frontend ESLint (`npm run lint`)** | ✅ Pass | `0` errors |
| **Frontend Unit Tests (`npm test` — Vitest)** | ✅ Pass | `20/20` suites · `234/234` tests passed |
| **Backend API Tests (`cd micromove-api && npx jest`)** | ✅ Pass | `16/16` suites · `71/71` tests passed |
| **Playwright E2E Suite (`--project=desktop-chrome`)** | ⚠️ Partial | `95/150` passed · `55` failed (4 root causes triaged below) |
| **Live Browser Audit (20 Routes · Desktop `1280×800` & Mobile `375×812`)** | ⚠️ Bugs Found | **14 concrete bugs** identified across UI, storage, layout, integrations, and E2E suite |

---

## 2. Section-Wise Bug Report

### Section A: Global App Shell & Accessibility

#### BUG-01 — Duplicate `<Cursor />` Mounts & Accessibility Toggle Bypass
- **Severity:** High
- **Location:**
  - [`src/App.tsx#L74`](../src/App.tsx#L74)
  - [`src/components/AppLayout.tsx#L1013`](../src/components/AppLayout.tsx#L1013)
  - [`src/pages/LandingPage.jsx#L22`](../src/pages/LandingPage.jsx#L22)
  - [`src/components/auth/AuthSplitLayout.jsx#L10`](../src/components/auth/AuthSplitLayout.jsx#L10)
  - [`src/components/auth/AuthCardLayout.jsx#L24`](../src/components/auth/AuthCardLayout.jsx#L24)
  - [`src/pages/ExercisePlayer/ExercisePlayer.tsx#L573`](../src/pages/ExercisePlayer/ExercisePlayer.tsx#L573)
- **Steps to Reproduce:**
  1. Open any page (e.g., `/` or `/dashboard`) and inspect DOM / `mousemove` listeners.
  2. Navigate to `/settings` → **Accessibility** and disable **Custom Cursor** (`custom_cursor: false`).
- **Actual Behavior:** Two `<Cursor />` instances mount simultaneously on every route. Disabling the custom cursor in Settings only disables the layout-level `<Cursor enabled={...} />`, while the unconditional `<Cursor />` in `App.tsx` remains active.
- **Expected Behavior:** Only one `<Cursor />` instance should mount globally, and it must respect the user's `accessibility.custom_cursor` preference.
- **Recommended Fix:** Remove duplicate `<Cursor />` mounts from individual pages/layouts and pass the accessibility preference to the single instance in `App.tsx` (or keep it only in layouts and remove line 74 from `App.tsx`).

---

### Section B: Landing Page (`/`)

#### BUG-02 — Dead Navigation Links (`#pricing`, `#teams`)
- **Severity:** High
- **Location:** [`src/components/Navbar.jsx#L14-L15`](../src/components/Navbar.jsx#L14-L15)
- **Steps to Reproduce:**
  1. Open `/` (Landing Page).
  2. Click **Pricing** or **For Teams** in the top navigation bar.
- **Actual Behavior:** Nothing happens. Neither `id="pricing"` nor `id="teams"` exists in any component rendered by `LandingPage.jsx` (`id="features"` and `id="exercises"` are the only section anchors present).
- **Expected Behavior:** **Pricing** should route to `/pricing` via React Router `<Link to="/pricing">`, and **For Teams** should scroll to the teams/audience section (`id="teams"` on `AudienceSection.jsx`) or route to `/pricing`.
- **Recommended Fix:** Replace `<a href="#pricing">` with `<Link to="/pricing">Pricing</Link>` and add `id="teams"` to the root `<section>` in `src/components/AudienceSection.jsx`.

#### BUG-03 — Dead CTA Buttons ("Watch Demo" & "For Teams & Companies")
- **Severity:** High
- **Location:**
  - [`src/components/Hero.jsx#L36-L39`](../src/components/Hero.jsx#L36-L39) (`Watch Demo`)
  - [`src/components/CTASection.jsx#L21`](../src/components/CTASection.jsx#L21) (`For Teams & Companies`)
- **Steps to Reproduce:**
  1. Open `/`.
  2. Click **Watch Demo ▶** in the Hero section.
  3. Scroll to the bottom CTA section and click **For Teams & Companies**.
- **Actual Behavior:** Both buttons have no `onClick` handler; clicking them produces zero response.
- **Expected Behavior:** **Watch Demo** should open a demo modal/video or scroll smoothly to `#exercises`; **For Teams & Companies** should navigate to `/pricing` (or team signup flow).

#### BUG-04 — Severe Mobile Horizontal Overflow on Landing Page
- **Severity:** Medium
- **Location:** `/` (Landing Page CSS)
- **Steps to Reproduce:** Open `/` on a `375×812` mobile viewport.
- **Actual Behavior:** `document.documentElement.scrollWidth` is **`597px`** (`+222px` horizontal overflow).
- **Expected Behavior:** `scrollWidth <= 375px` with zero horizontal scrolling.
- **Recommended Fix:** Constrain overflowing hero/floating card elements and marquee/blob wrappers with `overflow-x: hidden` / responsive widths below `768px`.

#### BUG-05 — Outdated Copyright Year in Footer
- **Severity:** Low
- **Location:** [`src/components/Footer.jsx#L8`](../src/components/Footer.jsx#L8)
- **Actual Behavior:** Renders hardcoded `© 2025 MicroMove`.
- **Recommended Fix:** Use `© {new Date().getFullYear()} MicroMove`.

---

### Section C: Exercise Player (`/exercise/:slug/start`)

#### BUG-06 — Broken Supabase Storage Exercise Thumbnails (`HTTP 400 — NoSuchBucket`)
- **Severity:** High
- **Location:** Live database `exercises` records returned by `GET /api/exercises/:slug` (verified on `/exercise/seated-cat-cow/start`)
- **Steps to Reproduce:**
  1. Open `/exercise/seated-cat-cow/start`.
  2. Inspect Network tab in DevTools.
- **Actual Behavior:** Requests to `https://yibuufuvvxdlltagsaex.supabase.co/storage/v1/object/public/exercises/seated-cat-cow/thumbnail.webp` fail with **HTTP 400**:
  ```json
  {"statusCode":"404","error":"Bucket not found","message":"Bucket not found","code":"NoSuchBucket"}
  ```
- **Expected Behavior:** Exercise thumbnails load cleanly with `200 OK` (either from an existing public Supabase Storage bucket or bundled local `/assets/exercise-*.png` assets).
- **Recommended Fix:** Create the public `exercises` bucket in Supabase Storage and upload the `.webp` thumbnails, or update `thumbnail_url` / frontend fallback logic to resolve local bundled exercise images cleanly without firing doomed requests.

---

### Section D: Progress Page (`/progress`)

#### BUG-07 — Desktop & Severe Mobile Horizontal Overflow
- **Severity:** High
- **Location:** `/progress` (`src/pages/Progress/` & `src/components/progress/`)
- **Steps to Reproduce:**
  1. Open `/progress` at `1280×800` (desktop) and `375×812` (mobile).
  2. Measure `document.documentElement.scrollWidth` vs `clientWidth`.
- **Actual Behavior:**
  - Desktop (`1280px`): `scrollWidth = 1401px` (**`+121px` overflow**).
  - Mobile (`375px`): `scrollWidth = 735px` (**`+360px` overflow**).
- **Expected Behavior:** Page fits within viewport width on both desktop and mobile (`scrollWidth <= clientWidth`).

#### BUG-08 — 5× SVG `<circle>` Attribute Console Errors on Load
- **Severity:** Medium
- **Location:** `/progress` (`src/components/progress/` SVG ring/chart components)
- **Actual Behavior:** Console emits 5 errors on page load:
  ```text
  Error: <circle> attribute r: Expected length, "undefined".
  ```
- **Expected Behavior:** Zero SVG attribute errors; every `<circle>` / `<motion.circle>` must provide a valid numeric fallback for `r`.

---

### Section E: Dashboard (`/dashboard`) & Exercise Library (`/exercises`)

#### BUG-09 — Unprotected `.map()` and `.some()` Calls Crash Entire Page on Non-Array Payloads
- **Severity:** Medium
- **Location:**
  - `MissionCard` in [`src/pages/Dashboard/Dashboard.tsx`](../src/pages/Dashboard/Dashboard.tsx): `(missions || []).map(...)`
  - `useExercises` in [`src/hooks/useExercises.ts`](../src/hooks/useExercises.ts): `favouritesQuery.data?.some(...)`
- **Actual Behavior:** If `/api/missions/today` or `/api/exercises/favourites` returns a wrapped object (e.g. `{ missions: [...] }` or `{ favourites: [...] }`) or malformed payload instead of a bare array, the component throws a `TypeError` (`is not a function`) and crashes into the page `ErrorBoundary`.
- **Expected Behavior:** Defensively normalize array responses with `Array.isArray(val) ? val : (val?.missions ?? [])` so unexpected shapes degrade gracefully instead of crashing the route.

---

### Section F: Mobile Responsiveness Across App Routes (`375×812`)

#### BUG-10 — Horizontal Overflow on 3 Additional Authenticated Routes
- **Severity:** Medium
- **Affected Routes:**
  | Route | Viewport | Actual `scrollWidth` | Overflow |
  |---|---|---|---|
  | `/pain-conditions` | `375px` | `451px` | `+76px` |
  | `/profile` | `375px` | `429px` | `+54px` |
  | `/schedule` | `375px` | `414px` | `+39px` |
- **Passing Routes (`0px` overflow on desktop & mobile):** `/pricing`, `/login`, `/signup`, `/exercise/:slug/start`, `/badges`, `/challenges`, `/notifications`, `/settings`, `/team`, `/team/setup`, `/onboarding`.

---

### Section G: Backend Services & Integrations (`micromove-api`)

#### BUG-11 — Google Calendar Background Sync Failing Repeatedly (`403 PERMISSION_DENIED`)
- **Severity:** High
- **Location:** [`micromove-api/src/services/calendarSync.ts#L129`](../micromove-api/src/services/calendarSync.ts#L129)
- **Actual Behavior:** On startup and every 5-minute polling interval, the background sync job fails for connected user `2d749d42-9415-4c95-8d58-ccd764fb90c6`:
  ```text
  Google Calendar API has not been used in project 780365217303 before or it is disabled.
  ```
- **Expected Behavior:** Either enable `calendar-json.googleapis.com` in GCP project `780365217303`, or back off / disable polling for users when the provider returns permanent `403 SERVICE_DISABLED` errors instead of retrying every 5 minutes.

---

### Section H: Playwright E2E Regression Suite (`55/150` Failing)

#### BUG-12 — Hardcoded Wrong Port (`http://localhost:5174`) in 3 E2E Files
- **Severity:** Low (Test Infrastructure)
- **Location:**
  - [`e2e/camera_privacy.spec.ts#L3`](../e2e/camera_privacy.spec.ts#L3)
  - [`e2e/exercise_video.spec.ts#L3`](../e2e/exercise_video.spec.ts#L3)
  - [`e2e/debug_player.js#L3`](../e2e/debug_player.js#L3)
- **Actual Behavior:** Hardcodes `http://localhost:5174` while Vite runs on `http://localhost:5173`, causing immediate `ERR_CONNECTION_REFUSED`.
- **Recommended Fix:** Default to `http://localhost:5173` or use Playwright's configured `baseURL`.

#### BUG-13 — Stale V1 CSS Class Selectors in Dashboard & Settings E2E Suites
- **Severity:** Medium (Test Infrastructure)
- **Location:**
  - [`e2e/dashboard/dashboard.page.spec.ts`](../e2e/dashboard/dashboard.page.spec.ts) (`44` failures): queries `.kpi-card` and `aside.sidebar` instead of Dashboard V2's `.dv2-kpi-card` / `PremiumSidebar` (should use `data-testid` per `AGENTS.md`).
  - [`e2e/settings/appearance.page.spec.ts#L94`](../e2e/settings/appearance.page.spec.ts#L94) (`6` failures): waits for `.save-btn`, which was replaced by `<SaveActionDock />`.

#### BUG-14 — Expired Hardcoded QA Credentials in Live Settings E2E Specs
- **Severity:** Low (Test Infrastructure)
- **Location:**
  - [`e2e/settings/exercise_prefs.spec.ts#L4-L5`](../e2e/settings/exercise_prefs.spec.ts#L4-L5)
  - [`e2e/settings/integrations.spec.ts`](../e2e/settings/integrations.spec.ts)
- **Actual Behavior:** Attempts real Supabase login with `cadburyboy2012@gmail.com` / `Password@1`, which returns `400 {"code":"invalid_credentials"}` and causes `waitForURL` to time out after 15s.
- **Recommended Fix:** Move QA credentials to environment variables (`E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD`) or use API route interception matching `challenges.spec.ts`.

---

## 3. Passing Sections Summary

- **Pricing (`/pricing`)**: Live `/api/billing/plans` returns `200 OK`, `0` console errors, `0px` desktop/mobile overflow.
- **Auth Pages (`/login`, `/signup`, `/auth/forgot-password`, `/verify-email`)**: Render cleanly with `0` console/network errors and `0px` overflow.
- **Challenges (`/challenges`)**: `30/30` Playwright E2E regression tests pass.
- **Team Setup & Admin (`/team`, `/team/setup`)**: E2E specs pass and live audit shows `0` console errors and `0px` overflow.
- **Badges, Notifications, Settings, Onboarding**: Render cleanly with `0` console/page errors.
