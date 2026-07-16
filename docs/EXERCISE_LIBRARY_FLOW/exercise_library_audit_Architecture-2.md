# MicroMove — Exercise Library Architecture Audit (Part 2 of 2)
> **Sections 9–16**: Animation System, Design System, Gap Analysis, Premium Experience, New Components, Production Readiness, Future Roadmap, Implementation Roadmap
> **Status**: READ-ONLY — No files modified | Date: 2026-06-30

---

## SECTION 9 — ANIMATION SYSTEM

### Current Animation State (ExerciseLibrary.tsx)
- **Framer Motion**: Zero usage in `ExerciseLibrary.tsx` despite the library being configured and imported in `AppLayout.tsx`.
- **CSS Transitions**: 100% of current animations are simple CSS transitions defined in `ExerciseLibrary.css`.

### Current CSS Transitions Inventory
| Selector | Transition Property | Behavior |
|----------|---------------------|----------|
| `.filter-chip` | `border-color 0.2s` | Hover border fade |
| `.ex-card` | `border-color 0.2s, box-shadow 0.2s` | Card hover border/shadow lift |
| `.ex-card-fav` | `color 0.15s, transform 0.15s` | Star click pop |
| `.ex-search` | `border-color 0.2s` | Search input focus glow |
| `.modal-overlay` | `opacity 0.32s` (CSS-driven inline modal) | Background fade |
| `.modal-content` | `transform 0.32s` | Card slide-in from bottom |

### AppLayout Motion Tokens (Available in `motionTokens.ts`)
The project contains pre-defined motion tokens that **should** be used to create a premium feel, but are currently ignored in the Exercise Library:
- `springToken`: `stiffness: 260, damping: 24` — perfect for card bounces and spring modals.
- `transitionFast`: `duration: 0.12, ease: 'easeOut'` — for hover states.
- `transitionMedium`: `duration: 0.22, ease: [0.25, 1, 0.5, 1]` — for general transitions.
- `transitionPremium`: `duration: 0.32, ease: [0.25, 1, 0.5, 1]` — for section changes and layout shifts.
- `transitionHero`: `duration: 0.45, ease: [0.25, 1, 0.5, 1]` — for large hero expansions.
- `staggerContainer`: `staggerChildren: 0.08` — to animate card grids sequentially.
- `staggerItem`: `{ opacity: 0 -> 1, y: 16 -> 0 }` — for card entrance animations.
- `cardHover`: `y: -4, scale: 1.01, glow shadow` — hover elevation.
- `buttonHover`: `scale: 1.03, y: -1` — CTA elevation.

### Target V2 Animation Specifications
To achieve the premium redesign target, we need to implement the following Framer Motion animations:
1. **Grid Entrance Stagger**: Apply `staggerContainer` to the exercise list and `staggerItem` to each `ExerciseCard` so cards float in sequence.
2. **Hero Radial Glow**: Behind the featured exercise, a slow pulsing radial gradient glow.
3. **Hero Ring Rotation**: A rotating SVG border behind the featured exercise figure (`@keyframes spin` running infinite).
4. **Category Card Hover Lift**: A gentle scale up (`1.03`) and translation (`y: -4`) with an accent border glow.
5. **Horizontal Scroll Snap Carousel**: Slide transitions with spring physics.
6. **Today's Progress Goal Ring**: Re-draw the SVG circle and animate `stroke-dashoffset` from empty to 72% on mount.
7. **Now Playing Pulse**: Active exercise card has a pulsing green beacon (`box-shadow` ripple).
8. **Timer SVG Progress**: Timer circle in modal should animate its stroke smoothly corresponding to `timeLeft`.
9. **Confetti Celebration**: Canvas-confetti on 100% timer completion.

---

## SECTION 10 — DESIGN SYSTEM

### Font Family Mappings
- **Existing typography** (`index.css`):
  - Headings: `--font-display: 'Syne', sans-serif`
  - Body text: `--font-body: 'DM Sans', sans-serif`
- **V2 additions** (as scoped additions to `:root`):
  - `--dv2-font-display: 'Plus Jakarta Sans', Inter, sans-serif`
  - `--dv2-font-body: 'Inter', sans-serif`
  - `--dv2-font-mono: 'JetBrains Mono', monospace`

### Scoped V2 Design Token Alignment
| Existing Token | Value | V2 Token Equivalent | Implementation Plan |
|----------------|-------|---------------------|---------------------|
| `--bg` | `#07080D` | `--bg` | Keep unchanged |
| `--surface` | `#0F1118` | `--panel: #0E1018` | Alias or add `--panel` |
| N/A | New Layer | `--panel-2: #11141C` | Add to `index.css` |
| `--card` | `#13161F` | `--panel-3: #161A24` | Add to `index.css` |
| `--border` | `rgba(255,255,255,.07)`| `--border: #1E212C` | Add slightly brighter V2 border |
| N/A | Subtle Border| `--border-soft: #191C26`| Add |
| `--accent` | `#C8F135` | `--lime` | Map to lime green |
| N/A | Lime opacity | `--lime-dim: rgba(200,241,53,.14)` | Add |
| `--muted` | `#6B7280` | `--muted-2` | Map |
| N/A | Light grey | `--muted: #9AA0AE` | Add |
| `--accent3` | `#F1358C` | `--pink` | Map |

### Component Style Specifications (V2 Reference)
- **Category Explorer Cards**:
  - Background: `var(--panel-2)`
  - Border: `1px solid var(--border-soft)`
  - Corner Radius: `14px`
  - Icon Container: circular, colored background matched to category slug (using `categoryTheme.ts`).
- **Recommended Exercise Cards**:
  - Background: `var(--panel-2)`
  - Corner Radius: `20px`
  - Progress Ring: `SVG` layout showing progress percent.
- **Done/Completed Cards**:
  - Background: `var(--panel-2)`
  - Corner Radius: `14px`
  - Visual: Green checkmark overlay over thumbnail placeholder.
- **Right Sidebar Widgets**:
  - Background: `linear-gradient(180deg, var(--panel-2) 0%, rgba(17,20,28,0.5) 100%)`
  - Border: `1px solid var(--border-soft)`
  - Corner Radius: `20px`
  - Padding: `24px`

---

## SECTION 11 — TARGET UI GAP ANALYSIS (Current vs V2)

### Structure & Layout Gaps
- **Page Layout**: Current page has a single-column layout. The V2 reference layout uses a **two-column desktop layout**:
  - Left column (Main Flow): Hero banner, Category Explorer, Recommended row, Completed Recently row, and All Exercises grid/list.
  - Right column (Sidebar Panel): Today's Progress widget, Weekly Challenge widget.
- **Topbar**: The current topbar is empty except for the "Start Break" button and notification bell. V2 puts a Command Palette search input (⌘K) right in the topbar.

### Feature & Interaction Gaps
1. **Explore by Category Grid**: Currently categories are just filter chips. V2 has an interactive grid of 10 large visual category cards.
2. **Recommended for You Carousel**: A dedicated horizontal scrolling list filtered by user-profile pain conditions and user history.
3. **Completed Recently Grid**: Horizontal scroll row showing the last 6 completed exercises for the day with "+XP" tags.
4. **All Exercises list-format**: Currently, exercises are displayed as cards. V2 specifies a vertical list row format showing:
  - Small category thumbnail/emoji container
  - Exercise title & short description snippet
  - Difficulty/duration badges
  - Interactive linear progress bar showing individual completion history
  - Kebab menu icon for scheduling actions
5. **Interactive Tabs**: "Recommended" section has tabs for: *All*, *Trending*, *New*, *Favorites*. Currently, no tabs exist.
6. **Command Palette (⌘K)**: Quick global search trigger.

### Data Model & Binding Gaps
- **User Metrics**: Posture Score (88), Recovery (86%), Mobility (94%) displayed in the hero section are not bound to any API query.
- **Hydration Stats**: Pill showing `2.1L / 3.0L` is missing.
- **Workout Streak**: "3 Day Streak" + "3,820 XP" display on sidebar.
- **Challenge Progress**: Weekly challenge countdown clock (ticking live) and progress bar (`9/15 completed`).

---

## SECTION 12 — PREMIUM EXPERIENCE (Inspiration Analysis)

### Elecctro.com Influence (Layered Depth & Glowing Gradients)
- **Hero Radial Glow**: Behind the primary visual in the recommendation hero, we will apply a radial gradient that fades into the dark surface.
  ```css
  background: radial-gradient(100% 120% at 75% 0%, rgba(200, 241, 53, 0.12), transparent 60%);
  ```
- **Float Animations**: Floating stat pills (Posture, Recovery) will have a subtle CSS y-axis translate loop to simulate floating in space.
  ```css
  @keyframes float {
    0% { transform: translateY(0px); }
    50% { transform: translateY(-6px); }
    100% { transform: translateY(0px); }
  }
  ```

### NetEase (test.nie.163.com) Influence (Micro-Particles & Focus Rings)
- **Slow Rotating SVG Border**: The V2 HTML reference includes `.hero-visual .ring` — a circular track around the exercise figure. We will animate this SVG circle to slowly rotate over 20 seconds.
- **Glassmorphism Overlay**: Stat pills should have:
  ```css
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  ```

### Jeton.com & Digitalists.at Influence (Typography & Metric Progress)
- **Goal Completion SVG Ring**: Right sidebar widget uses a circular progress ring. On mount, it should animate the `stroke-dashoffset` using a Framer Motion spring to draw attention to the score (e.g. 72%).
- **Ticking Countdown**: Weekly Challenge countdown should display ticking days, hours, and minutes dynamically.

---

## SECTION 13 — NEW COMPONENTS REQUIRED

To implement this redesign cleanly, we must split the monolith `ExerciseLibrary.tsx` and build the following modular components:

### 1. Structure & Layout
- `ExerciseLibraryShell.tsx`: Container component managing the 2-column grid layout.
- `RightSidebarPanel.tsx`: The side panel enclosing the progress and challenge widgets.

### 2. Today's Recommendation (Hero)
- `RecommendationHero.tsx`: Large visual card with gradient background.
- `HeroStatPill.tsx`: Floating indicator pill (Posture, Recovery, Mobility, Hydration).
- `HeroRotatingRing.tsx`: Animated circular background vector.

### 3. Category Explorer
- `CategoryExplorer.tsx`: Section container and grid layout.
- `CategoryCard.tsx`: Individual category cards with custom category-themed backgrounds.

### 4. Recommended / Carousels
- `RecommendedSection.tsx`: Tab-bar + horizontal scroll row.
- `RecommendedTabBar.tsx`: Filters row (*All*, *Trending*, *New*, *Favorites*).
- `ExerciseCardCompact.tsx`: Narrower vertical cards with SVGCircleProgress indicators.

### 5. Completed Recently
- `CompletedRecentlySection.tsx`: Horizontal scroll container.
- `CompletedExerciseCard.tsx`: Thumbnail + Green check overlay + Title + XP badge.

### 6. All Exercises List
- `AllExercisesSection.tsx`: Search bar, filter chips, sort dropdown, and list.
- `ExerciseListRow.tsx`: Flat table-row layout with linear progress bar, start button, and kebab menu.

### 7. Core UI Indicators (Meta)
- `ProgressRing.tsx`: Custom SVG progress circle with spring animation.
- `XPBadge.tsx`: Lightning bolt + "+80 XP" label.
- `DifficultyPips.tsx`: 1, 2, or 3-dot complexity indicators.
- `TimerRing.tsx`: Reusable countdown timer ring.

### 8. Modals
- `ExerciseModal.tsx`: Extracted modal code to a clean, isolated component.
- `CommandPalette.tsx`: Global search popover.
- `CelebrationView.tsx`: Done screen with confetti integration.

---

## SECTION 14 — PRODUCTION READINESS

### Security & Plan Authorization
- **JWT Middleware**: Verify that REST endpoints (`GET /api/exercises/recommended`, etc.) pass the Supabase JWT.
- **Premium Check**: Currently, index >= 15 exercises are locked on the client side only. The backend must validate user subscription tier on `POST /api/schedule/sessions` and `GET /api/exercises/:id`.

### Error Handling & Skeletons
- **Fetch Fallbacks**: If the recommended list fails to load, the section should fallback to showing popular exercises from cache.
- **Category Explorer Skeletons**: Category cards need shimmer skeleton placeholders (`@keyframes shimmer`) to prevent layout shifts.

### Realtime State Synchronisation
- **Realtime Listener**: Use `supabase.channel` inside the Exercise Library to listen to updates in the `scheduled_sessions` table.
- If a session is marked complete via a mobile device/browser extension, the page should automatically invalidate queries and update Today's Progress stats in real-time.

### Accessibility (a11y)
- **Keyboard Navigation**: All exercise list rows and category explorer cards must be semantic HTML `button` elements (or contain `role="button"` with `onKeyDown` listeners).
- **Aria Labels**: Add descriptive `aria-label` for favourite stars ("Add to favorites", "Remove from favorites").
- **Motion Reduction**: Read `user_settings.reduce_motion` from the profile query, or use CSS media query `@media (prefers-reduced-motion: reduce)` to disable rotating rings and card hover float effects.

### Code Splitting
- The new `ExerciseLibraryV2` should be lazy loaded in the router:
  ```tsx
  const ExerciseLibrary = React.lazy(() => import('./pages/ExerciseLibrary/ExerciseLibraryV2/ExerciseLibraryV2'));
  ```

---

## SECTION 15 — FUTURE ROADMAP SUPPORT

The layout design must directly accommodate the following features planned for the future:

1. **AI Health Coach Integration**: The `RecommendationHero` eyebrow text is configured to display "AI Recommendation for your lumbar compression" when active.
2. **Webcam Posture Assessment**: The "Posture Score" hero pill will serve as the entry point to launch the posture scan modal.
3. **Multi-exercise Workouts**: The grid/list CTAs will change from "Start" to "Queue" or "Add to Session" if the user has a workout builder active.
4. **Pain Condition Restrictions**: Safely exclude exercises flagged in `exercise_restrictions` based on active user conditions automatically.

---

## SECTION 16 — IMPLEMENTATION ROADMAP

### Milestone 0: API & DB Seed (Backend)
- Implement `GET /api/exercises/recommended` matching user pain points.
- Implement `GET /api/exercises/recently-completed` query.
- Add `xp_reward` and `thumbnail_url` columns to `exercises` table.
- *Timeline*: 2 days | *Risk*: Low

### Milestone 1: CSS Framework & Layout Setup
- Declare V2 CSS design tokens in `index.css`.
- Implement `ExerciseLibraryShell.tsx` and empty `RightSidebarPanel.tsx`.
- Refactor routing to lazy load the new folder.
- *Timeline*: 1 day | *Risk*: Low

### Milestone 2: Hero & Sidebar Widgets
- Implement `RecommendationHero.tsx` with animated floating pills.
- Build `TodaysProgressCard.tsx` (animated SVG ring) and `WeeklyChallengeCard.tsx` (countdown clock).
- Bind stats to `useDashboard` hook.
- *Timeline*: 2 days | *Risk*: Medium (SVG geometry animation)

### Milestone 3: Explorer grids & rows
- Build `CategoryExplorer.tsx` and mapping.
- Implement `RecommendedSection.tsx` (horizontal snap carousel).
- Build `CompletedRecentlySection.tsx`.
- *Timeline*: 2 days | *Risk*: Low

### Milestone 4: All Exercises list-format & Search
- Refactor search debouncer.
- Build `ExerciseListRow.tsx` containing inline linear progress bars.
- Add Sort dropdown selector.
- *Timeline*: 2 days | *Risk*: Low

### Milestone 5: Timer & Celebration Refactor
- Extract `ExerciseModal.tsx` from monolith.
- Build Canvas Confetti custom animation for Done view.
- Connect complete event to XP reward endpoint.
- *Timeline*: 1 day | *Risk*: Low

---
*Generated: 2026-06-30 | Audit by Antigravity AI*
