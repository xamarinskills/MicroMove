# 08 — Badges Flow

## Purpose

The Badges page (`/badges`) is the achievement and gamification hub. It shows:
- All 58 available badges (public catalogue)
- Badges the user has earned (with date)
- Badges in progress (with percentage bars)
- Total points earned
- Global leaderboard

---

## How Data Loads

The `useBadges` hook fires these queries:

```
GET /api/badges                  → Full badge catalogue (58 badges, cached forever)
GET /api/badges/user             → User's earned + in-progress badges
GET /api/badges/user/unnotified  → Badges earned but not yet seen (triggers celebration modal)
GET /api/badges/leaderboard?scope=global  → Loaded lazily when Leaderboard tab is clicked
```

---

## Celebration Modal

When a user earns a new badge, they see a celebration animation the next time they open the Badges page (or any page that checks `unnotified`).

**Flow:**
1. User completes action that triggers a badge
2. `user_badges` row is inserted (by backend/DB trigger)
3. `notified = false` initially
4. Next page load: `GET /api/badges/user/unnotified` returns the badge
5. Celebration modal fires automatically
6. User clicks "Awesome!" → `POST /api/badges/user/{badgeId}/notify`
7. `user_badges.notified = true`
8. Modal disappears

---

## Badge Catalogue

### Categories and All 58 Badges

#### 🔥 Streak Badges
| Badge | Condition | Points | Difficulty |
|---|---|---|---|
| First Step | Complete 1 session | 10 | Beginner |
| Getting Started | 3-day streak | 25 | Beginner |
| On a Roll | 7-day streak | 75 | Intermediate |
| Two Week Warrior | 14-day streak | 150 | Intermediate |
| Monthly Mover | 30-day streak | 300 | Advanced |
| Quarter Strong | 90-day streak | 750 | Advanced |
| Half Year Hero | 180-day streak | 1,500 | Advanced |
| Year of Movement | 365-day streak | 5,000 | Advanced |
| Week Warrior | 7 consecutive days | 100 | Beginner |
| Fortnight Force | 14-day streak | 150 | Intermediate |
| Unstoppable | 30-day streak | 300 | Advanced |

**Source:** `user_streaks.current_streak` and `user_streaks.longest_streak`

#### 🏅 Milestone Badges (Session Count)
| Badge | Sessions Required | Points | Difficulty |
|---|---|---|---|
| Desk Breaker | 10 | 50 | Beginner |
| Movement Maker | 25 | 100 | Intermediate |
| Fifty Sessions | 50 | 200 | Intermediate |
| Century Club | 100 | 400 | Advanced |
| Unstoppable 250 | 250 | 750 | Advanced |
| Elite 500 | 500 | 1,500 | Advanced |
| Legend 1000 | 1,000 | 5,000 | Advanced |

**Source:** `user_streaks.total_sessions`

#### ⚙️ Setup Badges (One-Time)
| Badge | Trigger | Points |
|---|---|---|
| Profile Complete | Complete profile setup | 30 |
| Condition Tracker | Track first condition | 20 |
| Goal Setter | Set first goal | 20 |
| Schedule Master | Configure weekly schedule | 50 |

#### 💪 Exercise Badges
| Badge | Condition | Points |
|---|---|---|
| Stretch Master | Complete 10 exercises (any type) | 100 |
| Back Defender | Complete 25 Back & Core exercises | 100 |
| Centurion | Complete 100 total exercise sessions | 500 |

#### 🗺️ Explorer Badges
| Badge | Condition | Points |
|---|---|---|
| Wrist Whisperer | 10 wrist exercises | 75 |
| Shoulder Opener | 10 shoulder exercises | 75 |
| Hip Liberator | 15 hip exercises | 75 |
| Core Crusher | 20 Lower Back & Core exercises | 75 |
| Neck Ninja | 30 Neck & Shoulder exercises | 75 |
| Eye Soother | 10 eye exercises | 75 |
| Breath Master | 20 Full Body Reset breathing exercises | 75 |
| Full Body Fanatic | Exercise from all 10 categories | 250 |

#### ⏰ Schedule Badges
| Badge | Trigger | Points |
|---|---|---|
| Early Bird | Complete a break before 9 AM × 5 days | 100 |
| Lunchtime Lifter | Break between 11:30–1:30 PM × 5 days | 75 |
| Perfectly Timed | No skipped breaks for 5 days straight | 150 |
| Habit Locked | Same time every day for 7 days | 200 |

#### 🫀 Recovery Badges
| Badge | Trigger | Points |
|---|---|---|
| Back to Life | 30 lower back exercises + back pain condition active | 150 |
| Wrist Relief | 30 wrist sessions + Carpal Tunnel active | 150 |
| Neck Relief | 30 neck sessions + Tech Neck active | 150 |
| Pain Warrior | 14-day streak with active condition | 400 |

#### 💧 Hydration Badges
| Badge | Trigger | Points |
|---|---|---|
| Hydrated | 1 confirmed hydration check-in | 10 |
| Hydration Pro | 5 hydration check-ins in 1 day | 50 |
| Hydration Hero | 10-day hydration streak | 150 |
| Water Master | 50 total hydration check-ins | 300 |

#### 👁️ Eye Care Badges
| Badge | Trigger | Points |
|---|---|---|
| Eyes Relaxed | Complete 1 eye break | 10 |
| Blink Master | Complete 20 eye breaks total | 50 |
| Eye Guardian | Complete 50 eye breaks total | 150 |

#### ✨ Special Badges
| Badge | Trigger | Points |
|---|---|---|
| Night Owl | Complete a break after 8 PM | 100 |
| Weekend Warrior | Break on Saturday AND Sunday | 200 |
| Comeback Kid | Return after 3+ days of inactivity | 150 |
| Speed Demon | Complete a break in record time | 50 |
| MicroMove OG | Community founder status | 1,000 |

#### 👥 Team Badges
| Badge | Trigger | Points |
|---|---|---|
| Team Player | Join a team | 50 |
| Team Motivator | Top 3 on team leaderboard for a week | 200 |
| Team Champion | Lead team leaderboard for a month | 500 |

#### 🎯 Milestone Wellness
| Badge | Trigger | Points |
|---|---|---|
| Pain Crusher | Achieve pain score ≤ 2.0 | 250 |
| Health Champion | Achieve health score ≥ 90 | 500 |

---

## Progress Bars on In-Progress Badges

The Badges page shows progress bars for badges not yet earned.

**How progress is calculated:**

```
For session_count type badges:
  progress_pct = (user_streaks.total_sessions / badge.condition_value) × 100

For streak_days type badges:
  progress_pct = (user_streaks.longest_streak / badge.condition_value) × 100
```

Only badges with `progress_pct > 0` appear in the "In Progress" section.

---

## Leaderboard

**Tab:** "Leaderboard" on the Badges page

**API Called (lazily when tab clicked):** `GET /api/badges/leaderboard?scope=global`

**Shows:**
- Rank
- Display name
- Avatar
- Total points
- Badge count

**Table read:** `user_streaks.total_points` joined with `profiles`

---

## Points System

Every badge award writes the badge's `points` value to `user_streaks.total_points` (cumulative).

Total points are visible:
- Top of the Badges page
- Leaderboard ranking
- Progress page milestone section

---

## Tables Used

| Table | Role |
|---|---|
| `badges` | Badge catalogue (58 entries) |
| `user_badges` | User's earned badges (earned_at, notified) |
| `user_streaks` | Source for total_sessions (session milestones) and longest_streak (streak milestones), total_points |
| `profiles` | Display name and avatar for leaderboard |
