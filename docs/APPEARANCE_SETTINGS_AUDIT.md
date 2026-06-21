# Appearance Settings Audit Report (MicroMove)

This audit report details the findings, data flow architecture, root causes, and recommended fixes for the **Settings ➔ Appearance** panel.

---

## 📋 Executive Summary

The appearance settings panel (Theme selection, Accent color, Font size, Compact layout, and Animations & transitions) is currently non-functional. 

When users click **Save Changes**, the API returns a validation error `⚠️ No fields provided`. Even if successfully updated directly in the database, themes do not apply, font sizes do not scale, and layout density does not change on page reload.

This is caused by a **three-way mapping mismatch** between:
1. **Frontend State & Payload Names** (e.g., `appearance.accent` instead of `accent_color`).
2. **Backend Express API Validations & Parameter Whitelisting** (e.g., accepting `font_size` only as `['sm', 'md', 'lg']` strings while the frontend sends numeric pixel sizes, and omitting `compact_layout` and `animations` entirely).
3. **Database Schema Mismatches** (where the backend PATCH routes upsert variables into the `preferences` JSONB column, but the base row flat columns `theme`, `accent_color`, and `font_size` are left at default values, and the GET route does not map them back into expected nested objects).

---

## 🌙 Theme Section Analysis

### 1. State Storage & Application
* **Frontend State:** Managed by `useSettings()` under `local.appearance.theme`.
* **Database columns:** `user_settings.theme` (flat column) and `user_settings.preferences` (JSONB).
* **Load Mapping:** GET `/api/settings` returns raw rows. The frontend expects theme to be nested under `local.appearance.theme`. However, the GET route returns it flat at the root (`local.theme`) or under `local.preferences.theme` (if saved there). Since `local.appearance` is `undefined` on load, the UI defaults back to `'dark'` on refresh.
* **CSS Application:** The app has **zero CSS rules** for light theme or system theme. `:root` variables in `src/index.css` are hardcoded to dark hex values. No theme class (e.g., `.light-theme` or `data-theme="light"`) is ever toggled on the `html` or `body` elements.

---

## 🖥️ System Theme Analysis

* **matchMedia Detection:** Completely **missing**. The app has no JS code or listeners querying `window.matchMedia('(prefers-color-scheme: dark)')`.
* **Behavior:** Selecting "System" theme changes `local.appearance.theme` to `'auto'` in the frontend state, but no detection, event listeners, or CSS overrides exist to handle it.

---

## 🔤 Font Size Analysis

* **Frontend slider:** Binds to `local.preferences.font_size` (numeric values: `12` to `20` representing pixels).
* **Backend validator:** Whitelists `font_size` but restricts it to `['sm', 'md', 'lg']` strings. This causes type and validation mismatches.
* **Saving:** The frontend sends `local.appearance` as the payload when saving the appearance section. Because `font_size` is written under `local.preferences` (and not `local.appearance`), it is **never sent** in the PATCH payload, remaining local-only and resetting on page reload.
* **CSS Application:** Fonts are defined with `rem` units relative to the root `html` font size. However, the app never updates `document.documentElement.style.fontSize` with the user's selected value; it only changes font size inline for the single preview element inside Settings.

---

## 🗜️ Compact Layout Analysis

* **Frontend toggle:** Updates `local.appearance.compact_layout` (boolean).
* **Backend API:** Omitted from whitelists and validation checks in `updateAppearance.ts`.
* **CSS Application:** Completely **missing**. No CSS classes (e.g., `.compact-mode` or `.density-compact`) or variables exist to reduce margins, paddings, or grid gaps.

---

## 🎭 Animations & Transitions Analysis

* **Frontend toggle:** Updates `local.appearance.animations` (boolean).
* **Backend API:** Omitted from whitelists and validation checks in `updateAppearance.ts`.
* **Application:** Completely **missing**. The setting is never read by framer-motion components or CSS selectors to disable animations or toggle `prefers-reduced-motion` overrides.

---

## 📡 API & Database Mapping

### GET `/api/settings` Response (Raw Row)
```json
{
  "id": "user-uuid",
  "theme": "dark",
  "accent_color": "#C8F135",
  "font_size": "medium",
  "reduce_motion": false,
  "high_contrast": false,
  "preferences": {
    "theme": "light",
    "accent_color": "#35F1C8"
  }
}
```
*Note: The frontend expects `.appearance.theme` and `.appearance.accent`, but these do not exist in this payload.*

### PATCH `/api/settings/appearance` Mismatches
| Setting / Parameter | Frontend Key / Type | Backend Key / Type | DB Target | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Theme** | `theme`: `'dark'` \| `'light'` \| `'auto'` | `theme`: `'dark'` \| `'light'` \| `'auto'` | `preferences.theme` (JSONB) | Mapped, but resets to default on reload because GET does not map it under `.appearance.theme`. |
| **Accent Color** | `accent`: Hex (e.g. `'#C8F135'`) | `accent_color`: Hex | `preferences.accent_color` (JSONB) | **Mismatch.** Frontend sends `"accent"`, backend expects `"accent_color"`. |
| **Font Size** | `preferences.font_size`: `number` (12-20) | `font_size`: `'sm'` \| `'md'` \| `'lg'` | `preferences.font_size` (JSONB) | **Mismatch.** Frontend writes to `local.preferences.font_size` (never sent in appearance payload) and uses numbers. Backend expects strings. |
| **Compact Layout** | `compact_layout`: `boolean` | *Unmapped* | *Not persisted* | **Mismatch.** Backend ignores parameter completely. |
| **Animations** | `animations`: `boolean` | *Unmapped* | *Not persisted* | **Mismatch.** Backend ignores parameter completely. |

---

## 🔀 Data Flow Diagram

```mermaid
graph TD
    subgraph Frontend (Settings.tsx)
        UI[Toggles / Slider / Swatches] -->|updateField| LocalState[localState]
        SaveBtn[Save Changes] -->|PATCH /api/settings/appearance| Payload[Payload sent: local.appearance]
    end

    subgraph Backend API (updateAppearance.ts)
        Payload -->|Destructure req.body| Extract{Extract: theme, accent_color, font_size}
        Extract -->|accent/compact/animations missing| Empty{Is payload empty?}
        Empty -->|Yes| Error400[400 'No fields provided']
        Empty -->|No| FetchDB[Get user_settings]
        FetchDB --> Merge[Merge into preferences JSONB]
        Merge --> Upsert[Upsert to Supabase]
    end

    subgraph Supabase (user_settings Table)
        Upsert --> JSONB[(preferences JSONB)]
        Note[Flat columns theme, accent_color, font_size NOT updated]
    end

    subgraph Reload Flow
        GetAPI[GET /api/settings] -->|Raw Row| LocalStore[localState]
        LocalStore -->|local.appearance is undefined| DefaultUI[UI resets to default toggles]
    end
```

---

## 🔍 Root Cause of Save Changes Error
When clicking **Save Changes** on the Appearance card, the frontend sends:
```json
{
  "accent": "#35F1C8",
  "compact_layout": true,
  "animations": false
}
```
The backend `updateAppearance.ts` Whitelist only extracts `theme`, `accent_color`, and `font_size`. Since none of these keys exist in the payload (the frontend sent `accent` instead of `accent_color`), the extracted object `incomingPrefs` is empty `{}`. The backend then throws:
`⚠️ No fields provided (400 Bad Request)`

---

## 🛠️ Recommended Fix Plan

### 1. API Changes (`updateAppearance.ts`)
* Update validation and whitelisting to accept the correct frontend keys:
  * Accept `accent` (hex validation) or rename frontend payload to `accent_color`.
  * Accept `font_size` as a numeric value (`12` to `20`).
  * Accept `compact_layout` (boolean) and `animations` (boolean).
* Update `upsert` payload to update **both** the flat table columns (`theme`, `accent_color`, `font_size`, `reduce_motion`, `high_contrast`) and merge them into the `preferences` JSONB column to keep database reports consistent.

### 2. Base Settings Loader Changes (`getSettings.ts`)
* Format and map the database fields into standard nested objects before returning them:
  ```typescript
  payload.appearance = {
    theme: payload.theme || payload.preferences?.theme || 'dark',
    accent: payload.accent_color || payload.preferences?.accent_color || '#C8F135',
    compact_layout: payload.preferences?.compact_layout ?? false,
    animations: payload.preferences?.animations ?? true,
  };
  payload.accessibility = {
    reduce_motion: payload.reduce_motion ?? false,
    high_contrast: payload.high_contrast ?? false,
  };
  payload.preferences = {
    ...payload.preferences,
    font_size: payload.preferences?.font_size || 14
  };
  ```

### 3. Frontend Variable Bindings (`Settings.tsx` & `AppLayout.tsx`)
* Fix the font size slider mapping so it updates `local.appearance.font_size` (ensuring it is included in the appearance PATCH payload) or save it inside the accessibility section.
* Implement a global theme/font size application hook inside `AppLayout.tsx`:
  * **Theme:** Apply `.light-theme` or `.dark-theme` class to `document.documentElement` when `theme` is `'light'` or `'dark'`.
  * **System Theme:** If theme is `'auto'`, use `window.matchMedia('(prefers-color-scheme: dark)')` to listen to OS theme changes and add appropriate classes dynamically.
  * **Font Size:** Apply `document.documentElement.style.fontSize = `${fontSize}px`` dynamically based on the loaded preferences.
  * **Compact Mode:** Toggle `.compact-mode` on `document.documentElement` based on the setting.
  * **Animations:** If `animations` toggle is false or `reduce_motion` is true, inject a global CSS class `.reduce-motion` that forces transitions to `none !important` and animation durations to `0s !important`.

### 4. Stylesheet Enhancements (`index.css`)
* Add global theme selectors mapping dark/light variables:
  ```css
  :root, html.dark-theme {
    --bg: #07080D;
    --surface: #0F1118;
    --card: #13161F;
    --text: #F0F2F8;
    --border: rgba(255, 255, 255, 0.07);
  }
  html.light-theme {
    --bg: #F4F6F9;
    --surface: #FFFFFF;
    --card: #F9FAFB;
    --text: #0F1118;
    --border: rgba(0, 0, 0, 0.08);
  }
  ```
* Add compact layout support:
  ```css
  html.compact-mode {
    --gap-standard: 12px;
    --padding-card: 14px;
    /* decrease base padding values scale */
  }
  ```
* Add animation-disabling stylesheet rules:
  ```css
  html.reduce-motion * {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
  ```

---

## ⚡ Risk Assessment
* **Express API Changes:** **Low.** Standard parameter whitelisting and Express-validator checks.
* **Base Settings Loader:** **Low.** Standardizes JSON payload structure, eliminating frontend-specific manual mappings.
* **Frontend Application Hook:** **Low.** Minimal DOM side-effects (class toggling) with instant, non-disruptive preview capability.
* **Global CSS Enhancements:** **Medium.** Care must be taken to ensure light-theme contrast meets accessibility standards and compact mode doesn't break overflow layouts.
