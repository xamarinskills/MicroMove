# Implementation Plan — Premium Exercise Library Redesign (V2)

This plan outlines the steps to overhaul the Exercise Library with the premium visual aesthetics of the target V2 design (`exercise-libraryV2.html`), while preserving all existing REST API data bindings, React Query cache invalidations, and optimistic mutations to avoid regressions.

## Proposed Layout Architecture

To avoid duplicating navigation menus or breaking consistent routing, the new layout will render **inside** the existing `AppLayout` viewport. We will replicate the main content structure (main flow + right sidebar panels) within the `dash-content` scroll area.

```
AppLayout
  └─ dash-main
       └─ dash-content (Scroll viewport)
            └─ ExerciseLibraryShell (2-column layout on desktop)
                 ├─ Main Content (Left Column)
                 │    ├─ In-page Search + Top Bar actions
                 │    ├─ Today's Recommendation Hero (Featured Exercise)
                 │    ├─ Explore by Category Card Grid
                 │    ├─ Recommended for You Snap Row (tabbed)
                 │    ├─ Completed Recently Card Row
                 │    └─ All Exercises (List View / Card Grid)
                 │
                 └─ Side Column (Right Column — floats or stacks on mobile)
                      ├─ Today's Progress Ring Widget
                      └─ Weekly Challenge progress + countdown widget
```

---

## Proposed Changes

### Component Migration & Refactoring

#### [MODIFY] [ExerciseLibrary.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/ExerciseLibrary/ExerciseLibrary.tsx)
- Restructure the JSX layout to match the V2 two-column grid.
- Integrate Framer Motion animations (`staggerContainer`, `staggerItem`, hover spring actions) using existing `motionTokens.ts`.
- Preserved bindings:
  - Text search with debounce and category/difficulty state remains linked to `useExercises()`.
  - Favorites toggle remains bound to `isFavourite` and `toggleFavourite` with optimistic updates.
  - Active exercise modal trigger remains bound to `openExercise`.

#### [NEW] [RecommendationHero.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/ExerciseLibrary/components/RecommendationHero.tsx)
- Large top card matching V2 colors and visual elements.
- Uses `exercises.data.exercises` to dynamically select the featured exercise (filtered by `is_featured: true` or fallback to first card).
- Renders the floating status pills (Posture Score, Recovery %, Mobility %, Hydration) bound to `useDashboard` user metrics.

#### [NEW] [RightSidebar.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/ExerciseLibrary/components/RightSidebar.tsx)
- Replaces standard stats with Today's Progress Card (with a responsive, animated SVG progress ring matching the target 72% design) and the Weekly Challenge Countdown widget.
- Bound directly to `useDashboard` stats to pull workouts today, time moved, and streak days.

#### [NEW] [CategoryGrid.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/ExerciseLibrary/components/CategoryGrid.tsx)
- Renders the 10 large categories with customized, themed circle icon grids.
- Clicking a card updates the active category filter in the main hook (`setCategory(slug)`).

#### [NEW] [ExerciseListRow.tsx](file:///Users/sumit/Documents/Posture/Test/src/pages/ExerciseLibrary/components/ExerciseListRow.tsx)
- Renders the "All Exercises" section in the sleek list-row layout matching the mockup.
- Displays metadata badges (difficulty level, duration) and linear progress bars.

#### [MODIFY] [ExerciseLibrary.css](file:///Users/sumit/Documents/Posture/Test/src/pages/ExerciseLibrary/ExerciseLibrary.css)
- Implement all styling declarations from `exercise-libraryV2.html` (e.g., `--panel-2`, `--panel-3`, `--radius-lg`, `.rec-row`, `.done-card`, `.list-card`, `.progress-ring`).
- Add `@media` queries to ensure smooth wrapping on mobile viewports.

---

## Open Questions

> [!IMPORTANT]
> **Data Binding for Individual Exercise Completion Percentages**
> The V2 list rows show progress bars (e.g., "85% Completed"). Currently, individual completion history for a single exercise isn't computed in the standard database view.
> - **Recommendation**: For this release, we will compute progress by checking if the exercise matches any completed session in `scheduled_sessions` for the day/week, or display a placeholder indicator. Let us know if you prefer a different logic.

---

## Verification Plan

### Automated Verification
- Run compilation checks: `npm run build` or `tsc --noEmit`.
- Run tests (if available) to ensure `useExercises` hook integrations are sound.

### Manual Verification
1. Verify search functionality works with debounce.
2. Confirm clicking category cards filters exercises.
3. Validate adding/removing favorites functions immediately with optimistic feedback.
4. Open the Exercise Playback Modal and complete an exercise to check state synchronization.
