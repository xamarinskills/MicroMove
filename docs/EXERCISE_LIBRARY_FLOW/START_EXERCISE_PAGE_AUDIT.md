# MicroMove — Start Exercise Page: Full Audit & Development Plan

> Generated: July 2026  
> Source: Live Supabase DB (`yibuufuvvxdlltagsaex`) + screenshot analysis  
> Page: `start-exercise.html` (State 2 of the Exercise Player flow)

---

## 1. Main Job of This Page

The Start Exercise page is a **3-phase cinematic session wrapper**:

| Phase | Label | What happens |
|-------|-------|-------------|
| 1 | AI Readiness Check | MediaPipe scans the user via webcam → validates 7 posture conditions → approves or coaches |
| 2 | Learn & Perform | Full video/illustration player with live step guidance, muscle map, AI coach sidebar |
| 3 | Complete & Track | XP award, badge unlock, progress_log INSERT, streak update, mood capture |

This is the **highest-value interaction in the app** — it's where all the upstream work (categories, scheduling, conditions, gamification) finally fires and converts into measurable health outcomes.

---

## 2. What's Already Implemented (DB-verified)

| Item | Status | Evidence |
|------|--------|----------|
| 50 exercises, all published | ✅ Ready | `exercises` = 50 rows, `is_published` = true for all |
| All exercises have `steps_json` | ✅ Ready | 50/50 steps_json populated (5 steps each, ordered) |
| All exercises have `muscle_groups[]` | ✅ Ready | e.g. `erector_spinae`, `multifidus`, `diaphragm` |
| All exercises have `pain_areas[]` | ✅ Ready | e.g. `Lower Back`, `Disc Compression` |
| `exercise_media` with real Supabase Storage URLs | ✅ Ready | 70 rows, real `*.webp` URLs confirmed |
| `metadata.calories`, `metadata.desk_friendly`, `metadata.met` | ✅ Ready | Both exercises sampled confirm calories + MET |
| `exercise_restrictions` (safety rules) | ✅ Ready | 98 rows linking exercises → conditions |
| `user_conditions` | ✅ Partial | 1 row only — needs onboarding to populate |
| `handle_session_completion` Postgres trigger | ✅ Ready | Confirmed function exists |
| `increment_play_count(row_id uuid)` RPC | ✅ Ready | Confirmed function exists |
| `update_user_streak_xp()` trigger | ✅ Ready | Confirmed function exists |
| `ai_insights` table | ✅ Partial | 4 rows, schema: `region, insight_text, recommendations JSONB, expires_at` |
| XP transactions | ✅ Partial | 29 rows in `xp_transactions` |
| `scheduled_sessions` (77 rows) | ✅ Ready | Schema has `status`, `mood_before`, `mood_after`, `completed_at` |
| `progress_logs` (138 rows) | ✅ Ready | Schema: `user_id, session_id, exercise_id, metric, value, unit, recorded_at` |

---

## 3. What's Partially Implemented

| Item | Gap | Risk |
|------|-----|------|
| `session_exercises` | **0 rows** against 77 `scheduled_sessions` | 🔴 CRITICAL — player will show empty exercise list |
| `goals` table | **0 rows** — no active goals to drive progress context | 🟡 Medium |
| `ai_insights` | Only 4 rows, `expires_at` not enforced in UI | 🟡 Medium |
| `user_conditions` | Only 1 row — exercise restriction filtering only works for 1 user | 🟡 Medium |
| `user_settings.posture_check_enabled` | Field may not exist — needs verification | 🟡 Medium |

---

## 4. What the Page Needs — Component Breakdown

### Left Panel: AI Readiness Check
```
┌─────────────────────────┐
│ 🛡 AI READINESS CHECK   │
│ Checklist (7 items):    │
│   ✓ Face Visible        │  ← MediaPipe: landmark 0 (nose) visibility > 0.7
│   ✓ Upper Body Visible  │  ← MediaPipe: landmarks 11,12 (shoulders) visible
│   ✓ Good Lighting       │  ← ImageData brightness heuristic (avg pixel > 60)
│   ✓ Body Centered       │  ← nose.x within 0.35–0.65 of frame width
│   ✓ Sitting Posture     │  ← nose.y < shoulder avg Y (head above shoulders)
│   ✓ Camera Angle        │  ← shoulder tilt < 0.06 (level)
│   ✓ Distance OK         │  ← face bounding box area between 5%–25% of frame
│                         │
│ ✅ Ready to Exercise!   │
│    Perfect posture      │
│ [LIVE camera feed]      │  ← getUserMedia() + MediaPipe Pose at 30fps
│ [Recheck Posture 🔄]    │
│ Privacy note            │
└─────────────────────────┘
```

### Centre Panel: Exercise Player
```
┌──────────────────────────────────────────────────────┐
│ [Icon] Upper Body Stretch   [ⓘ Info] [♡]            │
│ ⏱ 15 MIN  📊 Easy  🔥 75 kcal                        │
│                                                      │
│ ┌──────────────┐  [Main video/illustration]  ┌─────┐│
│ │ Front View   │                             │Neck ││
│ │ Body diagram │                             │Shldr││
│ │ (SVG muscle  │                             │Back ││
│ │  highlight)  │                             └─────┘│
│ └──────────────┘                                    │
│                                                      │
│ ▶ 02:35 ──●──────────── ↺10  ⏸  10↻ 15:00 1.0x ⛶  │
│                                                      │
│ [Step 1] [Step 2] [Step 3] [Step 4] [Step 5] [+]   │
│ Neck     Shoulder Chest  Arm   Upper  Cool          │
│ Stretch  Roll     Opener Stretch Back  Down         │
│ 02:30    02:10    02:30  02:30  02:30  03:30        │
│                                                      │
│ ⏱ 15:00  🔥 75 kcal  ↕ 6 exercises  📊 Easy        │
│                                                      │
│ [🤸 AI Bar] Adjust your posture — straighten back   │
└──────────────────────────────────────────────────────┘
```

### Right Panel: AI Coach
```
┌──────────────────────────┐
│ ✨ AI COACH              │
│ ┌────────────────────┐   │
│ │ "Great choice! 👏  │   │  ← Gemini 2.0 Flash response
│ │  Follow along...   │   │
│ │  I'm here for you!"│   │
│ └────────────────────┘   │
│ [🤖 AI avatar]           │
│ [Audio waveform]         │
│                          │
│ ── POSTURE RESET ──      │
│ Upper Body Stretch       │
│ [description]            │
│ ┌────────────────────┐   │
│ │   1:00  READY      │   │  ← SVG countdown ring
│ └────────────────────┘   │
│ 1. Stand or sit tall.    │
│ 2. Slide shoulder blades │
│ 3. Hold 10 seconds.      │
│ ...                      │
│                          │
│ [▶ Start Exercise] ←──── │  ← Final CTA
└──────────────────────────┘
```

---

## 5. AI Architecture Recommendation

### Decision: MediaPipe Pose + Gemini 2.0 Flash (Hybrid)

```
┌─────────────────┐     30fps    ┌──────────────────────┐
│  Webcam Feed    │ ──────────── │  MediaPipe Pose       │
│  getUserMedia() │              │  (Browser WASM)       │
└─────────────────┘              │  • 33 landmarks       │
                                 │  • 7 readiness checks │
                                 │  • FREE, client-side  │
                                 │  • 0ms latency        │
                                 └──────────┬───────────┘
                                            │ Posture FAIL
                                            │ (once per 4 sec)
                                            ▼
                                 ┌──────────────────────┐
                                 │  Gemini 2.0 Flash     │
                                 │  (Server proxy)       │
                                 │  • 1 still frame      │
                                 │  • Natural language   │
                                 │  • "Sit up straight"  │
                                 │  • ~$0.001/session    │
                                 └──────────┬───────────┘
                                            │ Text response
                                            ▼
                                 ┌──────────────────────┐
                                 │  AI Coaching Bar      │
                                 │  + Right Panel Chat   │
                                 └──────────────────────┘
```

### 7 MediaPipe Readiness Checks

| Check | MediaPipe Logic | Threshold |
|-------|-----------------|-----------|
| Face Visible | `landmarks[0].visibility` (nose) | > 0.70 |
| Upper Body Visible | `landmarks[11].visibility + landmarks[12].visibility` (shoulders) avg | > 0.70 |
| Good Lighting | Canvas ImageData avg RGB brightness | > 60 / 255 |
| Body Centered | `landmarks[0].x` (nose x) | 0.30 – 0.70 |
| Sitting Posture | `landmarks[0].y < avg(landmarks[11].y, landmarks[12].y) - 0.08` | Boolean |
| Camera Angle | `abs(landmarks[11].y - landmarks[12].y)` | < 0.06 |
| Distance OK | Face bounding box as % of frame | 4% – 28% |

### Gemini 2.0 Flash Prompt Template
```
System: You are a friendly wellness coach for desk workers in the MicroMove app.
        Keep all responses under 25 words. Be encouraging, never alarming.
        
User prompt: "User is starting [exercise.name] ([exercise.category]).
              Analyse their posture in this image.
              Tell them ONE thing to adjust, or say they look ready."

Input: { image: base64_still_frame_512x512, exercise: { name, category, pain_areas } }
Output: Plain text string, max 25 words.
```

**Gemini Proxy Rule:** API key lives in server `.env` ONLY. Client sends frame to `POST /api/ai/posture-check`. Express calls Gemini. Never expose key to browser.

---

## 6. Database Tables Needed (with status)

```
exercises ──────────────────── ✅ 50 rows, fully seeded
  │ id, name, steps_json, muscle_groups[], pain_areas[], 
  │ duration_sec, difficulty, metadata.calories, metadata.met
  │
  ├── exercise_media ─────────── ✅ 70 rows, real Supabase Storage URLs
  │     exercise_id, url (webp), type, is_primary
  │
  ├── exercise_categories ────── ✅ 10 rows (icon, theme_color, sort_order)
  │
  └── exercise_restrictions ──── ✅ 98 rows (exercise_id, condition_id, is_blocked)
        │
        └── conditions ───────── ✅ 30 rows (pain conditions)
              │
              └── user_conditions ─── ⚠️ 1 row (needs onboarding to grow)

scheduled_sessions ──────────── ✅ 77 rows (but hollow — no exercises attached)
  │ user_id, title, status, scheduled_at, mood_before, mood_after
  │
  └── session_exercises ──────── ❌ 0 rows (CRITICAL GAP)
        session_id, exercise_id, sort_order, reps, sets, duration_sec,
        completed, actual_reps, actual_sets, actual_dur, metadata

progress_logs ───────────────── ✅ 138 rows (append-only, never UPDATE)
  user_id, session_id, exercise_id, metric, value, unit, recorded_at

ai_insights ─────────────────── ⚠️ 4 rows (expires_at not enforced)
  user_id, region, insight_text, recommendations JSONB, expires_at

xp_transactions ─────────────── ✅ 29 rows
user_streaks ────────────────── ✅ exists (update_user_streak_xp trigger)
badges / user_badges ───────── ✅ 58/9 rows
goals ───────────────────────── ❌ 0 rows
```

---

## 7. Postgres Functions (Live — Do Not Duplicate in Express)

| Function | Purpose | Called when |
|----------|---------|-------------|
| `handle_session_completion()` | Awards XP, checks badge unlocks, updates streak | Session marked complete |
| `increment_play_count(uuid)` | Increments `exercises.play_count` | Any Start press |
| `update_user_streak_xp()` | Updates `user_streaks` | After session completion |
| `update_hydration_daily_summary()` | Updates hydration aggregates | On hydration log |
| `handle_new_user()` | Provisions profile + settings + streak | User signup |
| `get_my_sessions()` | RLS-safe session fetch for current user | Session list |

**Rule:** Never reimplement streak/XP math in Express. Call these RPCs or rely on their triggers.

---

## 8. API Endpoints Needed (Exercise Player)

> Note: localhost:5001 unreachable from this environment. Verify against your api-docs.

| Method | Endpoint | Purpose | DB operation |
|--------|----------|---------|-------------|
| `GET` | `/api/exercises/:id` | Fetch full exercise + steps + media | `exercises JOIN exercise_media` |
| `GET` | `/api/exercises/:id/restrictions` | Check if blocked for this user | `exercise_restrictions JOIN user_conditions` |
| `POST` | `/api/sessions` | Create `scheduled_sessions` row | INSERT scheduled_sessions |
| `POST` | `/api/sessions/:id/exercises` | Insert `session_exercises` row | INSERT session_exercises |
| `PATCH` | `/api/sessions/:id/complete` | Mark session done, trigger XP/badge | Calls `handle_session_completion` |
| `POST` | `/api/sessions/:id/mood` | Save mood_before / mood_after | UPDATE scheduled_sessions |
| `POST` | `/api/exercises/:id/play` | Increment play count | `increment_play_count(id)` |
| `POST` | `/api/ai/posture-check` | Proxy: send frame to Gemini | External API call (server-side key) |
| `POST` | `/api/progress` | Log exercise completion | INSERT progress_logs (append-only) |

---

## 9. Frontend Data Bindings

| UI Element | Data source | Notes |
|-----------|-------------|-------|
| Exercise title, difficulty, duration | `exercises.name`, `difficulty`, `duration_sec` | Format as mm:ss |
| Calories | `exercises.metadata.calories` | From MET × weight × time |
| Media / illustration | `exercise_media WHERE is_primary=true` | Real Supabase Storage URLs exist |
| Steps list | `exercises.steps_json` (array, ordered) | `[{text, order}]` format confirmed |
| Muscle groups | `exercises.muscle_groups[]` | Drive SVG body diagram highlight |
| AI Coach message | `POST /api/ai/posture-check` response | Gemini 2.0 Flash text |
| Checklist (7 items) | MediaPipe Pose landmarks | Client-side only, no DB |
| Timer ring | Local countdown from `exercises.duration_sec` | SVG `stroke-dashoffset` |
| XP display | `xp_transactions` sum or `user_streaks.current_xp` | Show 2,450 from DB |
| Step cards (bottom) | `steps_json` sliced into segments | Map each step to a timed card |

---

## 10. Phase 1 Shippable (Realistic)

✅ Can ship in Phase 1:
- All 3 panels rendered with live exercise data
- MediaPipe 7-check readiness panel (no Gemini needed for pass/fail)
- Exercise player: timer ring, step progression, media display
- Session + session_exercises INSERT on Start
- Progress log INSERT on completion
- `handle_session_completion` trigger call on finish
- XP counter animation on completion screen
- Gemini AI coaching bar (1 call per correction, server proxy)
- Mood capture (mood_before / mood_after) — field exists on `scheduled_sessions`

❌ Defer from Phase 1:
- Video playback (no video assets — only thumbnail webp files exist)
- Multi-exercise routines (session_exercises supports it but workout_plans = 0 rows)
- AI-generated personalised plan (ai_insights = 4 rows, not production scale)
- Full wearable heart rate display
- Speed control (1.0x / 1.5x) — needs video asset, not illustration

---

## 11. What's Missing for Production

| Gap | Severity | Fix |
|-----|----------|-----|
| `session_exercises` = 0 rows | 🔴 Critical | INSERT on session start — always blocked right now |
| `goals` = 0 rows | 🟠 High | Seed 1 default weekly goal per user at signup |
| No video files — only .webp thumbnails | 🟠 High | Either use illustration + step animation OR source/record video |
| Gemini API key exposed risk | 🔴 Critical | Server-side proxy (`POST /api/ai/posture-check`) only |
| No `posture_check_enabled` in user_settings (unverified) | 🟡 Medium | Verify column exists; add migration if not |
| `user_conditions` = 1 row | 🟡 Medium | Onboarding flow must ask about conditions |
| No error state on camera permission denial | 🟡 Medium | Show "Skip posture check" gracefully |
| `ai_insights.expires_at` not enforced | 🟡 Medium | Filter by expires_at > NOW() in queries |
| No accessibility for camera UI | 🟡 Medium | All checklist items must have ARIA labels |
| Progress_logs metric enum not confirmed | 🟡 Medium | Verify 'completion' is a valid enum value |

---

## 12. UI/UX Issues Identified in Screenshot

| Issue | Location | Fix |
|-------|----------|-----|
| Right panel has both a countdown timer AND the main centre has a progress scrubber — two timers visible simultaneously | Right panel + centre | Right panel timer should be a pre-start countdown only; hide after Start pressed |
| "Recheck Posture" button style conflicts — it's grey/ghost but next to a bright lime checklist | Left panel | Make it a small text link, not a secondary button |
| AI Coach bubble covers exercise description on smaller screens | Right panel | Collapse coach to an icon+chat-expand on < 1280px |
| Step cards (bottom strip) show all 6 steps but no visual "current step" indicator | Centre | Add active-step border highlight matching the main timer progress |
| No visible progress of overall session vs individual exercise step | Centre | The scrubber reflects full session; add a mini "step X of 6" label |
| Muscles Targeted panel (Neck/Shoulders/Upper Back) is text-only | Right of video | Add coloured dot matching the SVG body diagram's highlight colour |
| Mood capture not present anywhere in the design | Absent | Add a 1-10 mood slider on the completion screen (mood_before captured at session start silently, mood_after on completion) |
| No skip button for individual exercise steps | Centre | Add "Skip step →" small text below step card |
| Body diagram (front view) is static | Left of video | Highlight specific `muscle_groups[]` from DB using CSS class toggling on SVG paths |

---

## 13. Future Enhancement Plan (Don't Get Locked Out)

### Near-term (Phase 2)
- **Video assets**: Record/source 30-second loop videos per exercise. Schema already has `exercise_media.type` field (`video`, `thumbnail`, `gif`) — just add video rows.
- **Multi-exercise routines**: `session_exercises` supports `sort_order` — build a workout builder UI once `workout_plans` is seeded.
- **AI pain-area personalisation**: `ai_insights.recommendations` JSONB already exists — pipe Gemini analysis of `user_conditions` + last 30 `progress_logs` entries into it weekly.
- **Wearable heart rate**: `progress_logs.metric` is a user-defined enum — add `heart_rate` as a metric value. Schema already supports it.

### Medium-term (Phase 3)
- **Group sessions**: `teams` + `team_members` tables exist but empty. Add `team_session_id` to `scheduled_sessions.metadata` JSONB for now (schema-safe without migration).
- **Adaptive difficulty**: If user completes 10 `beginner` exercises, auto-suggest `intermediate`. Logic in `handle_session_completion` trigger or an Express cron.
- **Computer vision form correction**: Replace static illustrations with live landmark overlay. MediaPipe already running — just render the skeleton on a canvas layer over the camera feed during exercise (not just during readiness check).
- **AI-generated step audio**: Gemini TTS or ElevenLabs for step-by-step voice cues from `steps_json`.

### Long-term (Phase 4)
- **Occupational therapy programs**: `coach_assignments` table exists (0 rows). Physical therapists assign exercise programs; `program_assignments` table also exists.
- **Insurance export**: `payment_transactions` table exists. Add a PDF export of `progress_logs` for health insurance claims — this is in your original feature list.
- **White-label**: `teams.metadata` JSONB can hold brand colors/logo. `exercise_media` supports company-specific exercise videos via the existing storage URL pattern.

---

## 14. Critical Broken Points (Before Launch Checklist)

```
[ ] session_exercises INSERT on every "Start Exercise" press
[ ] Verify handle_session_completion correctly fires badge checks
[ ] Gemini API key NEVER in client-side JS (proxy endpoint only)
[ ] MediaPipe WASM bundle lazy-loaded (not on page load — 6MB)
[ ] Camera tracks stopped BEFORE exercise player renders (privacy)
[ ] progress_logs INSERT only, never UPDATE (append-only rule)
[ ] user_id from req.user.id server-side, never from request body
[ ] exercises.metadata.calories present and non-null for calorie display
[ ] exercise_media WHERE is_primary=true returns exactly 1 row per exercise
[ ] mood_before captured silently at session start, mood_after on completion
[ ] All interactive elements have data-testid attributes (Playwright)
[ ] No Supabase anon key in client localStorage
```

---

*End of Audit — MicroMove Start Exercise Page*  
*Version 1.0 | Prepared for Antigravity IDE integration*
