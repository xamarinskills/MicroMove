# MicroMove — Dashboard Redesign Blueprint
### Production Planning Document | Version 1.0 | June 2026
### Prepared by: Lead Product Design + Engineering Team

---

> **Scope:** This document is the complete pre-development specification for the MicroMove dashboard redesign.
> No code is written. No design is finalized. This is the source of truth for what must be built, what assets must be created, and how development must be sequenced.

---

## DASHBOARD ARCHITECTURE OVERVIEW

The new dashboard is organized into **6 vertical zones** and **14 modules**:

```
┌─────────────────────────────────────────────────────────────────────┐
│ ZONE A — SIDEBAR NAVIGATION                                          │
│  [Logo] [Nav Links] [User Profile] [Plan Badge]                      │
├────────────────────────────────────────┬────────────────────────────┤
│ ZONE B — TOPBAR                        │                            │
│  [Greeting + Date] [Notification Bell] [Start Break CTA]            │
├────────────────────────────────────────┴────────────────────────────┤
│ ZONE C — HERO                                                         │
│  [AI Companion Card]  [Stat Strip]  [Health Orb]  [Status Panel]    │
├──────────────────────────┬───────────────────────┬──────────────────┤
│ ZONE D — MISSION ROW     │ ZONE D — BREAK TIMER  │ ZONE D — STATUS  │
│  [Mission Card + XP]     │  [Next Break In card] │  [Streak bar]    │
├──────────────────────────┴───────────────────────┴──────────────────┤
│ ZONE E — CONTENT ROW 1                                               │
│  [Metric Rings × 4]    │    [Streak Week View]                       │
├─────────────────────────┴───────────────────────────────────────────┤
│ ZONE F — CONTENT ROW 2                                               │
│  [Activity Timeline]  │  [AI Health Insight card]                    │
├─────────────────────────┬───────────────────────────────────────────┤
│ ZONE G — CONTENT ROW 3  │                                            │
│  [Featured Exercise]  │  [Weekly Progress Chart]  │  [Recent Badges] │
├─────────────────────────┴───────────────────────────────────────────┤
│ ZONE H — FOOTER                                                       │
│  [Motivational Banner]                                               │
└─────────────────────────────────────────────────────────────────────┘
```

---

# PART 1 — DASHBOARD MODULE BREAKDOWN

---

## MODULE 1: Sidebar Navigation

**Purpose:** Primary navigation + user identity + plan status

**User Goal:** Navigate between pages instantly; feel ownership of the app.

**Business Goal:** Keep users inside the app; show upgrade path for free users.

**Priority:** P0 — every page depends on it.

**Animations:**
- Logo: slight float animation (3px Y, 3s ease-in-out infinite)
- Nav link hover: `x: 6px` slide + accent background fill (Framer Motion whileHover)
- Active indicator: animated left border grows from 0 to full height
- Streak widget in sidebar: flame icon pulses when streak > 0
- New badge indicator: dot with scale-bounce entry

**Interactions:**
- Collapse to icon-only mode on smaller screens (slide transition)
- Long-press on nav items shows tooltip with description
- "Upgrade" item has shimmering gradient border animation

**Responsive:**
- Desktop: Full sidebar 240px wide
- Laptop: Sidebar collapses to 60px icons-only
- Tablet: Sidebar becomes bottom tab bar (5 primary items)
- Mobile: Bottom nav + hamburger for secondary items

**Accessibility:**
- All links: aria-label + aria-current="page" on active item
- Keyboard: Tab through all items; Enter to navigate
- Reduced motion: disable float and pulse animations

**Future Expansion:**
- Reserve 3 empty nav slots for: AI Coach, Live Tracking, Wearables
- Plan badge below user avatar will show tier (Free/Basic/Pro/Team)
- Sidebar could expand to show mini-dashboard stats on hover

---

## MODULE 2: Topbar

**Purpose:** Contextual greeting + primary action + notifications

**User Goal:** Know what time it is, get encouraged, start a break.

**Business Goal:** "Start Break Now" is the #1 revenue-driving action (reduces churn).

**Priority:** P0

**Animations:**
- Greeting text: typewriter reveal on first mount (characters fade in left-to-right)
- Emoji (👋): wave animation (rotate ±15° 2× on mount)
- Notification bell: ring shake on new notification
- Notification badge count: scale-bounce entry from 0
- "Start Break Now" button: idle shimmer sweep (CSS animation, non-distracting)

**Interactions:**
- Greeting sub-copy changes dynamically: "Morning" / "Afternoon" / "Evening" + motivational line based on streak
- Bell click: notification drawer slides in from right
- "Start Break Now": opens BreakModal (currently implemented)

**Missing Requirements:**
- Dynamic motivational sub-copy engine (use goal data or streak data to select line)
- Time-of-day theming (warmer colors in morning, cooler at night) — OPTIONAL

**Future Expansion:**
- Sub-greeting powered by AI: "You've been sitting for 3h. Your neck is at risk."
- Add calendar sync indicator: "No meetings next 30min — perfect break window"

---

## MODULE 3: Hero Section

**Purpose:** Cinematic first-impression area that communicates app value instantly.

**User Goal:** Feel motivated; understand health status at a glance.

**Business Goal:** Premium brand perception; reduce churn by creating emotional connection.

**Priority:** P0 — first thing visible, largest visual real estate.

**Sub-sections:**

### 3A: AI Health Companion Card (LEFT)
- Large background: dark + atmospheric glow
- Text: "Small Moves. / Massive Results." (H1, display font, large)
- Sub-copy: "Complete one 90-second movement break every hour and build a healthier workday."
- AI Companion badge: "🤖 AI Health Companion" tag
- **Hero character image**: transparent PNG of a man/person with subtle body glow overlay
- Background: deep dark (#080A14) with radial gradient glow in green/lime (#C8F135)

### 3B: Stat Strip (horizontal row of 4)
- 50+ Micro Exercises
- 90s Per Break
- 50% Less Pain Reported
- 6 Day Current Streak
- Each stat: number (display font, accent color) + label (muted small)

### 3C: Health Score Orb (CENTER-RIGHT)
- Large circular orb (200×200px desktop) showing score 0–100
- Number inside: large bold (e.g., "86")
- Sub-label: "Health Score" + "Great Job!" status text
- Outer ring: animated SVG circle fill
- Glowing halo effect behind orb
- Pulsing heartbeat animation on outer ring

### 3D: Status Panel (RIGHT SIDEBAR STRIP)
- 4 status rows: Posture / Activity / Hydration / Sleep
- Each row: icon + label + status text (e.g., "Good", "On Track", "7h 20m")
- Status dot: color-coded (green = good, amber = warning, red = alert)

**Animations:**
- Hero headline: staggered word-by-word reveal (Framer Motion stagger)
- Character image: subtle float animation (parallax on mouse move)
- Orb: spinning outer ring on entry; breathing scale pulse (1→1.02→1)
- Stat strip: count-up numbers on mount
- Status dots: blink or pulse on "warning" state

**Responsive:**
- Desktop: 3-column layout (companion | orb | status)
- Tablet: Stack companion + stat strip; orb overlaid
- Mobile: Hidden character image; orb becomes small ring; stat strip as 2×2 grid

---

## MODULE 4: Today's Mission Card

**Purpose:** Daily structured challenge system with XP rewards.

**User Goal:** Know exactly what to do today; feel progress through the day.

**Business Goal:** Increase daily active usage; gamification = habit formation = retention.

**Priority:** P0

**Content:**
- Header: "TODAY'S MISSION" + "Earn XP and unlock new badges"
- Mission list: 4 items (e.g., Complete 5 Breaks, Drink Water 6 Times, Stretch Your Neck, Eye Relaxation)
- Each item: checkbox + label + progress (3/5) + progress bar
- XP reward display: "+200 XP" + "+1 Badge" (large, accent color)
- Animated XP badge/coin in center-right of card

**Data:**
- Mission items come from active `goals` table
- Or from dynamically generated daily challenges (future engine)
- XP total from `user_streaks.total_points`

**Animations:**
- Card entry: slide up + fade (0.3s spring)
- Checkbox completion: checkmark draws in via SVG path animation → bar fills → XP number bumps
- XP coin: slow rotation on idle; scale + glow burst on XP gain
- Progress bars: fill with easing on mount

**Interactions:**
- Click mission item: toggles completion (calls API)
- XP coin hover: rotate faster + tooltip showing total points
- "Add Mission" button (future): appears at bottom

**Future Expansion:**
- AI-generated missions based on user patterns ("Focus on neck today — high risk score")
- Team missions (shared objectives with colleagues)
- Weekly challenge missions

---

## MODULE 5: Next Break Timer

**Purpose:** The core engagement driver — live countdown to next session.

**User Goal:** Know exactly when to take a break; start it easily.

**Business Goal:** Drive session completions (primary metric).

**Priority:** P0

**Content:**
- Header: "NEXT BREAK IN" + Snooze button
- Large countdown: "24:36" (display font, large, center)
- Sub-label: "Up next: Shoulder Blade Squeeze"
- Exercise preview image (transparent PNG or illustration of the exercise)
- "Start Break Now" button (accent color, full-width)

**Animations:**
- Countdown numbers: flip/tick on each second change (CSS 3D perspective flip)
- Exercise image: subtle float animation
- Button: shimmer sweep on idle; scale+shadow on hover (magnetic effect)
- When < 60s: number color shifts amber
- When < 10s: number color shifts red + shake animation

**Interactions:**
- "Snooze 10m" button: calls schedule mutation, updates countdown
- "Start Break Now": triggers BreakModal full-screen
- Timer is synced to server-side `scheduled_at` timestamp (not drift-prone)

**Future Expansion:**
- Body zone preview map showing which muscles will be exercised
- "Add to Calendar" button
- Voice notification: "Your break is starting in 1 minute"

---

## MODULE 6: Metric Rings (4-up grid)

**Purpose:** Replace flat KPI cards with premium circular progress indicators.

**User Goal:** Understand daily performance at a glance.

**Business Goal:** Premium visual differentiator; feel of a medical-grade health dashboard.

**Priority:** P1

**4 Rings:**
1. **Breaks Completed** — 3/5 Today | "60% of goal"
2. **Pain Reduction** — -28% | "vs yesterday"
3. **Hydration** — 4/6 Today | "Keep it up!"
4. **Focus Score** — 72% | "↑ Improving"

**Each Ring:**
- SVG circle with animated stroke-dashoffset
- Percentage number in center (count-up animation)
- Icon in ring center
- Sub-label below ring
- Status descriptor below number

**Animations:**
- Entry: ring stroke draws from 0 to value (1.2s ease-out)
- Hover: ring scales to 1.04; glow intensifies
- Value change (Realtime update): ring animates delta change

**Responsive:**
- Desktop: 4 rings in a row
- Tablet: 2×2 grid
- Mobile: horizontal scroll strip

---

## MODULE 7: Streak, Weekly, Monthly & 6-Month View

**Purpose:** Visualize consistency across multiple time horizons and motivate daily check-ins.

**User Goal:** See streak visually; track momentum across the week, month, and past 6 months.

**Business Goal:** Streak mechanics are the strongest retention hook. Multi-period visibility proves long-term value → reduces churn.

**Priority:** P1

**Content — Streak Widget:**
- "YOUR STREAK" header
- Large number: "6 Days"
- Sub-copy: "Keep going! You're doing great."
- 7-day grid: M T W T F S S
- Each day: circle with ✓ (completed) or empty
- Today's circle: highlighted accent color

**Content — Period Switcher (3 views):**

| Tab | Label | Data Shape | Source |
|---|---|---|---|
| **W** | This Week | 7 bars (Mon–Sun) | `weekly_progress[]` |
| **M** | This Month | 4 bars (Week 1–4) | `monthly_progress[]` |
| **6M** | 6 Months | 6 bars (monthly aggregates) | Computed from `scheduled_sessions` last 180 days |

**New API requirement:** `six_month_progress` must be added to `/api/dashboard` response. Backend computes 6 monthly aggregates from `scheduled_sessions.completed_at` last 180 days.

**Animations:**
- Streak number: count-up on mount
- Day checkmarks: staggered scale-in (each 40ms delay)
- New day completion: burst animation + checkmark drawing
- Flame icon: particle ember effect on large streaks (7+)
- Period tab switch: bars animate out → new bars animate in

**Future Expansion:**
- Click on a day/bar to see sessions for that period
- Longest streak milestone celebration
- Team streak comparison
- 1-year heatmap view (like GitHub contribution graph)

---

## MODULE 8: Activity Timeline

**Purpose:** Visual, horizontal timeline of today's events.

**User Goal:** Understand what happened today in sequence.

**Business Goal:** Show app value even on low-engagement days; highlight empty slots as opportunity.

**Priority:** P1

**Content:**
- Header: "TODAY'S ACTIVITY TIMELINE"
- Horizontal scrollable timeline line
- Events marked as dots on the line with time + label below
- Event types: Desk Work, Break Completed, Hydration, Next Break (future)
- Each event: icon + time label + description

**Animations:**
- Timeline line: draws from left to right on entry (SVG stroke-dashoffset)
- Event dots: pop in sequentially (staggered)
- Realtime: new events animate in from the right

**Interactions:**
- Click event dot: expand tooltip/card with detail
- Scroll timeline horizontally on touch devices

**Future Expansion:**
- Calendar overlay integration (meetings, blocks)
- AI annotations ("Long sitting block detected")
- Export timeline as image

---

## MODULE 9: AI Health Insight Card

**Purpose:** Personalized health intelligence that feels like a personal coach.

**User Goal:** Get actionable advice, not just data.

**Business Goal:** Premium feature; major differentiator vs competitors.

**Priority:** P2 (Phase 3)

**Content:**
- AI icon + "AI HEALTH INSIGHT" header
- Insight text: "You've been sitting for long periods today. Your neck and shoulders may need extra attention."
- Body diagram: simplified front-view human outline with risk zones colored
- Risk bars per zone: "Neck — High Risk — 78%" / "Shoulders — Medium Risk — 54%"
- "View Recommendations" button → Exercise Library filtered

**Animations:**
- Card entry: fade + slight upward float
- Body diagram: risk zones animate in (color fills from 0 opacity)
- Risk bars: fill left-to-right on entry
- AI thinking indicator: 3-dot animated loader while generating

**Future Expansion:**
- GPT-4 powered real-time insight generation
- Wearable data integration (HRV, heart rate)
- Posture camera risk detection
- Daily/weekly AI report email

---

## MODULE 10: Featured Exercise Card

**Purpose:** Surface a single exercise recommendation to drive engagement.

**User Goal:** Discover new exercises; start one quickly.

**Business Goal:** Increase session count and time-on-app.

**Priority:** P1

**Content:**
- "TODAY'S FEATURED EXERCISE" header + "New" badge
- Exercise name: "Shoulder Blade Squeeze"
- Description: "Strengthen upper back and improves posture."
- Stats: 90s / Easy difficulty
- Exercise image/photo (person performing exercise)
- "Start Exercise" button (primary CTA)
- Left/right arrows to browse other exercises

**Animations:**
- Card entry: slide from left
- Exercise image: parallax on mouse move (5px range)
- CTA button: magnetic hover effect
- Arrow navigation: slide-in new exercise

---

## MODULE 11: Weekly & Monthly Progress Chart

**Purpose:** Show break completion trend across both weekly and monthly timeframes.

**User Goal:** See consistency patterns within the week AND across multiple weeks.

**Business Goal:** Make long-term progress visible = prove app value = reduce churn.

**Priority:** P1

**Content:**
- "WEEKLY PROGRESS" header + period dropdown ("This Week ▾")
- Line chart (NOT bar chart): smooth curve with dots
- 4 metrics below chart: Total Breaks / Time Moved / Pain Reduced / Calories Burned
- Period selector: **This Week | Last Week | This Month | Last Month**

**Period Selector — Data Mapping:**

| Period | Time Range | Chart X-axis Labels | Data Source |
|---|---|---|---|
| This Week | Mon–Sun (current) | Mon, Tue, Wed, Thu, Fri, Sat, Sun | `weekly_progress[]` |
| Last Week | Mon–Sun (previous) | Mon, Tue, Wed, Thu, Fri, Sat, Sun | Historical from `scheduled_sessions` |
| This Month | Current calendar month | Week 1, Week 2, Week 3, Week 4 | `monthly_progress[]` |
| Last Month | Previous calendar month | Week 1, Week 2, Week 3, Week 4 | Historical from `scheduled_sessions` |

**New API requirement:** `last_week_progress[]` and `last_month_progress[]` arrays must be added to `/api/dashboard` or exposed via `/api/progress/sessions?period=last_week`.

**Library Required:** Recharts — `LineChart` with `linearGradient` fill and `monotone` interpolation.

**Animations:**
- Line draws from left to right on entry (SVG path animation via Recharts custom dot)
- Dots appear sequentially after line draws
- Hover: dot scales + Recharts tooltip with custom styling
- Period switch: chart fades out → new data draws in (300ms ease)

---

## MODULE 12: Recent Badges

**Purpose:** Celebrate achievements; show gamification progress.

**User Goal:** Feel rewarded; see what to unlock next.

**Business Goal:** Badges = strongest non-break engagement driver.

**Priority:** P2

**Content:**
- "RECENT BADGES" header + "View All" link
- 3 badge cards in a row:
  - Badge icon (SVG/PNG hexagon art)
  - Badge name
  - Badge description
  - Time earned ("2h ago")

**Animations:**
- Badge entry: scale from 0 with spring bounce
- Hover: badge floats + glow intensifies
- New badge (Realtime): celebration animation (scale burst + confetti Lottie)

---

## MODULE 13: Motivational Footer Banner

**Purpose:** End the page with an emotional, brand-forward moment.

**User Goal:** Leave with motivation and reinforcement.

**Business Goal:** Brand recall; reduce bounce; premium feel.

**Content:**
- Dark atmospheric background (cityscape silhouette or abstract)
- Centered headline: "Your body is your most important asset."
- Sub-copy: "Take care of it — one break at a time."
- Silhouette figure with arms raised (victory pose)
- Subtle particle/star field background

**Animations:**
- Background particles: slow drift animation
- Text: fade in on scroll-into-view (IntersectionObserver)
- Figure: slow float animation

---

## MODULE 14: Notification Drawer with Alert Sound

**Purpose:** Surface achievements, reminders, and system messages. Alert user audibly when a break or activity is approaching.

**User Goal:** Stay informed without leaving dashboard; hear a clear audio cue when it's time to move.

**Business Goal:** Drive re-engagement on missed breaks; sound alerts increase break completion rates.

**Content:**
- Slide-in panel from right (400px wide)
- Notification types: Break Reminder / Badge Earned / Streak Alert / Team Activity / **Next Exercise Alert**
- Each: icon + title + body + time + unread indicator
- Mark all read / Clear all actions

**Alert Sound System (Already Partially Built):**

Per [NOTIFICATIONS_TESTING_GUIDE.md](file:///Users/sumit/Documents/Posture/Test/docs/NOTIFICATIONS_TESTING_GUIDE.md), the audio system uses **Web Audio API** (no external files — synthesized in browser):

| Sound Event | Trigger | Audio Spec |
|---|---|---|
| **Break Reminder** | 5 min before `scheduled_at` | Dual-tone chime: 587.33 Hz (D5, 0.4s) → 880 Hz (A5, 0.6s); gain 0.15; exponential decay |
| **Next Exercise Alert** | When `next_session` becomes the active session | Same chime + desktop banner notification with exercise name |
| **Badge Unlock** | `user_badges` INSERT (Realtime) | 3-tone ascending arpeggio (different from reminder) |
| **Goal Complete** | All mission items done | Success chord (major triad) |

**New Requirements for This Module:**
- Wire the break reminder chime to fire at `scheduled_at - 5 minutes` using a client-side timer (compare server time in `next_session.scheduled_at` to `Date.now()`)
- Add user toggle in Settings: "🔔 Sound Alerts" ON/OFF (stored in `user_settings.preferences.notif_sound`)
- Respect `preferences.notif_quiet_start` and `preferences.notif_quiet_end` — do NOT play sound during quiet hours
- Test button available in dev mode (already built in Settings page)

**Animations:**
- Drawer: slide from right (0.25s spring)
- New notification arrival: slide-in from top-right within drawer
- Unread badge: pulse glow on bell icon
- Sound icon on bell: animate to indicate audio is playing (1–2s)

**Future Expansion:**
- Push notifications via service worker (user_devices table already exists)
- Voice read-out: "Your Shoulder Blade Squeeze break is in 1 minute"
- Custom sound themes (calm, energetic, silent)

---

# PART 2 — COMPONENT INVENTORY

| # | Component Name | Reusable? | Static/Dynamic | Data Source | Animation | Loading State | Empty State | Complexity |
|---|---|---|---|---|---|---|---|---|
| 1 | `Sidebar` | Yes | Dynamic | Auth store | Link hover, active indicator | — | — | Medium |
| 2 | `Topbar` | Yes | Dynamic | Auth + notifications | Bell shake, button shimmer | — | — | Low |
| 3 | `HeroSection` | No | Dynamic | `/api/dashboard` | Headline stagger, orb pulse, parallax | Skeleton shimmer | — | High |
| 4 | `AICompanionCard` | No | Dynamic | Future AI API | Float, word reveal | Skeleton | Default copy | High |
| 5 | `StatStrip` | Yes | Dynamic | `/api/dashboard` | Count-up | Skeleton | 0 values | Low |
| 6 | `HealthScoreOrb` | Yes | Dynamic | `/api/dashboard health_score` | Ring draw, pulse | Skeleton ring | Score=0 | Medium |
| 7 | `StatusPanel` | Yes | Dynamic | Future wearables API | Status dot pulse | Skeleton | "No data" | Medium |
| 8 | `MissionCard` | No | Dynamic | `goals` table | Checkbox draw, bar fill, XP burst | Skeleton | "No missions yet" | High |
| 9 | `XPCoin` | Yes | Dynamic | `user_streaks.total_points` | Idle rotation, gain burst | — | — | Low |
| 10 | `NextBreakTimer` | No | Dynamic | `scheduled_sessions` | Number flip, color shift | Skeleton | "No breaks scheduled" | High |
| 11 | `ExercisePreview` | Yes | Dynamic | `exercises` table | Float parallax | Skeleton | — | Low |
| 12 | `MetricRing` | Yes | Dynamic | `/api/dashboard stats` | SVG stroke animation, count-up | Skeleton ring | 0 state | Medium |
| 12 | `MetricRing` | Yes | Dynamic | `/api/dashboard stats` | SVG stroke, count-up | Skeleton ring | 0 state | Medium |
| 13 | `StreakWeekView` | Yes | Dynamic | `user_streaks` + sessions | Staggered checkmarks | Skeleton | All empty | Low |
| 14 | `ActivityTimeline` | No | Dynamic | `/api/dashboard recent_activity` | Line draw, dot pop | Skeleton | "No activity yet" | High |
| 15 | `AIInsightCard` | No | Dynamic | Future AI API | Zone color fill | Skeleton | "Analyzing…" | High |
| 16 | `BodyDiagram` | Yes | Dynamic | Future posture/AI API | Zone color transition | Static fallback | All-green zones | High |
| 17 | `RiskBar` | Yes | Dynamic | AI insight payload | Left-to-right fill | Skeleton | — | Low |
| 18 | `FeaturedExerciseCard` | No | Dynamic | `exercises` (featured=true) | Slide entry | Skeleton | — | Medium |
| 19 | `WeeklyProgressChart` | No | Dynamic | `/api/dashboard progress` | Line draw, dot reveal | Skeleton | Empty chart | High |
| 20 | `ChartMetricStrip` | Yes | Dynamic | `/api/dashboard` | Count-up | Skeleton | 0 values | Low |
| 21 | `RecentBadgesRow` | No | Dynamic | `/api/badges/user` | Scale spring | Skeleton | "No badges yet" | Medium |
| 22 | `BadgeCard` | Yes | Dynamic | `user_badges + badges` | Hover float | — | — | Low |
| 23 | `FooterBanner` | No | Static | Hard-coded copy | Particle drift | — | — | Medium |
| 24 | `NotificationDrawer` | Yes | Dynamic | `/api/notifications` | Slide from right | Skeleton | "All clear!" | Medium |

---

# PART 3 — ASSET REQUIREMENT CHECKLIST


### AI & Illustrations
- [ ] **AI Assistant illustration** — Abstract geometric or robotic head/orb. Used in AI Insight card header. 80×80px. SVG preferred.
- [ ] **Body diagram illustration** — Front-view human outline (gender-neutral). SVG REQUIRED. Must have individually addressable zones (neck, shoulders, back, wrists, hips, legs) via SVG IDs.
- [ ] **Pain body map** — Same as body diagram but for Pain Conditions page (back view also needed).

### Badge Artwork
- [ ] **58 badge icons** — Each badge needs a unique hexagonal icon. SVG or PNG 120×120px. Can AI-generate series. Grouped by category (streak=fire, hydration=water, etc.)

### Empty States
- [ ] **Empty activity illustration** — For "No sessions today" state. 200×200px. Friendly, not clinical.
- [ ] **Empty badges illustration** — For no badges earned state.
- [ ] **Empty timeline illustration** — For "No activity yet" timeline state.
- [ ] **Onboarding wizard illustrations** — 4 steps, each with a unique illustration.

### Background Textures
- [ ] **Noise texture overlay** — Subtle grain for glassmorphism cards (CSS or small PNG tile)

---

## SVG ICONS (Complete List)

All icons should be consistent in style. Recommended: **Lucide** (already installed) covers ~80% of these. Custom ones marked with ★.

### Navigation
- [ ] Dashboard icon
- [ ] Exercise / Running person icon
- [ ] Calendar / Schedule icon
- [ ] Progress / Chart icon
- [ ] Pain / Body icon ★
- [ ] Badge / Medal icon
- [ ] Team / Group icon
- [ ] Settings / Gear icon
- [ ] Upgrade / Diamond icon
- [ ] Notification bell icon
- [ ] Challenges / Target icon ★

### Health & Wellness
- [ ] Heart / Health icon
- [ ] Heartbeat / Pulse icon ★
- [ ] Pain score icon ★
- [ ] Neck zone icon ★
- [ ] Shoulder zone icon ★
- [ ] Wrist zone icon ★
- [ ] Back zone icon ★
- [ ] Hip zone icon ★
- [ ] Eye icon
- [ ] Water / Hydration icon
- [ ] Sleep / Moon icon
- [ ] Breathing / Wind icon ★

### Activity & Exercise
- [ ] Walking / Steps icon
- [ ] Stretch / Yoga icon ★
- [ ] Timer / Clock icon
- [ ] Play icon (exercise start)
- [ ] Pause icon
- [ ] Skip / Next icon
- [ ] Weights / Strength icon ★
- [ ] Beginner badge icon ★
- [ ] Intermediate badge icon ★
- [ ] Advanced badge icon ★

### Gamification
- [ ] XP coin / token icon ★
- [ ] Fire / Streak icon (Lucide: Flame — covered)
- [ ] Star / Achievement icon
- [ ] Trophy icon
- [ ] Leaderboard / Ranking icon ★
- [ ] Crown icon
- [ ] Lightning bolt icon

### AI & Tech
- [ ] AI brain / robot icon ★
- [ ] Camera / Posture icon
- [ ] Wearable / Watch icon ★
- [ ] Sync / Connect icon
- [ ] Analysis / Scan icon ★

### UI Utility
- [ ] Chevron right / left / up / down
- [ ] Arrow right (CTA)
- [ ] Close / X icon
- [ ] Check / Done icon
- [ ] Info circle
- [ ] Warning triangle
- [ ] Plus / Add icon
- [ ] Snooze / Clock icon
- [ ] Export icon
- [ ] Share icon
- [ ] Lock icon (premium gate)

---

## LOTTIE ANIMATIONS

These elements are recommended as Lottie JSON files for maximum quality and small file size.

| # | Name | Where Used | Description | Source |
|---|---|---|---|---|
| 1 | **XP Unlock burst** | Mission card on XP gain | Gold coins + sparkles burst | LottieFiles free library |
| 2 | **Health Pulse** | Health score orb | Ripple rings expanding outward | Custom or LottieFiles |
| 3 | **Mission Complete** | Mission card on all items done | Check burst + confetti | LottieFiles |
| 4 | **Badge Unlock** | Realtime badge celebration | Badge rotating + sparkle | LottieFiles |
| 5 | **Confetti Burst** | Badge celebration overlay | Full-screen colored confetti | LottieFiles |
| 6 | **AI Thinking** | AI Insight card while loading | 3-dot pulse or brain wave | LottieFiles |
| 7 | **Streak Fire** | Sidebar streak widget | Animated fire flame | LottieFiles |
| 8 | **Loading Spinner** | All skeleton fallbacks | Smooth branded ring | Custom |
| 9 | **Success Check** | Session completed | Check draws in circle | LottieFiles |
| 10 | **Empty State wave** | No sessions today state | Gentle wave/idle character | LottieFiles |
| 11 | **Hydration drop** | Hydration metric ring | Water drop filling | LottieFiles |
| 12 | **Notification ping** | Bell icon on new item | Bell ring animation | LottieFiles |

---

# PART 4 — MOTION DESIGN PLAN

---

## Global Motion Principles

- **Duration scale**: Micro = 80ms / Fast = 150ms / Normal = 300ms / Slow = 600ms / Cinematic = 1200ms
- **Easing**: Spring (stiffness: 300, damping: 30) for interactive; ease-out for entries; ease-in-out for transitions
- **Reduced motion**: All animations respect `prefers-reduced-motion: reduce` — degraded to instant
- **Motion hierarchy**: P1 (Hero) → P2 (Content) → P3 (Micro) — higher priority motions run first

---

## Per-Section Motion Specs

### Sidebar
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Entry | Slide from left (x: -240 → 0) | 400ms ease-out | Grounds navigation spatially |
| Nav hover | x: +6px + bg fill | 150ms spring | Tactile, responsive |
| Active change | Left border scale height 0→100% | 200ms ease-out | Communicates selection clearly |
| Streak flame | Scale pulse 1→1.05→1 (loop, 3s) | 3000ms ease-in-out | Life in idle state; draws attention |
| Collapse | Width 240→60px + icon reveal | 300ms spring | Smooth, not jarring |

### Topbar
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Page load | Greeting: chars fade in staggered | 600ms (30ms stagger) | Premium first impression |
| Emoji mount | Rotate ±15° × 2 | 500ms ease-out | Friendly, human |
| Bell new notification | Shake: rotate[0,-12,10,-8,6,0] | 400ms ease-out | Urgency without alarm |
| Bell badge enter | Scale spring from 0 | 300ms spring | Satisfying pop |
| Start Break button | Shimmer sweep (CSS @keyframes) | 2s linear infinite | Draws eye to primary CTA |

### Hero Section
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Entry | Words fade in stagger (top→bottom) | 800ms (100ms stagger) | Cinematic reveal; storytelling |
| Stat numbers | Count-up from 0 | 1200ms ease-out | Shows app activity and value |
| Orb ring | stroke-dashoffset 339→target | 1200ms ease-out | Satisfying metric reveal |
| Orb pulse | Scale 1→1.02→1 (loop, 4s) | 4000ms ease-in-out | "Alive" health heartbeat |
| Status dots | Fade in stagger | 400ms (50ms stagger) | Clean, non-distracting |
| Character image | Mouse parallax (8px range) | Real-time, spring | Depth; premium interaction |
| Character float | y: 0→-6→0 (loop, 5s) | 5000ms ease-in-out | Organic, subtle life |

### Mission Card
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Card entry | Slide up + fade | 300ms spring | Grounded entry |
| Progress bar fill | Width 0→target | 800ms ease-out | Immediate progress feeling |
| Checkbox complete | SVG path drawIn → bar fill | 300ms ease-out | Satisfying completion feedback |
| XP gain | Number flies upward (+200XP) | 400ms ease-out | Classic game reward feel |
| XP coin idle | Rotate 360° slow | 8s linear infinite | Premium idle animation |
| XP coin click | Scale burst + glow | 200ms spring | Responsive to touch |

### Next Break Timer
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Mount | Slide from right + fade | 300ms spring | Important info earns emphasis |
| Second tick | Number flip (perspective 3D) | 80ms ease-in | Crisp; reads as real clock |
| < 60s | Color transition: accent → amber | 500ms ease | Gradual urgency escalation |
| < 10s | Color: amber → red + shake | 300ms ease | Clear "do it now" signal |
| Button hover | Scale 1.04 + shadow glow + y:-2 | 150ms spring | Magnetic, premium |
| Button idle | Shimmer sweep (CSS) | 2s linear infinite | CTA emphasis |

### Metric Rings
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Entry | stroke-dashoffset 0→value (stagger) | 1000ms ease-out (100ms stagger) | Reveals performance satisfyingly |
| Count-up | 0→value inside ring | 1000ms ease-out | Matches ring draw |
| Hover | Scale 1.04 + glow intensity +50% | 150ms spring | Tactile feedback |
| Realtime update | Delta animation (old→new) | 600ms ease-out | Live data feels real |

### Activity Timeline
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Entry | Line draws left to right (SVG) | 800ms ease-out | Storytelling motion |
| Dots | Scale spring stagger after line | 600ms (80ms stagger) | Sequential narrative |
| New event (Realtime) | Dot slides in from right | 400ms spring | Non-disruptive live update |
| Hover dot | Scale 1.2 + tooltip slides up | 150ms spring | Readable interaction |

### Weekly Progress Chart
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Entry | Line draws from left | 1000ms ease-out | Chart reveal |
| Dots | Appear after line with stagger | 200ms (50ms stagger) | — |
| Period switch | Fade out + draw new line | 600ms ease | Clean data transition |
| Hover | Dot scale + tooltip | 150ms spring | — |

### Badge Cards
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Entry | Scale spring 0→1 with stagger | 400ms spring (80ms stagger) | Playful, earned |
| Hover | Float y:-4 + glow expand | 200ms spring | Premium collectible feel |
| New badge unlock | Scale burst + confetti Lottie | 500ms spring | Celebration |

### Footer Banner
| Trigger | Animation | Duration | Why |
|---|---|---|---|
| Scroll into view | Fade in + scale 0.96→1 | 600ms ease-out | Scroll-based reveal |
| Particles | Drift random Y (CSS) | 8–15s linear infinite | Atmospheric, non-distracting |
| Figure | Float animation | 6s ease-in-out infinite | Life in final section |

---

# PART 5 — DATA REQUIREMENT PLAN

| Widget | Required Data | API Endpoint | DB Table | Update Freq | Realtime? | Cached? | Historical? |
|---|---|---|---|---|---|---|---|
| Greeting | display_name, plan | `/api/auth/me` | `profiles` | On login | No | Yes (store) | No |
| Health Orb | score, consistency_pct, pain_avg, streak_days | `/api/dashboard` | Computed | On load | Partial | 5min | No |
| Stat Strip | total_sessions, avg pain, streak | `/api/dashboard stats` | Multiple | On load | No | 5min | No |
| Status Panel | Posture, Activity, Hydration, Sleep | Future wearables API | Future tables | Real-time | Yes (future) | No | No |
| Mission Card | goals list + progress | `/api/progress/goals` | `goals` | Per action | No | 1min | No |
| XP Coin | total_points | `/api/dashboard` | `user_streaks` | On badge earn | Yes | 5min | No |
| Next Break Timer | next session time + title | `/api/dashboard next_session` | `scheduled_sessions` | On load | Via Realtime channel | No | No |
| Metric Rings — Breaks | breaks_today, breaks_target | `/api/dashboard stats` | `scheduled_sessions` | On session complete | Yes | No | No |
| Metric Rings — Pain | pain_score | `/api/dashboard stats` | `user_metrics` | On log | No | 5min | Yes |
| Metric Rings — Hydration | hydration_count | Future: `/api/hydration` | Future table | Per log | No | 1min | Yes |
| Metric Rings — Focus | focus_score | Future: computed | Future | Daily | No | 1 day | Yes |
| Streak Week View | current_streak, last 7 days completion | `/api/dashboard` | `user_streaks` + sessions | On session | Yes | 5min | No |
| Activity Timeline | recent_activity list | `/api/dashboard recent_activity` | `scheduled_sessions` | On session | Yes | No | No |
| AI Insight | Pattern analysis | Future: `/api/ai/insight` | Multiple | Every 4h | No | 4h | Yes |
| Body Diagram | Risk zones | Future: AI payload | Computed | Every 4h | No | 4h | No |
| Featured Exercise | exercises featured=true | `/api/exercises?featuredOnly=true` | `exercises` | Daily | No | 1 day | No |
| Weekly Chart | weekly_progress array | `/api/dashboard` | `scheduled_sessions` | On session | Partial | 5min | 90 days |
| Chart metrics | Total breaks, time, pain delta | `/api/dashboard stats` | Multiple | On session | No | 5min | 90 days |
| Recent Badges | Last 3 earned | `/api/badges/user` | `user_badges` | On badge earn | Yes | No | No |
| Notifications | notifications list | `/api/notifications` | `notifications` | Per event | Yes | No | No |
| Footer banner | Static | None | None | Never | No | Forever | No |

---

# PART 6 — FUTURE-READY DESIGN

## Reserved Dashboard Zones

The dashboard grid must be designed to accommodate these future modules without restructuring:

### Zone: AI Coach Strip (Below Hero)
- Location: Between Hero and Mission row
- Dimensions: Full-width, 80px tall collapsed; expandable to 400px
- Future content: AI chat interface, daily recommendation, voice input
- Placeholder now: thin gradient line with "AI Coach — Coming Soon" (hidden for free)

### Zone: Live Posture Tracker (Top-right panel overlay)
- Location: Status panel (already designed) → becomes real-time posture data feed
- Current: Static "Posture: Good" text
- Future: MediaPipe camera feed → shoulder angle → live score → warning alerts

### Zone: Wearables/Health Connect (Status panel slots)
- Currently 4 static rows (Posture, Activity, Hydration, Sleep)
- Each row is already designed to accept data from any source
- Future: Apple Health → Sleep real data; Fitbit → Activity real data; Oura → HRV

### Zone: Calendar Integration (Timeline expansion)
- Activity Timeline is designed to accept any event type
- Future: Google Calendar / Outlook events appear as grey blocks between activities
- No visual change needed — just data expansion

### Zone: Community / Social (New page link in sidebar)
- Reserve sidebar slot: "Community" nav item
- Dashboard widget: "Team Feed" card (same GlassCard component) below Recent Badges

### Zone: Corporate Dashboard Mode
- Entire dashboard content replaced when user.role === 'coach' or 'admin'
- Same layout shell, different widgets
- No structural redesign needed — widget composition change only

### Zone: Leaderboard Widget
- Replace or join "Recent Badges" row with optional "Leaderboard" widget
- Toggle: "Badges | Leaderboard" tab in section header

### Zone: Sleep / Recovery Module
- Expand Health Score ring into a full card with sub-metrics
- Add "Recovery Score" ring alongside Health Score

### Zone: Challenges Widget
- Can replace Mission Card on certain days / for certain user segments
- Same card shell, different content component

---

# PART 7 — DESIGN SYSTEM

## Color Palette

```
Background:    #070A0E  (Primary dark — deepest layer)
Surface:       #0D1117  (Cards — one level up)
Card:          #131A23  (Elevated card background)
Border:        rgba(255,255,255,0.06)  (Subtle borders)

Accent:        #C8F135  (Lime green — primary brand, CTAs)
Accent2:       #00D4AA  (Teal — secondary highlights)
AccentBlue:    #4F9EF8  (Blue — informational)
AccentAmber:   #F1A935  (Amber — streak / warnings)
AccentRed:     #EF4444  (Red — pain high / errors)
AccentPurple:  #9B5DE5  (Purple — XP/gamification) ← CONFIRM: "Purple Ban" in agent rules applies

Text:          #F0F4F8  (Primary text)
TextMuted:     #6B7A99  (Secondary/label text)
TextFaint:     #3D4E6B  (Disabled / placeholder)

Glow Green:    rgba(200,241,53,0.15)  (Card glow)
Glow Teal:     rgba(0,212,170,0.12)
Glow Amber:    rgba(241,169,53,0.12)
```

> **Note:** Check agent rules — "Purple Ban" may prohibit the purple accent. If confirmed, replace with deep blue (#2563EB) for gamification elements.

## Typography Hierarchy

```
Font Display:  "Plus Jakarta Sans" or "Space Grotesk" — headlines, hero text
Font Body:     "Inter" — all body text (already likely in use)
Font Mono:     "JetBrains Mono" or "Fira Code" — countdown timer numbers only

Scale:
H1 (Hero):     3.5rem / 700 weight / line-height 1.1
H2 (Section):  1.75rem / 700 weight
H3 (Card):     1.1rem / 600 weight
Label:         0.7rem / 500 weight / uppercase / letter-spacing 0.08em
Body:          0.875rem / 400 weight
Metric:        2.5rem / 800 weight (KPI numbers)
Timer:         3.5rem / 800 weight / monospace
```

## Spacing System

```
Base unit: 4px
XS:   4px
S:    8px
M:    16px
L:    24px
XL:   32px
2XL:  48px
3XL:  64px
4XL:  96px
```

## Border Radius

```
Button:      10px
Card:        20px
Badge:       99px (pill)
Input:       12px
Avatar:      50% (circle)
Ring:        50%
Tag:         8px
```

## Elevation / Shadow System

```
Level 0: No shadow (flat background elements)
Level 1: 0 2px 8px rgba(0,0,0,0.3) — subtle cards
Level 2: 0 8px 32px rgba(0,0,0,0.4) — elevated cards
Level 3: 0 16px 64px rgba(0,0,0,0.5) + color glow — modal / featured
Level 4: 0 24px 80px rgba(0,0,0,0.6) + intense glow — hero orb
```

## Glass Effect System

```
Glass-SM:  backdrop-filter: blur(8px);  background: rgba(13,17,23,0.6); border: 1px solid rgba(255,255,255,0.06)
Glass-MD:  backdrop-filter: blur(16px); background: rgba(13,17,23,0.7); border: 1px solid rgba(255,255,255,0.08)
Glass-LG:  backdrop-filter: blur(24px); background: rgba(13,17,23,0.8); border: 1px solid rgba(255,255,255,0.10)
Glass-Card: glass-MD + box-shadow Level 2 + optional color glow on border
```

## Card System

```
Standard Card:  Glass-MD + radius-20 + padding-24 + Level-2 shadow
Hero Card:      Glass-LG + radius-24 + padding-32 + Level-4 shadow + glow border
Metric Card:    Glass-SM + radius-16 + padding-20 + Level-1 shadow
Badge Card:     Glass-SM + radius-16 + padding-16 + hover glow
Status Row:     No card — transparent + border-bottom only
```

## Button Variants

```
Primary:    bg: #C8F135, color: #070A0E, radius: 10px, padding: 12px 24px, font-weight: 700
Secondary:  bg: transparent, border: 1px solid rgba(255,255,255,0.15), color: #F0F4F8
Ghost:      bg: rgba(200,241,53,0.08), color: #C8F135
Danger:     bg: rgba(239,68,68,0.12), color: #EF4444
Upgrade:    bg: gradient(135deg, #F1A935, #FF6B35), color: #070A0E
Icon-only:  bg: rgba(255,255,255,0.06), radius: 10px, size: 40×40px
```

## Status Colors

```
Success:     #22C55E / glow: rgba(34,197,94,0.15)
Warning:     #F1A935 / glow: rgba(241,169,53,0.15)
Error:       #EF4444 / glow: rgba(239,68,68,0.15)
Info:        #4F9EF8 / glow: rgba(79,158,248,0.15)
Neutral:     #6B7A99 / no glow
```

## Grid System

```
Dashboard layout:
  Sidebar: 240px fixed
  Content: calc(100% - 240px)
  Content grid: 12 columns, 24px gap
  
  Hero: full 12 cols
  Mission + Timer: 8 + 4 cols
  Metric rings: 8 cols (2×2 inside) + Streak: 4 cols
  Timeline: 8 cols + AI Insight: 4 cols
  Exercise + Chart + Badges: 4 + 5 + 3 cols
```

## Glow Effect System

```
Accent Glow:  box-shadow: 0 0 20px rgba(200,241,53,0.3), 0 0 60px rgba(200,241,53,0.1)
Teal Glow:    box-shadow: 0 0 20px rgba(0,212,170,0.3), 0 0 60px rgba(0,212,170,0.1)
Amber Glow:   box-shadow: 0 0 20px rgba(241,169,53,0.3), 0 0 60px rgba(241,169,53,0.1)
Red Glow:     box-shadow: 0 0 20px rgba(239,68,68,0.3), 0 0 60px rgba(239,68,68,0.1)
```

---

# PART 8 — RESPONSIVE PLANNING

| Breakpoint | Width | Sidebar | Hero | Grid | Notes |
|---|---|---|---|---|---|
| **Mobile** | < 640px | Bottom tab bar (5 icons) | Stacked; no character image; compact orb | 1 column | Scroll sections vertically; hide decorative elements |
| **Tablet Portrait** | 640–768px | Hidden; hamburger menu | Stacked 2-col | 2 columns | Touch-optimized tap targets |
| **Tablet Landscape** | 768–1024px | Collapsed (60px icons) | 2-column (no status panel) | 6-col grid | Semi-compact; most features visible |
| **Laptop** | 1024–1440px | Full sidebar (240px) | 3-column hero | 12-col grid | Standard experience |
| **Desktop** | 1440–1920px | Full sidebar (240px) | 3-column hero, larger orb | 12-col grid + max-width 1400px | Optimal experience |
| **Ultra-wide** | > 1920px | Full sidebar (240px) | Constrained center | max-width: 1680px centered | Prevent overstretch |

### Touch Considerations
- All tap targets: minimum 44×44px
- Swipe on timeline: horizontal scroll
- Swipe on badge row: horizontal scroll
- Snooze button: large target on mobile
- Timer card: full-width on mobile

---

# PART 9 — IMPLEMENTATION ROADMAP

---

## PHASE 1 — Layout, Structure, Data Wiring (Week 1–2)

**Goal:** Dashboard renders real data in the new grid layout. No advanced animations yet.

| Task | Component | Priority |
|---|---|---|
| Create new `GlassCard` base component | GlassCard | P0 |
| Implement new 12-column dashboard grid | AppLayout / Dashboard | P0 |
| Rebuild Sidebar with new design system | Sidebar | P0 |
| Rebuild Topbar with new buttons | Topbar | P0 |
| Build Hero section structure (no animations) | HeroSection | P0 |
| Implement HealthScoreOrb (SVG) | HealthScoreOrb | P0 |
| Build Stat Strip | StatStrip | P0 |
| Rebuild Next Break Timer | NextBreakTimer | P0 |
| Rebuild Mission Card (from goals API) | MissionCard | P0 |
| Build Metric Rings (4×) | MetricRing | P1 |
| Rebuild Streak Week View | StreakWeekView | P1 |
| Build Activity Timeline | ActivityTimeline | P1 |
| Install Recharts → Rebuild Weekly Progress Chart | WeeklyProgressChart | P1 |
| Build Recent Badges row | RecentBadgesRow | P1 |
| Build Footer Banner | FooterBanner | P2 |
| Build responsive breakpoints | All | P0 |
| Create design token CSS variables | tokens.css | P0 |

**Data dependencies:** Session auto-generator must also be built in Phase 1 or dashboard remains empty.

---

## PHASE 2 — Animations, Motion, Polish (Week 3–4)

**Goal:** Every element has its correct animation. Dashboard feels alive.

| Task | Component | Priority |
|---|---|---|
| Framer Motion page transition (AnimatePresence) | Router | P0 |
| Hero headline word-by-word stagger | HeroSection | P0 |
| HealthScoreOrb ring draw animation | HealthScoreOrb | P0 |
| Orb breathing pulse | HealthScoreOrb | P1 |
| Metric rings SVG draw animation | MetricRing | P0 |
| Activity Timeline SVG line draw + dot stagger | ActivityTimeline | P0 |
| Mission card progress bar fill animation | MissionCard | P0 |
| XP coin idle rotation | XPCoin | P1 |
| Next Break number flip (CSS 3D) | NextBreakTimer | P1 |
| Streak checkmarks stagger entry | StreakWeekView | P1 |
| Badge hover glow + float | BadgeCard | P1 |
| Chart line draw + dot reveal | WeeklyProgressChart | P1 |
| Mouse parallax on hero character | HeroSection | P2 |
| Magnetic button effect | MagneticButton | P2 |
| Sidebar nav hover/active animations | Sidebar | P1 |
| Notification drawer slide animation | NotificationDrawer | P1 |
| Lottie integration: badge unlock, confetti | LottiePlayer | P1 |
| Skeleton shimmer states | SkeletonShimmer | P0 |

---

## PHASE 3 — AI, Gamification, Intelligence (Week 5–7)

**Goal:** Dashboard becomes smart. AI insight, XP engine, body diagram.

| Task | Component | Priority |
|---|---|---|
| Build AI Insight Card (static insight copy first) | AIInsightCard | P1 |
| Build Body Diagram SVG (addressable zones) | BodyDiagram | P1 |
| Wire risk bars to user condition data | RiskBar | P1 |
| Build XP system: points → progress → level | XPSystem | P1 |
| Connect Challenges as Mission source | MissionCard | P2 |
| Build AI thinking loading state | AIInsightCard | P2 |
| Realtime: session complete → timeline update | ActivityTimeline | P0 |
| Realtime: badge earn → celebration overlay | BadgeCard | P0 |
| Realtime: streak update → streak widget | StreakWeekView | P0 |
| Status Panel: connect to user_settings data | StatusPanel | P2 |
| Pain tracker → connect to real per-condition data | PainTracker | P1 |
| Notification auto-write on session complete | Backend | P1 |

---

## PHASE 4 — Advanced Motion, Particles, Performance (Week 8–10)

**Goal:** Production-grade performance. 60fps guaranteed. Premium feel maximized.

| Task | Component | Priority |
|---|---|---|
| ParticleField component (Three.js mini, canvas-based) | ParticleField | P2 |
| Footer banner particle drift | FooterBanner | P2 |
| Posture detection integration (MediaPipe) | StatusPanel | P3 |
| Bundle analysis + code splitting | Build | P0 |
| Three.js tree-shaking | CinematicCanvas | P0 |
| Image lazy loading + blur-up placeholder | All images | P0 |
| Lottie code splitting (load on demand) | LottiePlayer | P1 |
| Lighthouse score ≥ 85 on Performance | All | P0 |
| Safari backdrop-filter fallback | GlassCard | P0 |
| Reduced motion audit (all components) | All | P0 |
| Voice assistant integration (future) | VoiceAssistant | P3 |

---

# PART 10 — ASSETS I MUST DELIVER

---

## ✅ REQUIRED BEFORE DEVELOPMENT STARTS

| Asset | Purpose | Format | Size | Transparent | AI Generable? | Source |
|---|---|---|---|---|---|---|
| Hero character PNG | Hero section main image | PNG @2x | 800×1000px | Yes ✅ | Yes (Midjourney) | AI or Stock |
| Body diagram SVG | AI Insight card + Pain map | SVG | 300×400px | Yes ✅ | No — must be custom | Illustrator/Figma |
| 50 exercise thumbnails | Exercise library + break modal | JPG/PNG | 400×300px | No | Yes (Midjourney) | AI or Stock |
| Design token decisions | CSS variables: colors, fonts | Doc / Figma | — | — | — | Designer decision |
| Typography selection | Font family confirmation | — | — | — | — | Designer decision |

---

## 🟡 OPTIONAL (Recommended for Quality)

| Asset | Purpose | Format | Size | Transparent | AI Generable? | Source |
|---|---|---|---|---|---|---|
| 58 badge hexagon icons | Badges page + dashboard | SVG or PNG | 120×120px | Yes ✅ | Yes (Midjourney) | AI or Figma |
| Footer banner background | Footer atmospheric art | PNG/SVG | 1920×400px | No | Yes (Midjourney) | AI |
| AI assistant illustration | AI insight card header | SVG | 80×80px | Yes ✅ | Yes | Figma |
| Lottie: Badge unlock | Celebration overlay | .json | — | — | LottieFiles | LottieFiles.com |
| Lottie: Confetti | Badge celebration | .json | — | — | LottieFiles | LottieFiles.com |
| Lottie: Success check | Session complete | .json | — | — | LottieFiles | LottieFiles.com |
| Lottie: AI thinking | AI loading state | .json | — | — | LottieFiles | LottieFiles.com |
| Lottie: XP burst | XP gain animation | .json | — | — | LottieFiles | LottieFiles.com |
| Noise texture PNG | Glassmorphism overlay | PNG tile 200×200px | 200×200px | No | No — download | Grainy.gradient.io |

---

## 💡 NICE TO HAVE

| Asset | Purpose | Format | Notes |
|---|---|---|---|
| 3D health orb render | Hero section orb (replaces SVG ring) | PNG/WebP @2x | Blender or Spline render |
| Footer figure silhouette | Victory pose person in footer | SVG | Can be pure CSS SVG |
| Pain body map (back view) | Pain conditions page | SVG | Mirror of body diagram |
| Custom icon set | 15 custom health icons | SVG sprite | Brand consistency over Lucide |
| Empty state illustrations (4×) | No data states | SVG/PNG | Friendly, branded |
| Exercise video thumbnails | Break modal exercise step images | GIF or WebP | 15fps max; 400×300px |
| Team trophy illustration | Team leaderboard | SVG | For future phase |
| Lottie: Streak fire | Sidebar streak | .json | LottieFiles premium |
| Lottie: Health pulse | Health orb heartbeat | .json | LottieFiles |
| Onboarding step illustrations (4×) | Onboarding wizard | SVG/PNG | 4 unique scenes |

---

## Asset Delivery Checklist Summary

### 🔴 REQUIRED — Block development until delivered

| # | Asset Name | File Name | Size | Format | Transparent |
|---|---|---|---|---|---|
| 1 | Hero character | `hero-character.png` | 1600×2000px (800×1000 @2x) | PNG | ✅ Yes |
| 2 | Body diagram — front view | `body-diagram-front.svg` | 160×280px (viewbox 0 0 160 280) | SVG | ✅ Yes |
| 3 | Body diagram — back view | `body-diagram-back.svg` | 160×280px (viewbox 0 0 160 280) | SVG | ✅ Yes |
| 4–53 | Exercise thumbnails (50 images) | `exercise-{slug}.jpg` *(see full list in Part 3)* | 400×300px each | JPG | No |
| 54 | Color palette decision | *(design doc / Figma token file)* | — | — | — |
| 55 | Font selection confirmation | *(design doc)* | — | — | — |

**Total: 55 items (53 files + 2 design decisions)**

---

### 🟡 OPTIONAL — Start development, add before launch

| # | Asset Name | File Name | Size | Format | Transparent |
|---|---|---|---|---|---|
| 1 | Featured exercise card image | `exercise-featured-{slug}.jpg` | 600×400px | JPG | No |
| 2–59 | Badge hexagon icons (58 badges) | `badge-{slug}.svg` | 120×120px each | SVG | ✅ Yes |
| 60 | Footer banner background | `footer-banner-bg.jpg` | 1920×400px | JPG | No |
| 61 | Hero character glow overlay | `hero-character-glow.png` | 1600×2000px | PNG | ✅ Yes |
| 62 | AI assistant icon (Option A — star orb) | `ai-icon.svg` | 40×40px | SVG | ✅ Yes |
| 63 | Noise grain texture tile | `noise-texture.png` | 200×200px | PNG | No (5% opacity overlay) |
| 64 | Lottie — Badge unlock | `lottie-badge-unlock.json` | — | .json | — |
| 65 | Lottie — Confetti burst | `lottie-confetti.json` | — | .json | — |
| 66 | Lottie — Success check | `lottie-success.json` | — | .json | — |
| 67 | Lottie — AI thinking | `lottie-ai-thinking.json` | — | .json | — |
| 68 | Lottie — XP burst | `lottie-xp-burst.json` | — | .json | — |

**Total: 68 items (including 58 badge SVGs)**

---

### 💡 NICE TO HAVE — Phase 3+, not blocking

| # | Asset Name | File Name | Size | Format | Transparent |
|---|---|---|---|---|---|
| 1 | 3D health orb render | `health-orb-3d.png` | 400×400px @2x | PNG | ✅ Yes |
| 2 | Empty state — no sessions | `empty-sessions.svg` | 200×200px | SVG | ✅ Yes |
| 3 | Empty state — no badges | `empty-badges.svg` | 200×200px | SVG | ✅ Yes |
| 4 | Empty state — no timeline | `empty-timeline.svg` | 200×160px | SVG | ✅ Yes |
| 5 | Empty state — onboarding done | `empty-onboarding-done.svg` | 240×240px | SVG | ✅ Yes |
| 6 | Footer banner figure (victory pose) | `footer-figure.png` | 600×800px @2x | PNG | ✅ Yes |
| 7 | Pain body map — back view (larger) | `body-map-back-full.svg` | 240×400px | SVG | ✅ Yes |
| 8–22 | Custom health SVG icon set (15 icons) | `icon-{name}.svg` | 24×24px each | SVG | ✅ Yes |
| 23–72 | Exercise video thumbnails (50 GIFs) | `exercise-{slug}-preview.gif` | 400×300px, 15fps | GIF / WebP | No |
| 73–76 | Onboarding step illustrations (4×) | `onboarding-step-{1-4}.svg` | 320×240px each | SVG | ✅ Yes |
| 77 | Lottie — Streak fire | `lottie-streak-fire.json` | — | .json | — |
| 78 | Lottie — Health pulse | `lottie-health-pulse.json` | — | .json | — |
| 79 | Team trophy illustration | `illustration-team-trophy.svg` | 200×200px | SVG | ✅ Yes |

**Total: 79 items**

---

### Grand Total Asset Count

| Priority | Files | Blocking? |
|---|---|---|
| 🔴 Required | 53 files + 2 decisions | Yes — no development without these |
| 🟡 Optional | 68 files | No — add during or after Phase 1 |
| 💡 Nice to Have | 79 files | No — Phase 3+ only |
| **Total** | **200 files** | — |

---

## FINAL NOTES FOR DEVELOPMENT HANDOFF

> [!IMPORTANT]
> **Session Auto-Generator is Required Before UI Development Matters.** If `scheduled_sessions` stays empty, the new premium dashboard will look exactly like the current one — all widgets showing 0 or empty states.

> [!WARNING]
> **Recharts (or Nivo) Must Be Installed.** The current codebase has no chart library. The weekly progress chart and future charts cannot be built without one. Recommend Recharts (smallest bundle, most compatible with React 19).

> [!NOTE]
> **Framer Motion v12 Is Already Installed** — no new animation library needed. GSAP is available for complex scroll-driven sequences (already used on landing page). Avoid mixing GSAP and Framer Motion on the same element.

> [!TIP]
> **Build GlassCard First.** This single reusable component underpins every card on the dashboard. Getting it right (backdrop-filter, border glow, shadow elevation, hover state) before building individual cards saves significant rework time.

---

*Document version 1.0 | Ready for development handoff | MicroMove Dashboard Redesign*
*Next step: Confirm asset delivery dates → Begin Phase 1 implementation*
