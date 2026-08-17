# MicroMove — Exercise Player (Start Exercise Page) Smoothing Plan

> Generated: July 2026
> Scope: `src/pages/ExercisePlayer/*` (ExercisePlayer.tsx, useExerciseSession.ts, PlayerPanel.tsx, ReadinessPanel.tsx, CoachPanel.tsx, FormCorrectionOverlay.tsx)
> Companion doc: `EXERCISE_VIDEO_INTEGRATION_PLAN.md` (step-by-step video support)
> Baseline audit: `START_EXERCISE_PAGE_AUDIT.md`

---

## 1. Current Flow (as implemented)

```
Idle screen ──"Begin Session"──▶ Mood Before modal ──▶ AI Readiness Check (MediaPipe)
    ──"Start Exercise"──▶ POST /sessions + POST /session_exercises ──▶ Playing (timer)
    ──timer ends / skip──▶ Complete (mood after modal) ──▶ PATCH complete ──▶ Summary
```

Phases live in `useExerciseSession.ts:8-15`:
`idle → mood_before → readiness → playing → paused → complete → summary`

The flow works end-to-end, but there are 3 modal/gate screens before any movement
happens, several latency dead-zones, and no failure recovery.

---

## 2. Priority Matrix

| # | Issue | Priority | Effort | Files |
|---|-------|----------|--------|-------|
| S1 | Timer waits for network before starting | 🔴 P0 | S | `useExerciseSession.ts` |
| S2 | No error UI when session start / complete fails | 🔴 P0 | S | `ExercisePlayer.tsx`, `useExerciseSession.ts` |
| S3 | `rewind10` doesn't recalc `currentStep` | 🔴 P0 | XS | `useExerciseSession.ts` |
| S4 | MediaPipe WASM (~6 MB) loaded cold during readiness | 🔴 P0 | S | `ExercisePlayer.tsx`, `ReadinessPanel.tsx` |
| S5 | 3-gate pre-exercise friction | 🟠 P1 | M | flow-wide |
| S6 | No per-step skip/back — only skip-to-end | 🟠 P1 | S | `PlayerPanel.tsx`, `useExerciseSession.ts` |
| S7 | Two timers visible simultaneously (ring + scrubber) | 🟠 P1 | S | `PlayerPanel.tsx` |
| S8 | Camera stays live during exercise, no privacy indicator | 🟠 P1 | S | `FormCorrectionOverlay.tsx` |
| S9 | "Skip readiness" preference not remembered | 🟠 P1 | XS | `useExerciseSession.ts` |
| S10 | No session resume after page refresh | 🟡 P2 | M | `useExerciseSession.ts` |
| S11 | Duplicated media-resolution logic + silent 404s | 🟡 P2 | XS | `ExercisePlayer.tsx:76`, `PlayerPanel.tsx:67` |
| S12 | Even step-time split; no per-step durations | 🟡 P2 | M | `useExerciseSession.ts:56` |
| S13 | Summary "Continue Next Exercise" goes to library, not next exercise | 🟡 P2 | S | `ExercisePlayer.tsx:313` |
| S14 | Mood-after emoji hard-coded to 😄 on summary | 🟡 P2 | XS | `ExercisePlayer.tsx:299` |

Effort: XS < 1h · S = 1–3h · M = 0.5–1.5 days

---

## 3. P0 — Fix Now

### S1. Optimistic timer start (kill the dead air)

**Problem** — `startSessionMutation.onSuccess` (`useExerciseSession.ts:124-128`) sets
the timer only after **two sequential API calls** (POST sessions → POST
session_exercises). On a slow connection the user presses "▶ Start Exercise" and
stares at a frozen screen.

**Fix**
```ts
const startExercise = useCallback(() => {
  // Start immediately — optimistic
  setTimeLeft(totalSecs)
  startTimer()
  startSessionMutation.mutate()   // network in background
}, [totalSecs, startTimer, startSessionMutation])
```
- `onSuccess` only does `setSessionId(data.id)`.
- `onError` → show a non-blocking toast: "Session tracking unavailable — exercise
  will still run, but XP may not be recorded." Keep the timer running.
- Also parallelise the two POSTs or (better) have the backend accept
  `exercise_id` in `POST /sessions` and create the `session_exercises` row in one
  call/transaction (see `micromove-api/src/routes/schedule.ts`).

### S2. Error state UI

**Problem** — `startError` is returned by the hook (`useExerciseSession.ts:224`) but
never rendered. `completeMutation` failure silently strands the user on the mood
modal with no feedback.

**Fix**
- Add an `ep-toast` component (or reuse app toast) in `ExercisePlayer.tsx`.
- On `completeMutation.onError`: keep the modal open, show "Couldn't save your
  session — Retry / Save Later". "Save Later" queues the completion payload in
  `localStorage` and flushes on next app load.
- Disable the "Save & See Results →" button while `isCompleting` (currently not
  wired — button is always enabled).

### S3. `rewind10` step desync

**Problem** — `useExerciseSession.ts:102-104` adds 10s to `timeLeft` but never
recomputes `currentStep`, so the step card / video / voice cue stay ahead.

**Fix**
```ts
const rewind10 = useCallback(() => {
  setTimeLeft(prev => {
    const next = Math.min(prev + 10, totalSecs)
    const elapsed = totalSecs - next
    setCurrentStep(Math.min(Math.floor(elapsed / secsPerStep), steps.length - 1))
    return next
  })
}, [totalSecs, secsPerStep, steps.length])
```
Also reset `lastSpokenStepRef` in `ExercisePlayer.tsx:144` when step decreases so
the voice cue replays.

### S4. Preload MediaPipe during the mood modal

**Problem** — the ~6 MB Pose WASM bundle downloads only when `ReadinessPanel`
mounts, so the readiness screen shows a stalled camera for several seconds.

**Fix**
- When phase enters `mood_before`, fire `import('@mediapipe/pose')` (dynamic
  import warms the module + WASM fetch) and request `getUserMedia` permission in
  parallel. Store into the existing `sharedPoseRef` / `sharedCameraRef`
  (`ExercisePlayer.tsx:65-66`).
- By the time the user picks a mood, the camera is already live → readiness check
  feels instant.
- Keep the lazy-load rule from the audit: never load WASM on page mount, only
  once the user commits (`beginFlow`).

---

## 4. P1 — Friction & Polish

### S5. Collapse the 3-gate pre-exercise funnel

Current: Begin → mood modal → readiness → Start = **4 clicks minimum** before
movement.

**Target flow**
```
Idle ──"Begin"──▶ Combined "Get Ready" screen ──(auto)──▶ Playing
```
- Merge mood-before into the readiness screen: small emoji row at the top of the
  left panel ("Feeling? 😣😕😐🙂😄 — optional") instead of a blocking modal.
  `mood_before` is captured silently if skipped (matches audit §12).
- When all 7 checks pass, show a **3-2-1 auto-start countdown** instead of
  requiring another button press (with a "cancel" link). `ReadinessPanel` already
  fires `onAllPassedChange(true)` — hook the countdown there.
- Result: 1 click (Begin) + optional mood tap → exercising.

### S6. Per-step navigation

`PlayerPanel.tsx:208` only offers "skip to complete". Add:
- `nextStep()` / `prevStep()` in the hook: set `timeLeft` to the boundary of the
  adjacent step (`totalSecs - stepIndex * secsPerStep`) and update `currentStep`.
- Small "‹ step" / "step ›" buttons flanking the play button, plus make each step
  card in the strip clickable (`ep-step-card` → `onClick={() => goToStep(i)}`).
- This is also required for video mode (companion doc): users must be able to
  replay a step's video.

### S7. One source of progress truth

The header timer ring (`PlayerPanel.tsx:112-140`) and the media-overlay scrubber
(`PlayerPanel.tsx:172-186`) both animate during playback (flagged in audit §12).
- During `playing/paused`: keep the **scrubber + "Step X / N"** as the primary
  progress UI; shrink the ring to a compact mm:ss chip in the header (no ring
  animation).
- During `readiness`: show the ring as a static "Ready — 15:00" preview only.

### S8. Camera privacy affordances

During `playing`, `useFormCorrection` keeps the webcam active for form
correction with no persistent indicator.
- Add a small pulsing "● Camera on — form check active" pill on the
  `FormCorrectionOverlay` with an instant **camera off** toggle that stops
  tracks (`sharedCameraRef.current.getTracks().forEach(t => t.stop())`) and
  degrades gracefully (coach messages become generic step cues).
- Persist the choice per user in `user_settings` (verify/add
  `posture_check_enabled` per audit §11).

### S9. Remember "Skip readiness"

`skipReadiness` (`useExerciseSession.ts:168-171`) works but users must click it
every session.
- After 2 consecutive skips, ask once: "Always skip the camera check?" → persist
  to settings. Respect it in `submitMoodBefore` (jump straight to
  `startExercise`).

---

## 5. P2 — Structural Improvements

### S10. Session resume
- On `startSessionMutation.onSuccess`, write `{ sessionId, exerciseId, startedAt,
  totalSecs }` to `sessionStorage`.
- On mount, if a record exists and `startedAt + totalSecs > now`, offer
  "Resume session? (X:XX remaining)". Otherwise PATCH the orphaned session to
  `abandoned` (needs a small API addition) and clear the record.

### S11. Deduplicate media resolution
Identical slug→local-asset logic exists in `ExercisePlayer.tsx:76-83` and
`PlayerPanel.tsx:67-74`. Extract to `src/pages/ExercisePlayer/lib/media.ts`:
```ts
export function resolveExerciseImage(exercise?: Exercise): string { … }
```
Add an `onError` fallback on the `<img>` so a missing local asset falls back to
`primaryMedia.url` instead of a broken image. (This helper is extended for video
resolution in the companion doc.)

### S12. Per-step durations
`secsPerStep = totalSecs / steps.length` (`useExerciseSession.ts:56`) assumes all
steps are equal. Extend `steps_json` items to optionally carry `duration_sec`:
```json
[{ "order": 1, "text": "…", "duration_sec": 20 }, …]
```
Fallback to even split when absent — no migration needed (JSONB). Timer maps
elapsed time onto cumulative step boundaries. Step-video durations (companion
doc) can auto-populate these values.

### S13. Real "Continue Next Exercise"
`ExercisePlayer.tsx:310-317` — both summary CTAs navigate to `/exercises`. Fetch
1 recommendation (same category, not completed today) and navigate to
`/exercises/:id/play` directly. Fall back to library if none.

### S14. Show actual mood-after
`ExercisePlayer.tsx:299` hard-codes 😄. `moodAfter` already exists in the hook —
return it and render `MOOD_EMOJIS[moodAfter - 1]`.

---

## 6. Recommended Sequencing

| Sprint | Items | Outcome |
|--------|-------|---------|
| 1 | S1, S2, S3, S4 | No dead air, no silent failures, correct rewind, instant camera |
| 2 | S5, S6, S7 | 1-click start, step navigation, single progress model |
| 3 | Video integration (companion doc) + S12 | Step-by-step videos with per-step timing |
| 4 | S8, S9, S11, S14 | Privacy polish, preference memory, cleanup |
| 5 | S10, S13 | Resume, smart next-exercise |

Video integration is deliberately scheduled after S6 (per-step navigation) — the
video player depends on step-jump controls.

---

## 7. Verification Checklist

```
[ ] Pressing Start begins the timer within 100ms regardless of network
[ ] Airplane-mode start shows a toast; exercise still runs
[ ] Rewind 10s moves the step card, video, and voice cue back together
[ ] Readiness camera live < 1s after mood screen (warm WASM)
[ ] Max 1 required click between Idle and Playing (mood optional)
[ ] Step cards clickable; ‹ › buttons jump steps correctly
[ ] Only one animated progress indicator visible during playback
[ ] Camera-off toggle stops all MediaStream tracks (check via chrome://media)
[ ] Refresh mid-session offers resume; declining marks session abandoned
[ ] Complete failure offers Retry / Save Later; localStorage queue flushes
[ ] All new interactive elements have data-testid (Playwright)
```

---

*End — Exercise Player Smoothing Plan v1.0*
