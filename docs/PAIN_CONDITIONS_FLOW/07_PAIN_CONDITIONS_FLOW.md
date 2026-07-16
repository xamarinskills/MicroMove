# 07 — Pain Conditions Flow

## Purpose

The Pain Conditions page (`/pain-conditions`) allows users to declare which physical conditions they currently experience. This serves two purposes:
1. **Personalisation** — The app filters exercise recommendations to only show safe, targeted exercises
2. **Gamification** — Tracking conditions unlocks recovery-specific badges and allows pain score monitoring

---

## The 30 Available Conditions

| Condition | Body Zone |
|---|---|
| Tech Neck | Neck |
| Cervical Spondylosis | Neck |
| Tension Headaches | Head |
| Migraine | Head |
| Rounded Shoulders | Shoulders |
| Frozen Shoulder | Shoulders |
| Thoracic Outlet Syndrome | Shoulders |
| Thoracic Pain | Upper Back |
| Degenerative Disc Disease | Back |
| Herniated / Slipped Disc | Back |
| Lumbar Pain | Lower Back |
| Sciatica | Lower Back |
| Dead Butt Syndrome | Hips |
| Hip Flexor Tightness | Hips |
| Piriformis Syndrome | Hips |
| Knee Pain | Legs |
| Varicose Veins | Legs |
| Ankle Swelling (Edema) | Legs |
| Deep Vein Thrombosis | Legs |
| Carpal Tunnel Syndrome | Wrists |
| De Quervain's Tenosynovitis | Wrists |
| Wrist Tendonitis | Wrists |
| Trigger Finger | Hands |
| Tennis Elbow | Elbow |
| Digital Eye Strain | Eyes |
| Dry Eyes | Eyes |
| Chest Tightness | Chest |
| IBS / Digestive Pain | Abdomen |
| Chronic Fatigue & Brain Fog | General |

---

## How Data Loads

The `useConditions` hook fires 2–3 parallel queries:

```
GET /api/conditions           → All 30 conditions (catalogue)
GET /api/conditions/user      → User's tracked conditions
GET /api/conditions/user/safe-exercises  → Exercises safe for user's conditions
```

**Tables read:** `conditions`, `user_conditions`, `exercises`, `exercise_restrictions`

---

## Page Layout

### Zone Filter Bar

A horizontal row of body-zone buttons:
- All | Neck | Back | Wrists | Eyes | Hips | Legs | Head | Shoulders

Clicking a zone filters the condition cards below.

### Condition Cards

Each card shows:
- Condition name
- Body zone
- Brief description
- A "Track" / "Remove" toggle button
- Visual indicator if already tracked

---

## Buttons and Actions

### Track a Condition

**Button:** "Track This Condition" (or a toggle on the card)

**Opens:** A detail drawer or modal showing:
- Full condition description
- Severity selector (mild / moderate / severe)
- Notes field (optional)
- Safe exercises preview
- Exercises to avoid

**Confirm button:** "Add to My Conditions"

**API Called:** `POST /api/conditions/user`

**Request body:**
```json
{
  "condition_id": 3,
  "severity": "moderate",
  "notes": "Started 3 months ago"
}
```

**Table written:** `user_conditions`

```
user_conditions row created:
  user_id = current user
  condition_id = selected condition
  severity = moderate
  is_active = true
  onset_date = null (optional)
```

**Immediate effects:**
- Condition appears in user's tracked list
- TanStack Query invalidates `['user-conditions']` and `['safe-exercises']`
- Exercise library now filters to exclude restricted exercises
- "Condition Tracker" badge awarded on first condition tracked (20 pts)

---

### Remove a Condition

**Button:** "Remove" / "Untrack"

**API Called:** `DELETE /api/conditions/user/{userConditionId}`

**Table updated:** `user_conditions.is_active = false`

**Effect:** Condition removed from tracked list; exercise restrictions lifted.

---

### View Condition Detail

**Trigger:** Click on a condition name/card

**API Called:** `GET /api/conditions/{slug}`

**Shows:**
- Full description and cause
- Recommended exercises for this condition
- Exercises to avoid
- Stats (e.g., "affects 30% of desk workers")

---

## How Conditions Affect Exercise Recommendations

When a user tracks conditions, the system cross-references `exercise_restrictions`:

```
exercise_restrictions table:
  exercise_id  — the exercise to restrict
  condition_id — the condition it's risky for
```

The endpoint `GET /api/conditions/user/safe-exercises` returns all exercises that:
- Are not in `exercise_restrictions` for any of the user's active conditions
- Are tagged as beneficial for the user's tracked conditions

These safe exercises appear with a ✅ indicator in the exercise library.

---

## How Conditions Affect Badges

Tracking conditions unlocks recovery-specific badges when combined with session completions:

| Badge | Trigger |
|---|---|
| Condition Tracker | Track your first condition (immediate) |
| Wrist Relief | Complete 30 wrist exercises with Carpal Tunnel active |
| Back to Life | Complete 30 lower back exercises with back pain active |
| Neck Relief | Complete 30 neck sessions with Tech Neck active |
| Pain Warrior | Maintain a 14-day streak while any condition is active |

---

## How Conditions Affect the Dashboard

- **Pain Tracker widget** (Basic+ only): Shows before/after pain scores per condition
- **Pain Score KPI**: Updated when user logs pain scores for tracked conditions

---

## Data Impact Summary

| Action | Table Written | Other Effects |
|---|---|---|
| Track a condition | `user_conditions` | Exercise filters update, badge possibly awarded |
| Remove a condition | `user_conditions.is_active=false` | Exercise filters relax |
| View condition detail | None (read only) | — |

---

## Tables Used

| Table | Role |
|---|---|
| `conditions` | Catalog of 30 conditions |
| `user_conditions` | User's tracked conditions (severity, active status) |
| `exercise_restrictions` | Which exercises are unsafe per condition |
| `exercises` | Exercise catalog (filtered by safe exercises) |
| `user_badges` | Badge awarded on first condition tracked |
