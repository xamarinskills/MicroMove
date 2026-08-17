# MicroMove — Exercise Library Architecture Audit (Part 1 of 2)
> **Sections 1–8**: Architecture, Responsibilities, Implementation Audit, Supabase, DB Diagram, Backend Logic, Data Binding, API Audit
> **Status**: READ-ONLY — No files modified | Date: 2026-06-30

---

## SECTION 1 — PROJECT ARCHITECTURE

### Current Routing
| Route | Component | Guard |
|-------|-----------|-------|
| `/exercises` | `ExerciseLibrary` (EBExercises) | `ProtectedRoute` → `AppLayout` |
| `/exercises/:slug` | ❌ MISSING | No detail page route |
| `/exercises/:id/play` | ❌ MISSING | No player route |

The page is a **flat single-page route**. Exercise detail and playback are handled via an inline modal overlay (`ExerciseModal`) — not a separate route. This prevents deep-linking, sharing, and any future SEO.

### Folder Structure
```
src/
├── pages/ExerciseLibrary/
│   ├── ExerciseLibrary.tsx         ← Main page (672 lines — monolith)
│   ├── ExerciseLibrary.css         ← Page CSS (793 lines)
│   ├── exerciseData.js             ← 18 hardcoded stubs (LEGACY — not used by TSX)
│   ├── categoryTheme.ts            ← Category slug → color/class mapping
│   ├── ExerciseLibraryV2/          ← EMPTY DIRECTORY (placeholder only)
│   └── components/
│       ├── ExerciseCard.jsx        ← DEAD CODE — not imported by TSX
│       ├── ExerciseFilter.jsx      ← DEAD CODE
│       ├── ExerciseModal.jsx       ← DEAD CODE
│       └── QuickStats.jsx          ← DEAD CODE
├── hooks/
│   └── useExercises.ts             ← Primary data + filter state hook
├── services/
│   └── exerciseService.js          ← Direct Supabase queries (BYPASSED — not used)
└── lib/
    ├── api.js                       ← JWT-authenticated REST client
    └── motionTokens.ts              ← Framer Motion token definitions
```

**Critical Issue**: The `components/` subfolder has 4 `.jsx` files that are NOT imported by `ExerciseLibrary.tsx`. All sub-components (ExerciseCard, ExerciseModal, QuickStats, ExerciseFilter) are inlined directly in the TSX file. The JSX files are dead code.

### Component Hierarchy
```
AppLayout (sidebar 240px + sticky topbar + BreakModal + Realtime)
  └─ ExerciseLibrary  [el-page]
        ├─ PageHeader  [el-header]  — inline, title + search + random break button
        ├─ QuickStats              — inline sub-component, 5 stat pillars
        ├─ FilterBar  [el-filter-bar]  — inline
        │   ├─ CategoryChips       — from API, themed colors
        │   └─ DifficultyGroup     — All/Gentle/Moderate/Active buttons
        ├─ ExerciseGrid  [ex-grid] — 4-column auto-fill grid
        │   └─ ExerciseCard × N   — inline sub-component
        └─ ExerciseModal           — inline sub-component
              ├─ SVGProgressRing   — countdown ring
              ├─ StepList          — instruction steps
              └─ CompletionView    — done screen (🎉)
```

### Shared Components Used by ExerciseLibrary
| Component | From | Notes |
|-----------|------|-------|
| `AppLayout` | `components/AppLayout.tsx` | Provides sidebar, topbar, BreakModal, Realtime |
| `ProtectedRoute` | `components/ProtectedRoute.tsx` | Auth guard |
| `ErrorBoundary` (withErrorBoundary) | `components/ErrorBoundary.tsx` | Page-level wrapper |
| `useFocusTrap` | `hooks/useFocusTrap.ts` | Modal a11y |
| `useKeyboardShortcuts` | `hooks/useKeyboardShortcuts.ts` | Via AppLayout |
| `useDashboardRealtime` | `hooks/useDashboardRealtime.ts` | Via AppLayout |
| `Cursor` | `components/Cursor.jsx` | Global custom cursor |

### Layout System
- **AppLayout** provides: 240px sticky sidebar, global topbar, `dash-content` scroll container
- ExerciseLibrary renders **inside** `dash-content` — it does NOT own its own sidebar or topbar
- **V2 architectural shift**: The V2 HTML reference (`exercise-libraryV2.html`) designs a fully self-contained page with its own sidebar, global topbar, hero+right-sidebar two-column layout. This is a significant structural change that must be reconciled with AppLayout.

### Design System Tokens
| Token | Value | Matches V2 |
|-------|-------|-----------|
| `--bg` | `#07080D` | ✅ Same |
| `--surface` / `--panel` | `#0F1118` / `#0E1018` | ✅ ~Same |
| `--card` / `--panel-3` | `#13161F` / `#161A24` | ✅ ~Same |
| `--accent` / `--lime` | `#C8F135` | ✅ Identical |
| `--accent3` / `--pink` | `#F1358C` | ✅ Identical |
| `--font-display` | `Syne` | ✅ Same |
| `--font-body` | `DM Sans` | ✅ Same |

New V2 tokens to add: `--panel-2: #11141C`, `--border-soft: #191C26`, `--lime-dim: rgba(200,241,53,.14)`, `--muted-light: #9AA0AE`, `--radius-lg: 20px`, `--radius-md: 14px`, `--radius-sm: 10px`

### Animation System Inventory
| Technology | Used | Where |
|-----------|------|-------|
| Framer Motion | ✅ AppLayout only | Sidebar nav, topbar buttons, bell icon |
| Framer Motion | ❌ NOT in ExerciseLibrary.tsx | Zero usage despite library available |
| CSS Transitions | ✅ ExerciseLibrary.css | Chip hover, card hover, modal fade |
| `motionTokens.ts` | ✅ Defined, ❌ NOT imported in ExLib | `springToken`, `cardHover`, `staggerContainer/Item` all exist |
| GSAP | ❌ None | Not installed |
| Lottie | ❌ None | Not installed |
| CSS @keyframes | 🟡 Minimal | Only in index.css (noise, cursor) |

### State Management
| Concern | Solution |
|---------|----------|
| Auth state | Zustand (`auth.store.ts`) |
| Server/remote state | TanStack Query v5 |
| Filter state (search, category, difficulty, page) | `useState` inside `useExercises.ts` |
| Modal open/closed + active exercise ID | `useState` in `ExerciseLibrary.tsx` |
| Timer state | `useState + useRef` inside `ExerciseModal` (inline) |
| Optimistic updates | TanStack Query mutations (favourites only) |

### Data Fetching
All calls go through: **REST API** (`api.js`) → `micromove-api` Node.js server → Supabase

| Query | Endpoint | staleTime |
|-------|----------|-----------|
| Categories | `GET /api/exercises/categories` | `Infinity` |
| Exercises list | `GET /api/exercises?page&limit=20&search&category(UUID)&difficulty` | `placeholderData` |
| Exercise detail | `GET /api/exercises/:id` | `5min` |
| Favourites | `GET /api/exercises/favourites` | `0` |
| Dashboard stats | `GET /api/dashboard` | `30s` |

### Hooks Used
| Hook | Purpose | In ExLib? |
|------|---------|-----------|
| `useExercises.ts` | Categories, list, pagination, filter state, favourites | ✅ Primary |
| `useDashboard.ts` | breaks_today, streak_days, time_moved_minutes | ✅ QuickStats |
| `useAuth.ts` | Plan check for premium gate | ✅ |
| `useFocusTrap.ts` | Modal keyboard trap | ✅ |

### Services (Note: exerciseService.js is dead code in this page)
| File | Purpose | Used? |
|------|---------|-------|
| `exerciseService.js` | Direct Supabase queries for exercises | ❌ Not imported |
| `progressService.js` | Sessions, goals, logs | ❌ Not used |
| `authService.js` | Auth helpers | ❌ Not used |
| `postureApi.js` | Posture score API | ❌ Not used |

### Utility Functions
| Function | Location | Notes |
|----------|----------|-------|
| `themeColorToBg(hex)` | ExerciseLibrary.tsx | DUPLICATE of categoryTheme.ts |
| `themeColorToBadgeBg(hex)` | ExerciseLibrary.tsx | DUPLICATE of categoryTheme.ts |
| `repsLabel(ex)` | ExerciseLibrary.tsx | Format reps/sets/duration display |
| `fmt(sec)` | ExerciseLibrary.tsx | Format mm:ss |
| `ringColor(pct)` | ExerciseLibrary.tsx | Timer ring color |
| `getCategoryTheme()` | `categoryTheme.ts` | Slug → full theme object |
| `deriveCategoryTheme()` | `categoryTheme.ts` | Dynamic hex → theme |
| `useDebounce<T>()` | `useExercises.ts` | 300ms debounce |

### Dependency Tree
```
ExerciseLibrary.tsx
  ├── react (useState, useEffect, useRef, useCallback)
  ├── react-router-dom (useNavigate)
  ├── @tanstack/react-query (useQuery, useMutation)
  ├── hooks/useExercises → lib/api → lib/supabase
  ├── hooks/useDashboard → lib/api → lib/supabase
  ├── hooks/useAuth → store/auth.store (Zustand)
  ├── hooks/useFocusTrap
  ├── lib/api (ROUTES constants)
  ├── lib/queryClient (inv.dashboard)
  └── ExerciseLibrary.css
```

---

## SECTION 2 — PAGE RESPONSIBILITIES

### Should Own
1. Browse & discover all published exercises
2. Search & filter (category, difficulty, equipment, tag, pain area, search term)
3. Favourite toggle (optimistic)
4. Pagination of results
5. **Today's Recommendation hero** (AI or rule-based)
6. **Explore by Category** grid
7. **Recommended for You** (personalized, tabbed)
8. **Completed Recently** section
9. **Continue Workout** (in-progress session resume)
10. **All Exercises** list with sort
11. Exercise playback modal (timer, steps, XP award)
12. Random exercise action
13. Premium content gating

### Should NOT Own
| Feature | Correct Owner |
|---------|--------------|
| Full workout session history | Progress page |
| Progress charts, trend analytics | Progress page |
| Badge showcase | Badges page |
| Challenge enrollment & leaderboard | Challenges page |
| Pain condition detailed management | Pain Conditions page |
| Hydration tracking/logging | Dashboard widget |
| Weekly goal configuration | Settings page |
| AI Coach conversation | AI Health Coach standalone |

---

## SECTION 3 — CURRENT IMPLEMENTATION AUDIT

| Feature | Status | Notes |
|---------|--------|-------|
| **Search** (text, debounced) | ✅ Complete | 300ms debounce, API param |
| Search autocomplete | 🔴 Missing | |
| ⌘K keyboard shortcut | 🔴 Missing | |
| Category filter chips | ✅ Complete | Themed colors, from API |
| Category icon on chips | 🔴 Missing | V2 shows icons |
| Explore by Category grid | 🔴 Missing | Entire section absent |
| Difficulty filter | ✅ Complete | 4-button group |
| Equipment filter | 🔴 Missing | |
| Duration range filter | 🔴 Missing | |
| Pain area filter | 🔴 Missing | |
| Exercise card (grid) | ✅ Complete | Category badge, diff pips, start btn, fav |
| Exercise thumbnail / image | 🔴 Missing | exercise_media table exists, UI ignores it |
| Exercise card completion % ring | 🔴 Missing | V2 shows 75%, 60%, etc. per card |
| NOW PLAYING indicator on card | 🔴 Missing | CSS class exists, never triggered |
| XP badge on card | 🔴 Missing | |
| Continue vs Start state on card | 🔴 Missing | |
| Pagination (Prev/Next) | ✅ Complete | |
| Infinite scroll | 🔴 Missing | |
| Favourites (optimistic toggle) | ✅ Complete | Full TanStack Query pattern |
| Favourites tab in Recommended | 🔴 Missing | |
| Completed Recently section | 🔴 ENTIRELY MISSING | |
| Recommended for You section | 🔴 ENTIRELY MISSING | |
| Today's Recommendation hero | 🔴 ENTIRELY MISSING | |
| Random Break button | ✅ Complete | Picks random from current pool |
| Exercise modal (timer + steps) | 🟡 Partial | Works but no video, no XP, no badge |
| Exercise video / GIF playback | 🔴 Missing | |
| XP award on completion | 🔴 Missing | ROUTES.XP.award defined but never called |
| Badge unlock on completion | 🔴 Missing | |
| Confetti celebration | 🟡 Emoji only | Just 🎉 text |
| Session tracking (create) | 🟡 Partial | Creates session, no session_exercises row |
| progress_logs write on complete | 🔴 Missing | |
| play_count increment | 🔴 Missing | RPC exists, never called |
| Continue Workout card | 🔴 Missing | In-progress sessions never shown |
| Workout queue / playlist | 🔴 Missing | |
| History view | 🔴 ENTIRELY MISSING | |
| AI Recommendations | 🔴 ENTIRELY MISSING | |
| Pain-condition filtering | 🔴 Missing | |
| QuickStats strip | 🟡 Partial | "This Week" = breaks_today × 7 (fake) |
| Today's Progress card (right sidebar) | 🔴 ENTIRELY MISSING | |
| Weekly Challenge card (right sidebar) | 🔴 ENTIRELY MISSING | |
| Hydration stat in hero | 🔴 Missing | |
| Streak in sidebar | 🟡 Partial | Via AppLayout sidebar user-card |
| Leaderboard | 🔴 Missing | |
| Exercise statistics | 🔴 Missing | |
| Premium gating (free plan) | 🟡 Partial | Frontend-only, not API-enforced |
| Exercise images (exercise_media) | 🔴 ENTIRELY MISSING | |
| Tags display | 🔴 Missing | exercise_tags exists, not rendered |
| Sort dropdown | 🔴 Missing | V2 shows "Sort: Recommended" |
| Kebab menu on list rows | 🔴 Missing | |
| Loading skeleton (cards) | ✅ | 8 grey divs |
| Loading skeleton (categories) | 🔴 Missing | Filter jumps |
| Error state (exercises) | 🔴 Missing | Empty silently |
| Error state (categories) | 🔴 Missing | |
| reduce_motion preference | 🔴 Missing | Setting exists in DB, not honoured |
| Focus visible on cards | 🔴 Missing | Cards are divs, not buttons |
| React.memo on ExerciseCard | 🔴 Missing | All 20 cards re-render on any state |
| React.lazy code split | 🔴 Missing | Eagerly imported |

---

## SECTION 4 — SUPABASE AUDIT

### All 36 Tables

| # | Table | Module | Purpose |
|---|-------|--------|---------|
| 1 | `profiles` | Auth | User profile 1:1 with auth.users |
| 2 | `teams` | Teams | Corporate team entities |
| 3 | `team_members` | Teams | User ↔ Team membership |
| 4 | `exercise_categories` | Exercises | 10 categories: name, slug, icon, theme_color, sort_order |
| 5 | `exercises` | Exercises | Core content: slug, name, desc, instructions, steps_json, difficulty, duration_sec, muscle_groups, pain_areas, equipment, is_published, is_featured, min_plan_required, play_count, metadata |
| 6 | `tags` | Exercises | Flat tag catalog |
| 7 | `exercise_tags` | Exercises | Exercise ↔ Tag join table |
| 8 | `exercise_media` | Exercises | Images/video/gif/thumbnail per exercise (url, type, is_primary, sort_order) |
| 9 | `exercise_restrictions` | Exercises | Exercises to avoid per condition (is_blocked, severity) |
| 10 | `user_favourite_exercises` | Exercises | User ↔ Exercise favourites (many-to-many) |
| 11 | `recurrence_rules` | Schedule | iCal-style repeat rules |
| 12 | `workout_plans` | Schedule | Named plan containers |
| 13 | `scheduled_sessions` | Schedule | Individual workout events (status, completed_at, mood) |
| 14 | `session_exercises` | Schedule | Exercises within a session (actual_reps, actual_sets, actual_dur) |
| 15 | `progress_logs` | Progress | Append-only time-series metric entries |
| 16 | `user_metrics` | Progress | Mutable latest-value snapshot per metric |
| 17 | `goals` | Progress | User fitness goals with target/current value |
| 18 | `conditions` | Pain | Master pain condition catalog |
| 19 | `user_conditions` | Pain | User ↔ Condition (severity, is_active) |
| 20 | `badges` | Gamification | Badge catalog (condition_type, condition_value, points, is_secret) |
| 21 | `user_badges` | Gamification | User ↔ Badge earned (trigger_ref, notified) |
| 22 | `user_streaks` | Gamification | current_streak, longest_streak, total_sessions, total_points |
| 23 | `program_templates` | Coaching | Coach-created programs |
| 24 | `program_template_sessions` | Coaching | Sessions within a program template |
| 25 | `coach_assignments` | Coaching | Coach ↔ User assignment |
| 26 | `program_assignments` | Coaching | User enrolled in program (progress_pct) |
| 27 | `user_onboarding` | Onboarding | Step progress, fitness_level, goals, work_setup |
| 28 | `user_settings` | Settings | Notifications, schedule, theme, accessibility, privacy |
| 29 | `notification_preferences` | Settings | Push/email prefs, quiet hours |
| 30 | `subscription_plans` | Billing | Product catalog (stripe_price_id, features[]) |
| 31 | `coupons` | Billing | Discount codes |
| 32 | `payment_methods` | Billing | Stripe PM tokens |
| 33 | `subscriptions` | Billing | Active subscriptions (status, period, stripe_sub_id) |
| 34 | `invoices` | Billing | Billing invoices |
| 35 | `invoice_items` | Billing | Line items per invoice |
| 36 | `payment_transactions` | Billing | Immutable payment ledger |

### Key Indexes for Exercise Library
```sql
idx_exercises_category      ON exercises(category_id)
idx_exercises_difficulty    ON exercises(difficulty)
idx_exercises_published     ON exercises(is_published)
idx_exercises_featured      ON exercises(is_featured)
idx_exercises_display_order ON exercises(display_order)
idx_exercises_plan          ON exercises(min_plan_required)
idx_exercises_name_trgm     ON exercises USING GIN (name gin_trgm_ops)  -- full-text search
idx_exercises_pain_areas    ON exercises USING GIN (pain_areas)
idx_fav_ex_user             ON user_favourite_exercises(user_id)
idx_fav_ex_exercise         ON user_favourite_exercises(exercise_id)
idx_media_exercise          ON exercise_media(exercise_id)
idx_media_primary           ON exercise_media(exercise_id, is_primary)
```

### RLS Policies (Exercise-Related)
| Table | Policy | Rule |
|-------|--------|------|
| `exercises` | `exercises_select_published` | `is_published = TRUE` — public read |
| `exercises` | `exercises_all_admin` | Admin role — full access |
| `exercise_categories` | `categories_public` | `TRUE` — public read |
| `exercise_media` | (implied public read — no explicit restriction in schema) | |
| `exercise_restrictions` | (public read implied) | |
| `user_favourite_exercises` | `fav_own` | `user_id = auth.uid()` — own only |
| `scheduled_sessions` | `sessions_own` | `user_id = auth.uid()` |
| `session_exercises` | `session_exercises_own` | Via parent session ownership |
| `progress_logs` | `progress_logs_own` | `user_id = auth.uid()` |
| `user_metrics` | `user_metrics_own` | `user_id = auth.uid()` |

### RPC Functions
| Function | Purpose | Called? |
|----------|---------|---------|
| `increment_play_count(row_id UUID)` | Atomically increments play_count | ❌ NOT called from frontend |
| `handle_new_user()` | TRIGGER: create profile on auth.users INSERT | ✅ Auto |
| `init_user_data()` | TRIGGER: init settings/streaks/onboarding on profile INSERT | ✅ Auto |
| `set_updated_at()` | TRIGGER: auto-update updated_at | ✅ Auto |

### Realtime Enabled Tables
`scheduled_sessions`, `progress_logs`, `user_badges`, `user_streaks`, `coach_assignments`, `subscriptions`, `invoices`

**Gap**: Exercise Library subscribes to ZERO Realtime channels. No live updates if exercise is completed on another device/tab.

### Tables Connected to Exercise Library (current vs should be)
| Table | Currently Connected | Should Be Connected |
|-------|--------------------|--------------------|
| `exercise_categories` | ✅ Filter chips, badge theming | ✅ |
| `exercises` | ✅ Main list | ✅ |
| `exercise_media` | ❌ Ignored | ✅ Thumbnails, animations, video |
| `exercise_tags` / `tags` | ❌ Not used in UI | ✅ Tag display + filter |
| `exercise_restrictions` | ❌ Not consulted | ✅ Safety filter |
| `user_favourite_exercises` | ✅ Toggle works | ✅ |
| `scheduled_sessions` | 🟡 Created on start/complete | ✅ |
| `session_exercises` | ❌ Never populated | ✅ Needed for exercise tracking |
| `progress_logs` | ❌ Never written | ✅ Time-series completion data |
| `user_streaks` | 🟡 Via useDashboard | ✅ Show in hero |
| `user_metrics` | ❌ Not fetched | ✅ Posture score, recovery, mobility pills |
| `goals` | ❌ Not fetched | ✅ Today's Progress card |
| `user_conditions` | ❌ Not consulted | ✅ Personalized recommendations |
| `conditions` | ❌ Not used | ✅ Pain area filtering |
| `user_badges` | ❌ Not used | ✅ Badge unlock celebration |

---

## SECTION 5 — DATABASE RELATIONSHIP DIAGRAM

```
auth.users (Supabase Auth)
    │
    ▼
profiles
    ├──▶ user_favourite_exercises ◀──────┐
    │                                    │
    ├──▶ scheduled_sessions              │
    │         └──▶ session_exercises ────┤
    │                                    │
    ├──▶ progress_logs ──────────────────┤
    │         └──▶ (exercise_id FK)      │
    │                                    ▼
    ├──▶ user_metrics              exercises
    │                                    │
    ├──▶ goals                           ├──▶ exercise_categories
    │                                    │         (slug, icon, theme_color)
    ├──▶ user_conditions                 │
    │         └──▶ conditions            ├──▶ exercise_media
    │                    └──▶ exercise_restrictions   (video/image/gif/thumbnail)
    │
    ├──▶ user_badges ──▶ badges          ├──▶ exercise_tags ◀── tags
    │
    ├──▶ user_streaks                    └──▶ exercise_restrictions
    │                                              └──▶ conditions
    ├──▶ user_settings
    │
    ├──▶ user_onboarding
    │
    └──▶ subscriptions ──▶ subscription_plans

EXERCISE LIBRARY DATA FLOW:
exercises ──JOIN──▶ exercise_categories (required)
exercises ──LEFT JOIN──▶ exercise_media (optional, for thumbnails/video)
exercises ──LEFT JOIN──▶ exercise_tags → tags (optional, for tag display)
exercises ──LEFT JOIN──▶ exercise_restrictions → conditions (optional, for safety)
profiles ──▶ user_favourite_exercises ◀──▶ exercises  [many-to-many]
profiles ──▶ user_conditions → conditions → exercise_restrictions  [safety path]
profiles ──▶ scheduled_sessions → session_exercises → exercises  [history path]
profiles ──▶ progress_logs (exercise_id)  [completion analytics path]
profiles ──▶ user_streaks  [streak display]
profiles ──▶ user_metrics  [posture/recovery/mobility for hero pills]
profiles ──▶ goals  [today's progress card]
```

---

## SECTION 6 — BACKEND LOGIC

### Exercise Completion Flow
**Current:**
1. `startSessionMutation` → `POST /api/schedule/sessions` → creates `scheduled_sessions { exercise_id, status: 'in_progress' }`
2. Timer runs countdown
3. `complete()` mutation → `PATCH /api/dashboard/sessions/:id/complete { completed_at }` → updates session status to 'completed'
4. Cache invalidation: `inv.dashboard()` refreshes dashboard query

**Missing:**
- `session_exercises` row NOT created (no exercise linkage in session)
- `progress_logs` NOT written (no time-series record for analytics)
- `increment_play_count` RPC NOT called
- XP award NOT triggered (`ROUTES.XP.award` defined but never called)
- Badge check NOT triggered
- Streak update: assumed backend trigger fires, but not verified

### XP System
- `ROUTES.XP.award = '/api/xp/award'` defined in api.js
- `ROUTES.XP.total`, `ROUTES.XP.history` defined
- **NONE are called from ExerciseLibrary.tsx**
- XP values per exercise (e.g. "+80 XP") not stored in `exercises` table — would need `exercises.metadata.xp_reward` or separate column

### Recommendations
- `ROUTES.DASH.aiInsight = '/api/dashboard/ai-insight'` — available but requires non-free plan
- **NOT used in Exercise Library**
- No endpoint exists for `GET /api/exercises/recommended` (exercise-specific recommendations)
- No rule-based fallback (e.g. featured exercises for user's conditions)

### Recently Completed
- `scheduled_sessions` has `completed_at`, `status = 'completed'`
- No endpoint `GET /api/exercises/recently-completed`
- Not queried or displayed on Exercise Library page

### Continue Workout
- `startSessionMutation` creates `in_progress` session
- No query for in-progress sessions on page load
- Abandoned in-progress sessions are never surfaced

### Hydration
- `ROUTES.HYDRATION.today` exists, called in `useDashboard`
- NOT passed to or displayed in ExerciseLibrary

### Streak
- `user_streaks` table has `current_streak`, `longest_streak`
- QuickStats shows streak via `useDashboard().data.stats.streak_days`

### Random Exercise
- ✅ Implemented: picks random from current `exercises.data?.exercises` pool

### Search
- ✅ `pg_trgm` GIN index on `exercises.name`
- ❌ Description, tags, muscle groups not searched

### Favourite
- ✅ Optimistic add/remove with rollback

### Analytics / play_count
- `increment_play_count(row_id UUID)` RPC exists
- NOT called from frontend on exercise open or completion

---

## SECTION 7 — FRONTEND DATA BINDING

| UI Element | State | Query | Realtime | Optimistic | Loading | Error | Empty | Cache |
|-----------|-------|-------|----------|-----------|---------|-------|-------|-------|
| Search input | `useState(search)` | `?search=` | ❌ | N/A | 🟡 | 🟡 | ✅ "No exercises" | placeholderData |
| Category chips | `useState(category)` | `GET /categories` | ❌ | N/A | ❌ no skeleton | ❌ | N/A | Infinity |
| Difficulty buttons | `useState(difficulty)` | param | ❌ | N/A | N/A | N/A | N/A | N/A |
| Exercise grid | from query | `GET /exercises` | ❌ | ❌ | ✅ 8 grey divs | ❌ | ✅ | placeholderData |
| Fav button | `favouritesQuery.data` | `POST/DELETE /favourite` | ❌ | ✅ | N/A | ✅ rollback | N/A | staleTime:0 |
| Modal detail | `useState(modalOpen)` | `GET /exercises/:id` | ❌ | N/A | ✅ "Loading…" | 🟡 shows "—" | N/A | 5min |
| Timer ring | `useState(timeLeft)` | none | N/A | N/A | N/A | N/A | N/A | N/A |
| QuickStats | from `useDashboard` | `GET /dashboard` | ❌ | N/A | ✅ "—" | ✅ "—" | N/A | 30s |
| Hero section | ❌ MISSING | — | — | — | — | — | — | — |
| Category grid | ❌ MISSING | — | — | — | — | — | — | — |
| Recommended section | ❌ MISSING | — | — | — | — | — | — | — |
| Completed Recently | ❌ MISSING | — | — | — | — | — | — | — |
| Progress card | ❌ MISSING | — | — | — | — | — | — | — |
| Weekly Challenge | ❌ MISSING | — | — | — | — | — | — | — |
| Exercise thumbnails | ❌ MISSING | — | — | — | — | — | — | — |
| XP display | ❌ MISSING | — | — | — | — | — | — | — |
| Completion % per card | ❌ MISSING | — | — | — | — | — | — | — |

---

## SECTION 8 — API AUDIT

### Existing Exercise REST Endpoints
| Endpoint | Method | Input | Output | Pagination | Filters |
|----------|--------|-------|--------|-----------|---------|
| `/api/exercises` | GET | `?page, limit, search, category(UUID), difficulty` | `{ exercises[], total, page, limit, total_pages }` | ✅ page-based | category, difficulty, search |
| `/api/exercises/categories` | GET | JWT (optional) | `ExerciseCategory[]` | ❌ | ❌ |
| `/api/exercises/:id` | GET | UUID path | `Exercise` full detail | N/A | N/A |
| `/api/exercises/favourites` | GET | JWT required | `Exercise[]` | ❌ | ❌ |
| `/api/exercises/:id/favourite` | POST | UUID, JWT | void | N/A | N/A |
| `/api/exercises/:id/favourite` | DELETE | UUID, JWT | void | N/A | N/A |

### Missing API Endpoints (Required for V2)
| Missing Endpoint | Required For |
|-----------------|-------------|
| `GET /api/exercises/recommended` | Hero section, Recommended for You section |
| `GET /api/exercises/recently-completed?limit=6` | Completed Recently section |
| `GET /api/exercises/in-progress` | Continue Workout card |
| `GET /api/exercises?sort=trending` | Trending tab |
| `GET /api/exercises?sort=new&days=30` | New tab |
| `GET /api/exercises?pain_area=lower_back` | Pain-area filter |
| `GET /api/exercises?tag=slug` | Tag-based filter |
| `GET /api/exercises/:id/history` | Per-exercise completion history |
| `POST /api/exercises/:id/play-count` | play_count increment |
| `GET /api/user/metrics` | Hero stat pills (posture, recovery, mobility) |

### Session Endpoints Used from ExerciseLibrary
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/schedule/sessions` | POST | Create in-progress session on exercise start |
| `/api/dashboard/sessions/:id/complete` | PATCH | Mark session complete |

### Caching Assessment
| Query | staleTime | Assessment |
|-------|-----------|-----------|
| Categories | `Infinity` | ✅ Correct — static data |
| Exercises list | `placeholderData` | ✅ Smooth filter transitions |
| Exercise detail | `5min` | ✅ Acceptable |
| Favourites | `0` | 🟡 Too aggressive — consider `30s` |
| Dashboard | `30s` | ✅ Acceptable |

**Missing**: No cache prefetch on category hover. No background refresh on window focus for exercises.
