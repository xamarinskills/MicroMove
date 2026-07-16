# MicroMove — Schedule & Notifications Module
# Complete Engineering Architecture Audit

**Audit date:** 2026-07-07
**Scope:** `/schedule` page — UI → React → API → Backend → Supabase → PostgreSQL → Auth → Notification Engine
**Method:** Direct codebase inspection only. Every finding cites file + line evidence. No conclusions from UI appearance alone.
**Tooling note:** Supabase MCP / Git MCP / GitHub MCP / Figma MCP / Browser MCP were not connected in this session. Database findings are sourced from the repo's schema source-of-truth (`micromoveDB/*.sql`, `micromoveDB/micromove_schema.md`). Items that require a live runtime check are marked **Not verified live** — never guessed.

---

## 1. Executive Summary

The Schedule & Notifications page is a **visually complete, functionally partial** module.

What is genuinely production-real:
- Settings persistence round-trip (UI → TanStack Query → Express API → Supabase `user_settings` upsert with RLS-scoped client) — **Implemented**
- A push-notification dispatch service with web-push + FCM, preference filtering (quiet hours, weekend mute, per-channel opt-in), calendar DND suppression, and expired-token purging — **Implemented**
- Google Calendar OAuth + event cache sync service — **Implemented (Google only)**

What is fake or broken behind the UI:
- The entire "Today's Schedule" / preview timeline is **client-side simulation** with a hardcoded 11:00–12:00 "meeting" and a hardcoded exercise-name array (`src/pages/Schedule/Schedule.tsx:677-678`)
- The break-reminder scheduler queries `status = 'pending'` on `scheduled_sessions`, but the API only ever writes `scheduled | in_progress | completed` — **break reminders can never fire** (`micromove-api/src/services/reminderScheduler.ts:44` vs `routes/schedule.ts:94`)
- The scheduler runs on an in-process `setInterval` inside an Express server, while the repo ships `vercel.json` / `netlify.toml` serverless configs — **the scheduler does not run at all on the configured deploy targets**
- A **VAPID private key is hardcoded in the repository** (`pushNotification.ts:11-12`) — Critical security finding
- Snooze, typing detection, focus mode, timezone, DST, vacation/holiday support: settings persist but **no code enforces them**

**Final Architecture Score: 5.5 / 10** · **Final Production Readiness Score: 4 / 10** (see §34–35)

---

## 2. Current Feature Matrix

| # | Feature | Status | Evidence | Severity of gap |
|---|---------|--------|----------|-----------------|
| 1 | Work hours (start/end) persistence | **Implemented** | `Schedule.tsx:869-930`, `schedule.ts:327-455` | — |
| 2 | Active days selection | **Implemented** (stored in `preferences.active_days` JSONB) | `Schedule.tsx:783-794`, `schedule.ts:298` | Low — not enforced by scheduler |
| 3 | Timezone handling | **Partial** | `schedule.ts:417-431` syncs `preferences.timezone` → `profiles.timezone`, but no UI field sets it and scheduler ignores it | High |
| 4 | DST / night shift / split shift / multi-schedule | **Missing** | No code found anywhere | Medium |
| 5 | Vacation / holiday support | **Missing** | No tables, no routes | Low |
| 6 | Break interval slider + presets | **Implemented (persist), Not Connected (engine)** | `Schedule.tsx:349-621`; no backend reads `break_interval_min` to schedule anything | High |
| 7 | Snooze (enable/max/delay) | **Persisted, Not Connected** | Saved into `preferences` JSONB (`schedule.ts:311-313`); zero reads outside settings echo | High |
| 8 | Notification type toggles (7 types) | **Persisted, Partially Connected** | `notif_*` flags saved (`schedule.ts:290-296`); only hydration + break paths exist in engine | High |
| 9 | Morning prompt / weekly check-in / EOD summary delivery | **Missing** (UI toggle only) | No engine code for `notif_morn`, `notif_eod`, weekly | High |
| 10 | DND — Google Calendar | **Implemented** | `pushNotification.ts:141-168`, `calendarSync.ts`, `migration_integrations.sql` | — |
| 11 | DND — Outlook | **Missing** | Only `routes/integrations/googleAuth.ts` exists | Medium |
| 12 | DND — typing detection / focus mode / manual | **Mocked** (toggles persist, no detection code) | `preferences.dnd_typing/dnd_focus/dnd_manual` in `schedule.ts:306-308`; no consumer | Medium |
| 13 | Display & sound (widget/popup/volume/voice) | **Persisted, Not Connected** | `preferences.notif_style/sound_mode/volume/voice`; no player/widget honors them on this page | Medium |
| 14 | Today's Schedule timeline | **Mocked** | Entire preview built in `useMemo`, `Schedule.tsx:661-731` | High |
| 15 | Push delivery (web/iOS/Android) | **Implemented** | `pushNotification.ts:186-231` | — |
| 16 | Notification history | **Implemented** | `notifications` table insert `pushNotification.ts:70-79`; `routes/notifications.ts`; `ROUTES.NOTIF` | — |
| 17 | Retry / failure queue / DLQ | **Missing** | Fire-and-forget `Promise.all`, errors only logged | High |
| 18 | Background scheduler durability | **Broken on deploy target** | `server.ts` `setInterval` vs `vercel.json`/`netlify.toml` serverless | Critical |
| 19 | Realtime updates | **Missing on this page** | No Supabase Realtime subscription in `Schedule.tsx` or hook | Medium |
| 20 | Analytics on schedule actions | **Missing** | No tracking calls in `Schedule.tsx` | Low |

---

## 3. Page Architecture

```
/schedule route
└── src/pages/Schedule/Schedule.tsx  (1,555 lines — monolithic single file)
    ├── Schedule()                    — page component (default export)
    ├── AnimatedNotifCard             — Section 4 notification toggles
    ├── AnimatedStatCard              — Section 6/7 stat cards (mock values)
    ├── BreakIntervalSection          — Section 2 slider + presets + snooze
    └── PresetChip                    — preset buttons w/ magnetic hover
Styling: src/pages/Schedule/Schedule.css (component-scoped classes, not Tailwind)
State:   src/hooks/useScheduleSettings.ts (TanStack Query + local draft)
API:     src/lib/api.js (fetch wrapper, Supabase JWT bearer)
```

**Finding (Needs Refactor, Medium):** One 1,555-line file mixes 4 components, business logic, formatting utilities, and animation config. `src/pages/ScheduleV2/` exists but is **empty** (dead directory). Effort to decompose: ~2–3 days.

---

## 4. Component Tree

```
Schedule (Schedule.tsx:624)
│  hook: useScheduleSettings()  →  TanStack Query ['scheduleSettings']
│  listens: window 'trigger-reset-defaults' event (Schedule.tsx:638-646)  ← anti-pattern
│
├── Work Hours card (inline JSX, Schedule.tsx:972+)
│   ├── Day pills (toggleDay → updatePref('active_days'))
│   ├── Custom time picker (activePicker state, document click-outside listener)
│   └── Timeline visualization (workZoneStyle/timelineDots/hourLabels useMemos)
│
├── BreakIntervalSection (props: value, onValueChange, snooze props, handleMouseMove)
│   ├── native <input type=range> 20–90 min + 71 ruler-tick divs (Schedule.tsx:494-511)
│   ├── PresetChip ×5 (20/30/45/60/90) + Custom chip (⚠ no onClick — dead button, Schedule.tsx:547)
│   └── Snooze: allow toggle, 5/10/15 chips, max 1/2/3/∞ pills
│
├── AnimatedNotifCard ×7 (exercise/hydration/posture/eye/morning/weekly/EOD)
│   └── props: enabled ← local.notif_* ; onToggle → updateField('notif_*')
│
├── AnimatedStatCard ×N — values are HARDCODED mock numbers (not from any query)
│
└── Today's Schedule preview — previewItems useMemo (client simulation, no server data)
```

**Static/Mock/Hardcoded data inside components:**
- `PRESETS` array (`Schedule.tsx:223-229`) — Hardcoded (acceptable as config)
- `exerciseNames[10]` (`Schedule.tsx:677`) — **Mocked**
- DND meeting window 11:00–12:00 (`Schedule.tsx:678, 750`) — **Hardcoded**
- Day-span 7:00–19:00 for timeline (`Schedule.tsx:743`) — Hardcoded; clips work hours outside 7a–7p (validation allows 6:00–21:00 → **rendering bug**)

---

## 5. Data Flow Diagram

```mermaid
flowchart LR
  UI[Schedule.tsx controls] -->|updateField / updatePref| Local[localState draft]
  Local -->|save() when isDirty| M[useMutation PATCH]
  M -->|api.patch /api/schedule/settings + JWT| API[Express schedule.ts]
  API -->|user-scoped supabase client\nRLS enforced| DB[(user_settings)]
  API -->|timezone sync| P[(profiles.timezone)]
  DB -->|response payload| M
  M -->|setQueryData + invalidate 'settings'| Cache[TanStack cache]
  Cache -->|useEffect re-sync| Local

  subgraph MOCK[Client-only simulation — no server involvement]
    Local --> Preview[previewItems useMemo\nToday's Schedule / timeline dots]
  end
```

Key point: **the right column ("Today's Schedule") never touches the network.** It is a deterministic function of the local settings draft plus `new Date()`.

---

## 6. State Flow Diagram

| Mechanism | Used? | Evidence |
|---|---|---|
| TanStack Query | ✅ | `useScheduleSettings.ts:40-44` query, `:82-91` mutation |
| Local React state (draft copy) | ✅ | `useScheduleSettings.ts:46-53` — deep-clone of server state |
| Dirty check | ✅ | `JSON.stringify` compare (`:56-59`) — fragile: key order sensitive |
| Optimistic updates | ❌ Missing — mutation waits for server, no `onMutate` rollback |
| Context / Redux / Zustand | ❌ Not used on this page |
| Server Components / Server Actions | ❌ N/A — this is Vite SPA, not Next.js |
| Cache invalidation | Partial — invalidates `['settings']` but other consumers of schedule data (Dashboard `TodaySchedule.tsx`) use different keys; cross-page staleness possible |

**Findings:**
- `updateField` uses `JSON.parse(JSON.stringify(...))` on every keystroke/slider move (`useScheduleSettings.ts:65`) — allocation-heavy on a 71-tick slider. Severity: Low. Fix: structural sharing / immer. Effort: 0.5 day.
- `save()` sends the **entire settings object** — no partial patch; concurrent edits from two tabs last-write-wins. Severity: Medium.
- Reset-to-defaults triggered by a `window` CustomEvent (`Schedule.tsx:638-646`) instead of props/context — hidden coupling. Severity: Low.

---

## 7. API Flow Diagram / API Review

### Endpoints consumed by this page

| URL | Method | Auth | Validation | Consumers | Status |
|---|---|---|---|---|---|
| `/api/schedule/settings` | GET | `requireAuth` (JWT) + `generalLimiter` | none needed | `useScheduleSettings` | **Implemented** |
| `/api/schedule/settings` | PATCH | `requireAuth` + `writeLimiter` | `work_start/work_end` HH:mm regex; `break_interval_min` 10–120; `break_duration_min` 1–30; cross-field start<end (`schedule.ts:332-336, 385-389`) | `useScheduleSettings.save`, `resetToDefaults` | **Implemented** |
| `/api/schedule/sessions` | POST | ✅ | `exercise_id` UUID, status enum, ISO date (`schedule.ts:88-100`) | Dashboard/Player (not this page) | **Implemented** |
| `/api/schedule/sessions/:id/exercises` | POST | ✅ | UUID + ints (`schedule.ts:168-180`) | Player flow | **Implemented** |
| `/api/schedule/sessions/:id` PATCH/DELETE | declared in `ROUTES.SCHED` (`api.js:142-144`) | — | — | — | **Missing on backend** — route constants exist, no Express handler in `schedule.ts` → **Not Connected / dead constants** |
| `/api/schedule/plans` | declared `api.js:140` | — | — | — | **Missing on backend** |
| `/api/notifications` GET, `/read-all`, `/:id/read`, `/preferences` | per `routes/notifications.ts` | ✅ | — | NotificationPanel (dashboard) | **Implemented** |
| `/api/devices` POST | `routes/settings/deviceTokens.ts` | ✅ | — | push registration | **Implemented** |

**Errors/Retry/Caching:** API client throws typed `ApiError` (`api.js:13-27`); **no retry**, no request de-dup beyond TanStack defaults, no HTTP caching headers observed. Severity: Medium.

**Preferences JSONB whitelist gap (High):** PATCH whitelists top-level columns but merges the client's `preferences` object wholesale (`schedule.ts:392-394`) — a client can persist arbitrary keys into JSONB (junk-data / schema-drift vector, not privilege escalation since RLS scopes to own row).

---

## 8. Backend Flow (action traces)

**Toggle notification type →** `AnimatedNotifCard.onToggle` → `updateField('notif_ex', v)` → local draft only → **nothing hits server until Save**. Save → PATCH → merge into `preferences` JSONB → upsert `user_settings` → response echo → cache sync. ✅ Correct, but engine never reads most flags.

**Slider →** `onValueChange` → `updateField('break_interval_min')` → draft → Save → column update. ✅ Persisted. ❌ No downstream scheduler uses it to generate sessions.

**Save →** `save()` guards on `isDirty` (`useScheduleSettings.ts:93-97`). No loading disable evidence found on the save control against double-submit beyond `isSaving` flag exposure.

**Delete / individual session PATCH →** UI constants exist; **backend handlers missing** (see §7). **Broken if ever invoked.**

**Preview →** pure client math. No API.

---

## 9. Database Analysis

Tables relevant to this module (source: `micromoveDB/micromove_schema.md`, `migration_notifications_and_devices.sql`, `migration_integrations.sql`):

| Table | Purpose | PK | Ownership | Audit fields | Notes |
|---|---|---|---|---|---|
| `user_settings` | schedule + notification prefs | `id` = user UUID (1:1 profiles) | RLS own-row | `updated_at` | `preferences` JSONB is a **grab-bag of ~18 unvalidated keys** |
| `scheduled_sessions` | break/exercise sessions | UUID | `user_id` FK profiles | created/updated | status values written by API: `scheduled/in_progress/completed` |
| `session_exercises` | session↔exercise join | UUID | via session | — | Was 0 rows historically; fixed by dedicated POST (`schedule.ts:155-163` comment) |
| `recurrence_rules` | recurring schedules | UUID | user | — | **Dead table** — confirmed by code comment `Schedule.tsx:781-782`: "API never populates it" |
| `notifications` | in-app history | UUID | `user_id` | `created_at` | insert on every push (`pushNotification.ts:70-79`) |
| `notification_preferences` | channel/quiet-hours | `user_id` PK | own-row | — | consumed by engine ✅ |
| `user_devices` | push tokens | UUID | `user_id` | — | web token stored as **stringified subscription JSON** in a text column |
| `user_integrations` / `integration_credentials` / `calendar_events_cache` | Google Calendar | UUID | user | — | credentials encrypted via `utils/encryption.ts` |

**Normalization/naming:** consistent snake_case, UUID PKs, FK'd ownership — good. **Duplicate storage smell:** `notif_*` flags live inside `user_settings.preferences` JSONB while `notification_preferences` is a separate relational table with overlapping intent (`push_breaks`, `push_hydration` vs `notif_ex`, `notif_hyd`). Two sources of truth for "should I notify" — engine checks one, page writes the other. **Severity: High.**

**Missing indexes (from migration inspection):** no composite index found for the scheduler's hot query `scheduled_sessions(user_id, status, scheduled_at)`; `calendar_events_cache(user_id, start_time, end_time)` also unindexed in `migration_integrations.sql`. **Not verified live** against actual DB. Severity: Medium.

---

## 10. ER Diagram

```mermaid
erDiagram
  profiles ||--o| user_settings : "1:1 (id)"
  profiles ||--o| notification_preferences : "1:1"
  profiles ||--o{ scheduled_sessions : owns
  profiles ||--o{ notifications : receives
  profiles ||--o{ user_devices : registers
  profiles ||--o{ user_integrations : connects
  user_integrations ||--o| integration_credentials : "1:1 encrypted"
  profiles ||--o{ calendar_events_cache : cached
  scheduled_sessions ||--o{ session_exercises : contains
  exercises ||--o{ session_exercises : referenced
  workout_plans ||--o{ scheduled_sessions : "optional plan_id"
  recurrence_rules }o--|| profiles : "DEAD - never written"
```

## 11. Supabase Relationship Diagram (auth boundary)

```mermaid
flowchart TD
  AU[auth.users] -->|trigger on signup| PR[public.profiles]
  PR --> US[user_settings RLS: id = auth.uid]
  PR --> NP[notification_preferences RLS: user_id = auth.uid]
  PR --> SS[scheduled_sessions RLS: user_id = auth.uid]
  PR --> ND[notifications / user_devices]
  SRK[service_role key — reminderScheduler & pushNotification bypass RLS] -.-> SS
  SRK -.-> ND
  SRK -.-> NP
```

---

## 12. Authentication Flow

- Frontend attaches Supabase session JWT on every call (`api.js:41-50`). ✅
- Backend `requireAuth` middleware verifies token; per-request **user-scoped Supabase client** created with the caller's bearer (`schedule.ts:261-265`) so **RLS is the enforcement layer** for reads/writes. ✅ Strong pattern.
- Ownership double-checked in session-exercise attach (`.eq('user_id', userId)`, `schedule.ts:195-204`). ✅
- Background services use `SUPABASE_SERVICE_ROLE_KEY` (`reminderScheduler.ts:10-13`) — appropriate for cron, but that key is read via `process.env` with `!` assertion; if unset, the scheduler throws inside `setInterval` every 5 min (logged, non-fatal).
- **Premium/organization gating on schedule features: Missing** — no plan checks anywhere in `schedule.ts`.

---

## 13. Notification Flow (Engine reality-check)

| Capability | Verdict | Evidence |
|---|---|---|
| Scheduling engine (generates future sessions from settings) | **Missing** | No code converts `break_interval_min` + work hours + active_days into `scheduled_sessions` rows |
| Notification queue | **Missing** | direct dispatch, `pushNotification.ts:189-231` |
| Background worker / cron | **Broken on deploy target** | `server.ts` `setInterval` (long-lived process only); `render.yaml` present (would work on Render) but `vercel.json`/`netlify.toml` also ship — on those, nothing runs |
| Break reminders | **Broken** | status `'pending'` never written (`reminderScheduler.ts:44`); selects nonexistent `exercise_name` column (`:42` — schema has `title`) |
| Hydration reminders | **Implemented** (2-h gap + goal-met suppression, `reminderScheduler.ts:61-92`) but interval hardcoded, ignores user's `notif_hyd` toggle in `user_settings` (checks only `notification_preferences.push_hydration`) |
| Web push / FCM | **Implemented** with token purge on 404/410 & FCM unregistered | `pushNotification.ts:196-227` |
| Email / weekly check-in / EOD summary | **Missing** — no mail service anywhere in `micromove-api/src` |
| Retry / failure / dead-letter queue | **Missing** — failures logged and dropped |
| Realtime (Supabase channels) to update the page | **Missing** on Schedule page |
| Timezone-aware quiet hours | **Broken for non-server-TZ users** — `new Date().toTimeString()` server-local (`pushNotification.ts:120-138`) despite `profiles.timezone` existing |

---

## 14. UI Audit

- **Typography/spacing/hierarchy:** consistent card system (`scard`, `wh-card`), CSS custom props (`--muted`), volt-green accent. Cohesive dark theme. ✅
- **Design tokens:** partial — many raw rgba literals inline in TSX (`Schedule.tsx:57-59, 176-177, 223-228`) duplicating CSS values. Needs token extraction. Medium.
- **Dark mode:** page is dark-only; no light-theme variables on these classes. Low (product choice) — but inconsistent with Settings→Appearance module existing.
- **Loading state:** bare `<div>Loading settings...</div>` (`Schedule.tsx:961`) — **no skeleton** despite `src/components/Skeletons.tsx` existing. Medium.
- **Error state: Missing** — `error` from the query is returned by the hook but never rendered; a failed GET leaves the page on "Loading settings..." forever. **High.**
- **Success state:** save success has no toast on this page (ToastProvider exists in app). Medium.
- **Empty states:** none needed for settings; preview always renders.
- **Animation:** heavy framer-motion; several `repeat: Infinity` loops run permanently (`Schedule.tsx:22-41, 555-568`) — CPU cost + no `prefers-reduced-motion` handling. Medium.

## 15. UX Audit

- Custom preset chip has **no onClick** — clicking "Custom / Set manually" does nothing (`Schedule.tsx:547-570`). **Broken. High.**
- Slider comment says "minimum 20 min gap" while code enforces **90** (`minGap = 90`, `Schedule.tsx:899` vs comments :902, :909) — self-contradicting business rule; end-time auto-jumps 90 min, surprising users. Medium.
- UI slider range 20–90 vs API validation 10–120 (`schedule.ts:334`) — inconsistent bounds. Low.
- Unsaved-changes: `isDirty` exists but no route-leave guard — navigating away silently discards edits. Medium.
- Preview implies calendar integration works ("Skipped — Meeting detected") even for users who never connected Google — **misleading fake data**. High (trust).

## 16. Accessibility Audit

- Toggles are real `<input type="checkbox">` inside `<label>` ✅ keyboard-operable.
- Range input is native ✅, but **no `aria-label`/`aria-valuetext`** ("45 minutes") on `#break-interval-slider` (`Schedule.tsx:481-490`). Medium.
- Day pills / snooze chips / preset chips: `<button>` ✅ but selected state conveyed **only by CSS class** — no `aria-pressed`. Medium.
- Time-picker: click-outside via document listener, **no Escape-key close, no focus trap, no `role="listbox"`** (`Schedule.tsx:946-959`). Medium.
- Emoji used as sole icon meaning without `aria-hidden`/text alternative. Low.
- Infinite animations without `prefers-reduced-motion` media query in `Schedule.css` (none found via inspection). Medium.

---

## 17. Frontend Findings (consolidated)

| Finding | Status | Severity | Evidence | Fix effort |
|---|---|---|---|---|
| Custom preset chip non-functional | Broken | High | `Schedule.tsx:547` no onClick | 0.5d (modal/input) |
| Error state never rendered | Missing | High | hook returns `error`, page ignores | 0.5d |
| Preview timeline entirely simulated | Mocked | High | `Schedule.tsx:661-731` | 3–5d to wire real data |
| Hardcoded DND 11:00–12:00 | Hardcoded | High | `Schedule.tsx:678,750` | included above |
| Timeline clips outside 7a–7p | Broken (edge) | Medium | `Schedule.tsx:743` vs clamps 6a–9p | 0.5d |
| minGap comment/code mismatch (20 vs 90) | Broken rule | Medium | `Schedule.tsx:899-928` | 0.25d |
| No route-leave dirty guard | Missing | Medium | — | 0.5d |
| Window CustomEvent for reset | Needs refactor | Low | `Schedule.tsx:638` | 0.25d |
| 1,555-line monolith, dead `ScheduleV2/` dir | Needs refactor / Dead code | Medium | file listing | 2–3d |
| Deep-clone per keystroke | Perf | Low | `useScheduleSettings.ts:65` | 0.5d |
| `formatTime`, `hoursList/minutesList` partially unused | Dead code | Low | `Schedule.tsx:773-779, 826-833` (verify usages below line 1000) | 0.25d |

## 18. Backend Findings

| Finding | Status | Severity | Evidence | Effort |
|---|---|---|---|---|
| Scheduler status mismatch `'pending'` | **Broken** | **Critical** (feature silently dead) | `reminderScheduler.ts:44` | 0.5d |
| Scheduler selects nonexistent `exercise_name` | Broken | High | `reminderScheduler.ts:42` vs schema `title` | 0.25d |
| `setInterval` cron on serverless targets | Broken | **Critical** | `server.ts` + `vercel.json`/`netlify.toml` | 2–4d (pg_cron/Edge Function/QStash) |
| N+1: per-user sequential queries in reminder loop | Perf | High at scale | `reminderScheduler.ts:34-93` (3+ queries × N users every 5 min) | 1–2d (set-based SQL) |
| Preferences JSONB accepts arbitrary keys | Partial validation | High | `schedule.ts:392-394` | 0.5d (zod/whitelist) |
| PATCH/DELETE session routes declared FE-side, absent BE | Not Connected | Medium | `api.js:142-146` vs `schedule.ts` | 1d |
| No idempotency / dedup on reminder send (same break can notify every 5-min tick within ±5-min window) | Broken | High | window logic `reminderScheduler.ts:37-47`, no `last_notified_at` | 0.5d |
| Engine reads `notification_preferences` but page writes `user_settings.preferences` | Split-brain | High | §9 | 1–2d consolidation |

## 19. Database Findings

- Dual pref stores (`user_settings.preferences` JSONB vs `notification_preferences`) — **High**, consolidate.
- `recurrence_rules` — **Dead table**, drop or implement. Low.
- Missing composite indexes for scheduler + calendar-cache hot paths — Medium (**Not verified live**).
- `user_devices.token` stores JSON blob as text for web — works, but constraint-free; consider JSONB + shape check. Low.
- Audit columns present on core tables ✅; `session_exercises` lacks timestamps. Low.

## 20. API Findings

- Response envelope consistent (`success/data/message`) ✅ (`utils/response.ts` pattern).
- Rate limiting present (`generalLimiter`/`writeLimiter`) ✅.
- Swagger annotations exist for sessions endpoint ✅, absent for settings PATCH. Low.
- No API versioning (`/api/...` unversioned). Low.
- FE route constants drift from BE reality (plans, patch/delete session). Medium.

## 21. Security Findings

| Finding | Severity | Evidence | Recommendation |
|---|---|---|---|
| **Hardcoded VAPID private key fallback committed to repo** | **Critical** | `pushNotification.ts:11-12` | Rotate keys immediately; fail-fast if env missing; purge from git history |
| Repo remote URL with embedded `ghp_…` GitHub PAT visible in workspace config | **Critical** (out of module scope but observed) | workspace `associatedRemoteUrls` | Revoke token |
| JSONB pref injection (arbitrary keys persisted) | High | `schedule.ts:392-394` | schema-validate `preferences` |
| CSRF | Low risk | Bearer-token auth, no cookies in `api.js` | n/a |
| SQLi | Low | Supabase client parameterized throughout | n/a |
| XSS | Low | React escaping; no `dangerouslySetInnerHTML` in `Schedule.tsx` | n/a |
| RLS + service-role split | ✅ Correct | §12 | — |
| Rate limiting on write endpoints | ✅ | `schedule.ts:86, 329` | — |
| `.env.development` / `.env.production` committed at repo root | High | file listing | verify no secrets; gitignore |

## 22. Performance Findings

- 71 ruler-tick DOM nodes re-render on every slider value change (`Schedule.tsx:494-511`) with active-class recompute — noticeable on low-end devices. Medium; memoize ticks, drive fill by CSS var only.
- Multiple infinite framer-motion loops always animating (§14). Medium.
- Full settings clone per change (§6). Low.
- No code-splitting evidence for this route beyond default Vite chunking — page bundles framer-motion heavily. Low–Medium (**bundle size not measured live**).
- Backend N+1 in scheduler (§18) — the real scalability cliff: O(users × 4 queries) every 5 minutes.
- No waterfalls on page load (single settings GET) ✅.

## 23. Production Readiness (categorization)

**Implemented:** settings GET/PATCH round-trip; auth/RLS; rate limits; push dispatch (web/FCM); notification history; prefs filtering (quiet hours/weekend/channels); Google Calendar DND suppression; hydration reminder logic; token hygiene (purge).

**Partially Implemented:** timezone (sync exists, no UI, engine ignores); notification types (2 of 7 delivered); calendar sync (Google only); validation (top-level yes, JSONB no).

**Mocked:** Today's Schedule timeline; meeting-detected rows; stat card values; typing/focus/manual DND effects.

**Hardcoded:** DND 11–12 window; exercise names; VAPID fallback keys; hydration cadence (2h); reminder poll (5 min); preview day span 7a–7p.

**Dead Code / Unused:** `recurrence_rules` table; `ScheduleV2/` empty dir; FE constants for plans & session PATCH/DELETE; custom chip; assorted helpers.

**Missing:** scheduling engine (settings → sessions); queue/retry/DLQ; durable cron; email channel; weekly/EOD/morning delivery; snooze enforcement; Outlook; realtime; analytics; DST/vacation/holiday; premium gating; optimistic updates; error UI.

**Broken:** break reminders (status mismatch + phantom column); scheduler on Vercel/Netlify; custom preset chip; timeline clipping.

## 24. Technical Debt

1. Monolithic page file (1,555 lines).
2. Two notification-preference stores (split-brain).
3. Duplicated `DEFAULT_SCHEDULE_SETTINGS` in FE hook and BE route (drift risk — FE copy already lacks `break_duration_min`).
4. Nested duplicate repo tree `micromove-react/micromove-react/` in workspace — confusing, bloats checkout.
5. `api.js` untyped JS in a TS app.
6. In-process scheduler pattern incompatible with declared deploy targets.

## 25. Missing Features (delta to spec on the page)

Weekly check-in delivery · EOD summary generation (needs day-aggregate job) · morning prompt job · snooze runtime (accept/track/max enforcement, needs `snoozes` count on session or events table) · custom interval input · timezone picker · Outlook/Teams DND · typing/focus detection (needs desktop agent or Page Visibility heuristics) · PiP & voice output · realtime "Today" updates · per-notification history/retry UI.

## 26. Phase 1 (MVP hardening) — ~2–3 weeks, 1–2 engineers

1. Rotate & remove VAPID key fallback; env fail-fast. (0.5d)
2. Fix scheduler: correct status filter, `title` column, add `last_notified_at` dedup, composite index. (1.5d)
3. Move cron to durable substrate: Supabase `pg_cron` → Edge Function invoking dispatch, or keep Render worker and delete Vercel/Netlify configs for API. (3d)
4. Build the actual scheduling engine: nightly + on-save job expanding work_hours × active_days × interval × notif flags into `scheduled_sessions` (timezone-aware via `profiles.timezone`, using a proper tz lib). (5d)
5. Consolidate prefs: make `notification_preferences` authoritative; migrate `notif_*` out of JSONB; zod-validate remaining JSONB. (3d)
6. FE: error state, save toast, dirty-leave guard, fix Custom chip, fix minGap rule, remove hardcoded meeting from preview or label it "Example". (3d)

## 27. Phase 2 — real "Today's Schedule" + snooze (~3 weeks)

- GET `/api/schedule/today` returning generated sessions + statuses; wire preview to it; Supabase Realtime subscription on `scheduled_sessions` for live complete/skip.
- Snooze runtime: session `snooze_count`, engine honors `snooze_min/snooze_max`, resurfaces break.
- Notification outbox table (`notification_jobs`: status, attempts, next_attempt_at) + retry with backoff + DLQ status; worker consumes.
- EOD summary + morning prompt jobs; email channel via Resend/SES.

## 28. Phase 3 — integrations & polish (~4 weeks)

- Outlook (Microsoft Graph) parity with `calendarSync.ts` abstraction; provider interface.
- Focus/manual DND enforcement (server flag + expiry), typing heuristic behind flag.
- Accessibility pass (aria-pressed, valuetext, reduced-motion, Esc/focus-trap picker).
- Analytics events (settings_saved, break_snoozed, notif_delivered/failed).
- Decompose page into `src/pages/Schedule/components/*`; delete dead code/table.

## 29. Enterprise Roadmap

Org/team layer already has tables (`teams`, `team_members`) — add: org-level default schedules & policy locks (min break frequency), manager dashboard on aggregated `scheduled_sessions`/`notifications` metrics (respecting `leaderboard_visibility` precedent), shared schedules, SSO/SCIM, audit log table for settings changes, per-org rate/feature flags, plan-gating middleware.

## 30. Future-proofing Recommendations

- **Provider-agnostic calendar interface** (`CalendarProvider: google | microsoft | apple`) over `user_integrations` — table already generic ✅.
- **Event-driven core:** emit `schedule.updated`, `break.due`, `break.completed` to the outbox; consumers = push, email, Slack/Teams bot, wearable bridge (FCM already covers WearOS; APNs via same `user_devices.platform`).
- **Adaptive/AI scheduling:** `ai_insights` table + `insightEngine.ts` already exist — extend with a break-timing optimizer reading `focus_sessions` + completion history; keep it a scorer feeding the same generator.
- **Electron/native:** keep all rules server-side; clients render `today` feed → widget/overlay/PiP become pure presentation.
- **Realtime collaboration:** Supabase Realtime channels per team for shared-schedule presence.

## 31. Risk Matrix

| Risk | Likelihood | Impact | Class |
|---|---|---|---|
| Users receive **zero break notifications** in prod (status bug + serverless cron) | High | High | **Critical** |
| VAPID key abuse / push spoofing | Medium | High | **Critical** |
| Duplicate/spam reminders (no dedup) once status fixed | High | Medium | High |
| Quiet-hours violations for non-UTC users | High | Medium | High |
| JSONB drift corrupting settings consumers | Medium | Medium | Medium |
| Scheduler N+1 collapse at ~5–10k device users | Medium | High | High |
| FE/BE contract drift (dead routes) causing runtime 404s | Medium | Low | Medium |
| Data-integrity: sessions without `session_exercises` (regression of fixed bug) | Low | Medium | Medium |

## 32. Development Timeline

| Phase | Duration | Team |
|---|---|---|
| P1 MVP hardening | 2–3 wks | 1 FE + 1 BE |
| P2 Real schedule + queue | 3 wks | 1 FE + 1 BE |
| P3 Integrations & polish | 4 wks | 2 eng |
| Enterprise | 6–8 wks | 2–3 eng |

## 33. Estimated Engineering Effort

Total to "enterprise-grade Schedule & Notifications": **~15–18 engineer-weeks** (P1 ≈ 4 ew, P2 ≈ 6 ew, P3 ≈ 8 ew), excluding enterprise roadmap (+12–16 ew).

## 34. Final Architecture Score: **5.5 / 10**

Credit: clean auth/RLS pattern, consistent API envelope, sensible schema, working push pipeline, TanStack draft/dirty pattern. Debit: no real scheduling engine, split-brain preference stores, cron incompatible with deploy targets, mocked core UX surface, monolith component.

## 35. Final Production Readiness Score: **4 / 10**

The settings CRUD is shippable today; the module's headline promise — *timely break notifications driven by your schedule* — is currently **non-functional in production configuration** (broken status filter + non-running scheduler), with a Critical secret-hygiene finding attached. Not production-ready until Phase 1 completes.

---

*End of audit. Every status label above is traceable to the cited file/line. Items marked "Not verified live" require Supabase/Browser MCP or a running environment to confirm and were not assumed.*
