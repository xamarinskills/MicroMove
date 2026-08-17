# 04 — Exercise Library Flow

## Purpose

The Exercise Library (`/exercises`) is a browseable catalog of all available exercises. Users can:
- Filter by category, difficulty, equipment, or search by name
- View exercise details (muscles worked, duration, reps, media)
- Save favourites for quick access

---

## How Data Loads

The `useExercises` hook fires these queries on page load:

```
GET /api/exercises/categories   → Load category filter chips
GET /api/exercises               → Load exercises (50 by default, paginated)
GET /api/exercises/favourites    → Load user's saved favourites
```

All calls go directly to Supabase (via the `exerciseService.js`) for read-only data.

---

## Available Filters

| Filter | Values | API Parameter |
|---|---|---|
| Category | Neck & Shoulders, Back & Core, Wrists & Hands, Hips & Legs, Eyes, Full Body, etc. | `categorySlug` |
| Difficulty | Beginner / Intermediate / Advanced / All Levels | `difficulty` |
| Search | Free text | `search` (uses ILIKE) |
| Equipment | none / chair / desk / resistance_band | `equipment[]` |
| Featured only | Toggle | `featuredOnly=true` |

---

## Exercise Card Data

Each exercise card shows:
- Name
- Category (with icon)
- Difficulty level
- Duration (seconds)
- Muscle groups
- Featured badge (if `is_featured = true`)
- Media thumbnail (from `exercise_media`)

---

## Buttons and Actions

### Exercise Detail Drawer / Page

**Trigger:** Click any exercise card

**API Called:** `GET /api/exercises/{id}` (or by slug via `getExerciseBySlug`)

**Returns:**
```json
{
  "id": "uuid",
  "name": "Neck Tilt Left",
  "description": "...",
  "difficulty": "beginner",
  "duration_sec": 90,
  "reps_default": 10,
  "sets_default": 2,
  "muscle_groups": ["neck", "upper_trapezius"],
  "equipment": ["none"],
  "exercise_categories": { "name": "Neck & Shoulders", "icon": "🦴" },
  "exercise_media": [{ "url": "...", "type": "video", "is_primary": true }],
  "exercise_tags": [{ "tags": { "name": "desk-friendly" } }]
}
```

**Tables read:** `exercises`, `exercise_categories`, `exercise_media`, `exercise_tags`, `tags`

---

### Add to Favourites ❤️

**Button:** Heart/bookmark icon on exercise card or detail view

**API Called:** `POST /api/exercises/{id}/favourite`

**Table written:** `user_favourite_exercises` (user_id, exercise_id)

**UI Update:** Heart icon fills / turns active

---

### Remove from Favourites

**API Called:** `DELETE /api/exercises/{id}/favourite`

**Table written:** `user_favourite_exercises` — row deleted

**UI Update:** Heart icon empties

---

### View Favourites Tab

**API Called:** `GET /api/exercises/favourites`

**Table read:** `user_favourite_exercises` joined with `exercises`

**Shows:** Only exercises saved by this user

---

## What Happens When a User "Starts" an Exercise From the Library

> ⚠️ **Important:** The Exercise Library page does **not** have a "Start" button that creates session records.

Completing a break requires:
1. A `scheduled_session` row to exist in the database
2. The session to be started via Dashboard (`PATCH /sessions/{id}/start`)
3. The session to be completed via Dashboard (`PATCH /sessions/{id}/complete`)

Browsing and viewing exercises in the library does **not** update any counters, streaks, or badges.

---

## Data Impact Summary

| Action | Tables Changed | Dashboard Impact |
|---|---|---|
| Browse exercises | None (read only) | None |
| View exercise detail | None (read only) | None |
| Add to favourites | `user_favourite_exercises` +1 row | None |
| Remove from favourites | `user_favourite_exercises` -1 row | None |

---

## Example Scenario

**User has Neck Pain and wants targeted exercises:**

1. Open Exercise Library
2. Click "Neck & Shoulders" category chip
3. 10–15 exercises filter in (neck tilts, chin tucks, shoulder rolls)
4. Click exercise card → drawer opens with description + video
5. Tap heart icon → exercise saved to favourites
6. Navigate to favourites tab to see saved exercises
7. Later: a session is scheduled using this exercise → completed on Dashboard

---

## Tables Used

| Table | Role |
|---|---|
| `exercises` | Main catalog (50 published exercises) |
| `exercise_categories` | Category grouping and icons |
| `exercise_tags` | Tag relationships |
| `tags` | Tag names (20 tags) |
| `exercise_media` | Videos and images for each exercise |
| `exercise_restrictions` | Which exercises to avoid per condition |
| `user_favourite_exercises` | User's saved exercises |
