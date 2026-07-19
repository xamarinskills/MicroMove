# MicroMove — Desk Wellness Platform

> **"Move More. Hurt Less."**  
> The only desk-wellness platform that turns your micro-breaks into guided, condition-safe exercises — tracking your pain, streak, and health score in one cinematic dashboard.

---

## What Is MicroMove?

MicroMove is a **SaaS desk-wellness web application** for people who spend 6+ hours a day at a computer. It schedules intelligent micro-exercise breaks, guides users through 90-second targeted exercises, tracks pain conditions, and gamifies healthy movement habits with streaks, XP, and 58 badges.

Unlike simple break-reminder utilities (Stretchly, Workrave), MicroMove is a **full platform** with accounts, progress history, a guided exercise player (with MediaPipe AI readiness check), team/corporate features, and a freemium subscription model.

---

## Target Audience

| Segment | Description |
|---|---|
| **Individual desk workers** | Developers, designers, analysts, remote employees experiencing neck/back/wrist pain |
| **Corporate HR / Wellness teams** | Team dashboards, department leaderboards, group challenges |
| **Pain-condition-aware users** | People self-managing Tech Neck, Carpal Tunnel, Sciatica, etc. who need safe, filtered exercises |
| **Freelancers / Students** | Users who need structured movement reminders without gym disruption |

---

## Core Features

| Feature | Description |
|---|---|
| **Smart Break Scheduler** | Deterministic daily schedule from work hours + fitness level + exercise pool |
| **50+ Exercise Library** | Exercises across Neck, Back, Wrists, Hips, Eyes, Breathing, Full Body |
| **Guided Exercise Player** | Full-screen player with MediaPipe Pose readiness check, step-by-step timer |
| **Pain Condition Tracking** | Users declare conditions; exercises are filtered accordingly |
| **Health Score** | Computed from consistency, pain improvement, and streak |
| **Streak Engine** | Daily streak via Supabase function `handle_session_completion` |
| **58 Badges** | 12 badge categories — milestone, consistency, behaviour-triggered |
| **XP System** | XP logged per session, hydration log, streak milestone |
| **Hydration Tracking** | Daily goals, glass-size settings, schedule-integrated hydration reminders |
| **Team Dashboard** | Corporate teams with member management, leaderboards |
| **AI Insights** | Gemini/Groq-powered daily coach messages and habit recommendations |
| **Web Push Notifications** | VAPID-based, quiet hours, per-type toggles |
| **Google Calendar Integration** | OAuth-based, caches meetings for schedule awareness |

---

## Subscription Plans

| Plan | Features |
|---|---|
| **Free** | Basic exercises, limited schedule, streaks |
| **Basic** | Health Score, Pain Charts, Progress Analytics |
| **Pro** | All Basic + advanced AI insights |
| **Team** | All Pro + Team dashboard, department leaderboards, admin panel |

---

## Tech Stack

### Frontend
| Tool | Purpose |
|---|---|
| React 19 + TypeScript 6 | UI framework |
| Vite 8 | Dev server + bundler |
| React Router v7 | Client-side routing |
| TanStack Query v5 | Server state + caching |
| Zustand v5 | Auth store (client state) |
| Framer Motion v12 | Animations |
| GSAP 3 | Landing page scroll animations |
| Three.js / React Three Fiber | WebGL landing page |
| MediaPipe Pose | Real-time posture detection |
| Recharts | Progress charts |
| Lottie React | Badge unlock celebrations |
| Tailwind CSS v4 | Utility styles |

### Backend API (`/micromove-api`)
| Tool | Purpose |
|---|---|
| Node.js 18+ + Express 4 | HTTP server |
| TypeScript 5 | Type safety |
| Helmet + CORS + HPP | Security middleware |
| express-rate-limit | Per-route rate limiting |
| Stripe | Billing + webhooks |
| Winston | Structured logging |

### Database & Infrastructure
| Tool | Purpose |
|---|---|
| **Supabase** (project: `yibuufuvvxdlltagsaex`) | PostgreSQL, Auth (JWT), Realtime, Storage |
| **Vercel** | Frontend + API deployment |
| **Netlify** | Alternative frontend deployment |

---

## Database Schema Overview (49 Tables)

### Core User Tables
| Table | Purpose |
|---|---|
| `profiles` | User profile — display_name, avatar, role, plan, first/last name, job_title, department |
| `user_settings` | Per-user settings — work hours, break interval, notifications, theme, accent color |
| `user_onboarding` | Onboarding state — fitness_level, primary_goals, work_setup, hours_at_desk |
| `user_streaks` | current_streak, longest_streak, last_active_date, total_sessions, total_points |

### Exercise Tables
| Table | Purpose |
|---|---|
| `exercises` | id, slug, name, category_id, difficulty, duration_sec, steps_json, muscle_groups, pain_areas |
| `exercise_categories` | Category groupings (Neck, Back, Wrists, etc.) |
| `exercise_media` | Video/GIF/image assets ordered by sort_order |
| `exercise_tags` + `tags` | Exercise tagging system |
| `exercise_restrictions` | Condition-specific exercise safety restrictions |
| `user_favourite_exercises` | User bookmarks |

### Schedule & Sessions
| Table | Purpose |
|---|---|
| `scheduled_sessions` | id, user_id, title, scheduled_at, status (scheduled/in_progress/completed/skipped/cancelled), mood_before/after |
| `session_exercises` | Exercise performed within a session |
| `recurrence_rules` | Recurring schedule patterns |

### Health & Progress
| Table | Purpose |
|---|---|
| `conditions` | Pain conditions library (Tech Neck, Carpal Tunnel, etc.) |
| `user_conditions` | User's active conditions with severity and onset_date |
| `progress_logs` | Historical pain and health score logs |
| `user_metrics` | Aggregated daily/weekly metrics |
| `hydration_logs` | Water intake logs with amount_ml and logged_at |
| `hydration_goals` | Daily target, glass_size, reminder_times |

### Gamification
| Table | Purpose |
|---|---|
| `badges` | Badge definitions (58 badges, 12 categories) |
| `user_badges` | Earned badges with earned_at and trigger_ref |
| `xp_transactions` | XP ledger with amount, reason, source_id |
| `missions` + `mission_completions` | Daily mission system |
| `user_streaks` | Streak tracking |

### Teams
| Table | Purpose |
|---|---|
| `teams` | Team entity — name, slug, owner_id, plan, max_members |
| `team_members` | Membership with role (admin/member) |
| `coach_assignments` | Coach-to-user assignments |

### Billing
| Table | Purpose |
|---|---|
| `subscriptions` | Active subscriptions per user |
| `subscription_plans` | Plan definitions |
| `invoices` + `invoice_items` | Billing history |
| `payment_methods` + `payment_transactions` | Payment records |

---

## Project Structure

```
MicroMove/
├── src/                          # Frontend (React + Vite)
│   ├── App.tsx                   # Routes + error boundaries
│   ├── components/               # AppLayout, ProtectedRoute, ErrorBoundary, effects
│   ├── hooks/                    # useAuth, useDashboard, useExercises, useSettings...
│   ├── lib/                      # api.js, ROUTES constants, supabase.ts client
│   ├── pages/
│   │   ├── Auth/                 # Login, Signup, VerifyEmail, ForgotPassword, ResetPassword
│   │   ├── Dashboard/            # Main dashboard — NextBreak, ActivityTimeline, Mission
│   │   ├── ExerciseLibrary/      # Library, Today's Schedule, Recommendations
│   │   ├── ExercisePlayer/       # Full-screen player (MediaPipe + timer + steps)
│   │   ├── Schedule/             # Full schedule — COMPLETED/SKIPPED/NEXT UP/UPCOMING
│   │   ├── PainConditions/       # Condition declaration + safe filtering
│   │   ├── Progress/             # Analytics charts, health score trend
│   │   ├── Badges/               # Gallery + progress bars
│   │   ├── Challenges/           # Team wellness challenges
│   │   ├── Settings/             # Profile, Notifications, Schedule, Exercises, Appearance...
│   │   ├── Onboarding/           # Multi-step wizard
│   │   └── Pricing/              # Plan comparison + Stripe checkout
│   ├── services/                 # AI speech engine, client services
│   ├── store/                    # Zustand auth store
│   └── types/                    # Shared TypeScript types
│
├── micromove-api/                # Backend API (Express + TypeScript)
│   └── src/
│       ├── app.ts                # Express factory
│       ├── server.ts             # Entry point
│       ├── config/               # Supabase clients (anon + admin), env, Swagger
│       ├── middleware/           # auth.ts, rateLimiter.ts, errorHandler.ts
│       ├── routes/               # auth, exercises, dashboard, schedule, settings,
│       │                         #   badges, challenges, conditions, teams, progress,
│       │                         #   hydration, xp, missions, notifications, billing,
│       │                         #   integrations, webhooks, ai
│       ├── services/             # scheduler.ts (THE scheduling engine)
│       │                         # reminderScheduler.ts
│       └── utils/                # response.ts, logger.ts
│
├── docs/                         # PRDs, TRDs, architecture audit, flow docs
├── micromoveDB/                  # Supabase migration SQL
├── e2e/                          # Playwright E2E tests
└── .agent/                       # AI agent skills, workflows, rules
```

---

## API Reference

Base URL: `https://micromove-api.vercel.app` (prod) · `http://localhost:5001` (dev)  
Auth: `Authorization: Bearer <supabase-jwt>`

| Route | Method | Description |
|---|---|---|
| `/api/dashboard` | GET | Full dashboard snapshot |
| `/api/exercises` | GET | Paginated library (filters: category, difficulty, search) |
| `/api/exercises/:id` | GET | Detail — accepts UUID **or slug** |
| `/api/schedule/today` | GET | Today's generated schedule |
| `/api/schedule/sessions/:id` | PATCH | Update session status |
| `/api/settings` | GET | All user settings |
| `/api/settings/profile` | PATCH | Update profile |
| `/api/settings/notifications` | PATCH | Notification preferences |
| `/api/settings/schedule` | PATCH | Work hours, break interval |
| `/api/progress` | GET | Analytics (weekly/monthly) |
| `/api/badges` | GET | Earned + locked badges |
| `/api/conditions` | GET | Pain conditions library |
| `/api/conditions/user` | GET/POST | User's conditions |
| `/api/hydration/log` | POST | Log water intake |
| `/api/teams` | GET | Team info + leaderboard |
| `/api/xp` | GET | XP balance |
| `/api/missions/complete` | POST | Complete daily mission |
| `/api/ai/insight` | POST | AI coaching message |

Full Swagger docs: `http://localhost:5001/api-docs`

---

## Getting Started

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9
- Supabase project credentials

### Install

```bash
git clone https://github.com/xamarinskills/MicroMove.git
cd MicroMove

npm install                        # Frontend
cd micromove-api && npm install    # Backend
```

### Environment Variables

**Frontend** (`.env.development` in root):
```env
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
VITE_API_URL=http://localhost:5001
VITE_ENV=development
VITE_GEMINI_API_KEY=<gemini-key>
VITE_GROQ_API_KEY=<groq-key>
```

**Backend** (`micromove-api/.env`):
```env
NODE_ENV=development
PORT=5001
SUPABASE_URL=https://<ref>.supabase.co
SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
FRONTEND_URL=http://localhost:5173
LOG_LEVEL=debug
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Run

```bash
# Terminal 1 — Frontend  http://localhost:5173
npm run dev

# Terminal 2 — Backend   http://localhost:5001
cd micromove-api && npm run dev
```

### Test

```bash
npm test                    # Vitest unit tests
npm run test:e2e            # Playwright E2E
npm run test:all            # Both
cd micromove-api && npm test  # Backend tests
```

---

## Deployment

| Target | Platform | URL |
|---|---|---|
| Frontend | Netlify (auto-deploy `main`) | `https://micro-move.netlify.app` |
| Backend API | Vercel (auto-deploy `main`) | `https://micromove-api.vercel.app` |

Active dev branches: **`dev`** (stable) · **`dev-V2`** (feature work)

---

## License

Private — © 2026 MicroMove. All rights reserved.
