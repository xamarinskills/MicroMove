# MicroMove — Step-by-Step Exercise Video Integration Plan

> Generated: July 2026
> Goal: play one video per step inside the Exercise Player, hosted on Google Drive today, migratable to Supabase Storage/CDN later with zero code changes.
> Companion doc: `EXERCISE_PLAYER_SMOOTHING_PLAN.md` (S6 per-step navigation and S12 per-step durations are prerequisites/companions).
> Baseline audit: `START_EXERCISE_PAGE_AUDIT.md` §10 (video deferred), §13 (Phase 2 video plan).

---

## 1. Current Assets

Local staging folder `exercises-videos/` (source of truth for uploads to Drive):

| Exercise | Videos | Notes |
|----------|--------|-------|
| `exercise-brugger-relief` | `1.mp4` … `6.mp4` (6 steps) | Also 8 step PNGs |
| `exercise-calf-raises` | `1,2,3,4,5,7,8,9.mp4` + `last.mp4` | ⚠️ No `6.mp4`; `last.mp4` unnumbered — needs renaming |

- Format: MP4, ~6–8 MB each
- Mapping: **one video per step**
- Coverage: 2 exercises now, all 50 later
- Hosting: Google Drive (per-file share links), later migrating to proper storage

### Required rename (do before generating links)

Adopt a zero-padded convention so sorting is deterministic:

```
exercises-videos/{slug}/step-01.mp4
exercises-videos/{slug}/step-02.mp4
...
```

For `exercise-calf-raises`: renumber `7,8,9,last` into a continuous `step-06 … step-09` sequence (confirm the intended order — the gap at 6 suggests a deleted take).

---

## 2. Architecture Decision

**Store one `exercise_media` row per step video.** The schema already supports it — no migration needed (audit §13 confirms `exercise_media.type` accepts `video`).

```
exercise_media
  id            uuid
  exercise_id   uuid        → exercises.id
  type          'video'
  url           text        ← full playable URL (Drive today, Storage later)
  is_primary    false
  metadata      jsonb       ← { "step_order": 1, "duration_sec": 14, "source": "gdrive" }
```

Why this beats alternatives:
- **URL-agnostic**: migrating Drive → Supabase Storage is a single SQL `UPDATE`, zero frontend/API changes.
- **No steps_json coupling**: `steps_json` stays the text source; videos join on `step_order`.
- **Fallback-safe**: exercises with zero video rows render exactly as today (static illustration) — the other 48 exercises are unaffected.

---

## 3. Google Drive URL Handling

### 3.1 Share link → playable URL

A Drive share link is an HTML page, not a video file:

```
Share link:   https://drive.google.com/file/d/{FILE_ID}/view?usp=sharing   ❌ not playable in <video>
Playable URL: https://drive.google.com/uc?export=download&id={FILE_ID}     ✅ direct stream
```

Conversion helper (used by the seed script):

```ts
export function driveShareToDirect(shareUrl: string): string {
  const m = shareUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)
  if (!m) throw new Error(`Not a Drive file link: ${shareUrl}`)
  return `https://drive.google.com/uc?export=download&id=${m[1]}`
}
```

Example with the provided link:
```
In:  https://drive.google.com/file/d/1ztKOG4nXLy4MFq1OqWm0UNGjyKrr95VL/view?usp=sharing
Out: https://drive.google.com/uc?export=download&id=1ztKOG4nXLy4MFq1OqWm0UNGjyKrr95VL
```

### 3.2 Requirements per file
- Sharing set to **"Anyone with the link — Viewer"** (each file, or the parent folder).
- Each file has a unique FILE_ID → you must collect **one share link per video** (13+ links for the 2 current exercises). Sharing the folder and using the Drive API to list children is the scalable path for all 50 exercises.

### 3.3 Known risks (accept for dev, fix before launch)

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Drive download quota | Videos stop playing under load ("quota exceeded") | Fine for internal testing; migrate before launch (§8) |
| No guaranteed range-request/CORS behavior | Seeking within a video may fail; canvas capture blocked | Step videos are short loops — seek rarely needed |
| Virus-scan interstitial on large files | Files > ~100 MB return an HTML confirm page | Not an issue at 6–8 MB |
| Google can change `uc?export=download` behavior | Silent breakage | Treat Drive as temporary; §8 migration is one UPDATE |

**Recommendation**: use Drive for the 2-exercise pilot only. Move to Supabase Storage (already used for webp thumbnails, bucket pattern exists) before rolling out all 50 exercises.

---

## 4. Video Mapping File + Seed Script

### 4.1 Mapping template — `micromove-api/seed/video-map.json`

You fill this by pasting each file's Drive share link:

```json
{
  "exercise-brugger-relief": {
    "steps": [
      { "step_order": 1, "share_url": "https://drive.google.com/file/d/FILE_ID_1/view?usp=sharing" },
      { "step_order": 2, "share_url": "https://drive.google.com/file/d/FILE_ID_2/view?usp=sharing" },
      { "step_order": 3, "share_url": "..." },
      { "step_order": 4, "share_url": "..." },
      { "step_order": 5, "share_url": "..." },
      { "step_order": 6, "share_url": "..." }
    ]
  },
  "exercise-calf-raises": {
    "steps": [
      { "step_order": 1, "share_url": "..." }
    ]
  }
}
```

### 4.2 Seed script — `micromove-api/seed_step_videos.ts`

```ts
// Usage: npx tsx seed_step_videos.ts
// Reads seed/video-map.json, resolves slugs → exercise ids,
// upserts exercise_media rows (type='video').
import { createClient } from '@supabase/supabase-js'
import map from './seed/video-map.json'

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

function driveShareToDirect(shareUrl: string): string {
  const m = shareUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)
  if (!m) throw new Error(`Not a Drive file link: ${shareUrl}`)
  return `https://drive.google.com/uc?export=download&id=${m[1]}`
}

async function run() {
  for (const [slug, cfg] of Object.entries(map)) {
    const { data: ex, error } = await supabase
      .from('exercises').select('id').eq('slug', slug.replace(/^exercise-/, '')).single()
    if (error || !ex) { console.error(`Slug not found: ${slug}`); continue }

    // Idempotent: clear previous video rows for this exercise
    await supabase.from('exercise_media')
      .delete().eq('exercise_id', ex.id).eq('type', 'video')

    const rows = cfg.steps.map(s => ({
      exercise_id: ex.id,
      type: 'video',
      url: driveShareToDirect(s.share_url),
      is_primary: false,
      metadata: { step_order: s.step_order, source: 'gdrive' },
    }))
    const { error: insErr } = await supabase.from('exercise_media').insert(rows)
    console.log(insErr ? `❌ ${slug}: ${insErr.message}` : `✅ ${slug}: ${rows.length} step videos`)
  }
}
run()
```

Notes:
- Verify the slug format in the DB first (`exercises.slug`) — the frontend uses `exercise-${slug}` for local assets (`PlayerPanel.tsx:70`), so DB slugs are likely without the prefix. Adjust the `.replace()` accordingly.
- Service-role key stays server-side, run locally with `.env` — never in the client.

---

## 5. API Changes

`GET /api/exercises/:id` already returns `media[]` (used by `useExerciseSession.ts:59`). Two small guarantees needed in `micromove-api`:

1. **Include video rows** in the media join (check the route doesn't filter `type='thumbnail'`).
2. **Return `metadata`** on each media row so the client can read `step_order`.

No new endpoints required. Optional nicety: sort media by `metadata->>'step_order'` server-side.

---

## 6. Frontend Changes

### 6.1 Data derivation — `useExerciseSession.ts`

```ts
// Ordered step videos, joined by step_order (1-based)
const stepVideos = React.useMemo(() => {
  const vids = (exercise?.media ?? [])
    .filter(m => m.type === 'video' && m.metadata?.step_order != null)
    .sort((a, b) => a.metadata.step_order - b.metadata.step_order)
  return vids
}, [exercise])

const hasStepVideos = stepVideos.length > 0
```

**Step-count mismatch rule** — brugger-relief has 6 videos but `steps_json` has 5 steps (audit: all 50 exercises seeded with 5 steps). Rule:

> When `hasStepVideos && stepVideos.length !== steps.length`, **video count wins** for segmentation. Render `stepVideos.length` step segments; step card text uses `steps[i]?.text ?? 'Step ${i+1}'`. Long-term fix: update `steps_json` for videoed exercises so counts match.

Return `stepVideos` and `hasStepVideos` from the hook.

### 6.2 New component — `components/StepVideoPlayer.tsx`

```tsx
interface StepVideoPlayerProps {
  stepVideos: ExerciseMedia[]
  currentStep: number      // from useExerciseSession
  isRunning: boolean       // pause video when timer paused
  fallbackImageUrl: string // illustration if video errors
}
```

Behavior:
- `<video>` keyed by `currentStep` → `src={stepVideos[currentStep].url}`, attributes: `autoPlay muted loop playsInline preload="auto"` (muted is required for autoplay; voice cues come from `speechEngine`, not the video track).
- **Loop within the step**: the step timer (not video duration) drives progression; the video loops until `currentStep` changes.
- **Pause sync**: `useEffect` → `isRunning ? videoRef.current?.play() : videoRef.current?.pause()`.
- **Preload next step**: hidden `<link rel="preload" as="video">` or a second offscreen `<video preload="auto">` for `stepVideos[currentStep + 1]` so step transitions are instant (important on Drive, which has slow first-byte).
- **Error fallback**: `onError` → swap to `fallbackImageUrl` illustration + log; never a black box.
- Loading state: show the step PNG as `poster` while the video buffers (the step PNGs in `exercises-videos/` can seed `poster` URLs later).

### 6.3 Wire into `PlayerPanel.tsx`

Replace the static illustration block (`PlayerPanel.tsx:146-167`) with:

```tsx
{hasStepVideos && (phase === 'playing' || phase === 'paused') ? (
  <StepVideoPlayer
    stepVideos={stepVideos}
    currentStep={currentStep}
    isRunning={isRunning}
    fallbackImageUrl={imageUrl}
  />
) : (
  /* existing <img> illustration — unchanged fallback for the other 48 exercises */
)}
```

During `readiness`, keep showing the illustration (camera panel is the focus).

### 6.4 Dependencies on smoothing plan
- **S6 (per-step navigation)**: clicking a step card must load that step's video — implement S6 first or together.
- **S3 (rewind fix)**: rewind must re-sync `currentStep` or video and timer diverge.
- **S12 (per-step durations)**: optionally read each video's `duration` metadata on first play and use it to weight step timing.

---

## 7. Rollout Steps (2-exercise pilot)

```
[ ] 1. Rename local files to step-01.mp4 … convention (fix calf-raises 6/last gap)
[ ] 2. Upload/confirm files in Drive; set "Anyone with link" on the folder
[ ] 3. Collect share links per file → fill seed/video-map.json
[ ] 4. Verify DB slug values for the 2 exercises
[ ] 5. Run seed_step_videos.ts → confirm exercise_media rows
[ ] 6. API: confirm media join returns type='video' + metadata
[ ] 7. Build StepVideoPlayer + hook changes (behind hasStepVideos)
[ ] 8. Manual QA: play, pause sync, step transitions, rewind, fallback (kill network)
[ ] 9. Regression: open a no-video exercise → identical to today
[ ] 10. E2E: Playwright spec for video mode (data-testid="step-video")
```

---

## 8. Migration Path: Drive → Supabase Storage (before full launch)

1. Create bucket `exercise-videos` (public read).
2. Batch upload: `exercise-videos/{slug}/step-01.mp4` … (script can walk the local `exercises-videos/` folder — it's already organised correctly).
3. One SQL update per source swap:
   ```sql
   UPDATE exercise_media
   SET url = 'https://{project}.supabase.co/storage/v1/object/public/exercise-videos/'
             || (SELECT slug FROM exercises e WHERE e.id = exercise_media.exercise_id)
             || '/step-' || lpad((metadata->>'step_order'), 2, '0') || '.mp4',
       metadata = jsonb_set(metadata, '{source}', '"supabase"')
   WHERE type = 'video' AND metadata->>'source' = 'gdrive';
   ```
4. Zero frontend/API changes — the player only ever reads `url`.
5. For all 50 exercises: skip Drive entirely; upload straight to Storage and extend `video-map.json` (or generate it from the folder listing).

Optional later: compress to ~1–2 MB per clip with `ffmpeg -crf 28 -preset slow -vf scale=720:-2` — at 6–8 MB × 7 steps a session downloads ~50 MB, which is heavy on mobile.

---

## 9. Open Items

| Item | Owner | Blocking |
|------|-------|----------|
| Confirm intended order of calf-raises `7,8,9,last` videos | You | Seeding calf-raises |
| Per-file Drive share links (or folder + Drive API) | You | Seed script run |
| DB slug values for the 2 exercises | Dev (1 query) | Seed script |
| steps_json vs video count mismatch (5 texts vs 6 videos) | Content | Step card text quality |
| Decide Storage migration deadline (before 50-exercise rollout) | You | Launch |

---

*End — Exercise Video Integration Plan v1.0*
