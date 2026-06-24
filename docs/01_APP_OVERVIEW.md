# 01 — MicroMove App Overview

## What Is MicroMove?

MicroMove is a **desk-wellness application** designed for people who spend long hours sitting at a computer. Its core purpose is to help users take regular, targeted micro-breaks during their workday to reduce pain, improve posture, and build healthy movement habits.

The tagline is: **"Move More. Hurt Less."**

---

## Who Is It For?

- Office workers, remote workers, developers, designers
- People experiencing chronic neck, back, shoulder, or wrist pain from desk work
- Anyone who wants to build a consistent movement routine without going to a gym
- Teams that want to improve employee wellness

---

## What Does It Do?

| Core Capability | Description |
|---|---|
| **Break Scheduling** | Schedules micro-exercise breaks throughout the user's workday at regular intervals |
| **Exercise Library** | 50+ targeted exercises across 10 body-area categories |
| **Pain Condition Tracking** | User declares active conditions (e.g., Tech Neck, Carpal Tunnel) to receive relevant exercise recommendations |
| **Streak System** | Tracks consecutive days of completing at least one break; builds habit momentum |
| **Badge System** | 58 badges across 12 categories reward milestones, consistency, and special behaviours |
| **Progress Analytics** | Charts breaks, pain score trends, health score, and movement time over time |
| **Team Wellness** | Organisations can create teams, track participation rates, and view department leaderboards |
| **Plan Tiers** | Free, Basic, Pro, Team — premium plans unlock Pain Charts, Health Score, Weekly Analysis |

---

## How a User Should Use MicroMove Every Day

### Morning (Setup)
1. Open the app → Dashboard shows today's scheduled breaks
2. Check "Next Break" countdown at the top of the dashboard
3. Review Today's Schedule (right column)

### During Work (Taking Breaks)
4. When a break is due, the session appears in the dashboard as `status: scheduled`
5. Tap **Start Break** → status moves to `in_progress`
6. Complete the 90-second to 10-minute exercise
7. Tap **Complete** → status moves to `completed`
8. Dashboard immediately updates: Breaks Today ↑, Time Moved ↑, Recent Activity populated

### Evening (Review)
9. Check Progress page for weekly chart and pain trend
10. Review Badges page to see newly earned badges and progress bars
11. Review streak calendar — green tiles show completed days

---

## What Success Looks Like

| Timeframe | Expected Results |
|---|---|
| Day 1 | First break completed, "First Step" badge earned, streak starts |
| Week 1 | 7-day streak, "On a Roll" + "Week Warrior" badges unlocked |
| Month 1 | 30-day streak, 25–50 total sessions, pain score should begin declining |
| Month 3 | 90-day streak, full exercise category exploration, "Quarter Strong" badge |

---

## Plans and Access Levels

| Plan | Weekly Chart | Health Score | Pain Charts | Pain Tracker | Team |
|---|---|---|---|---|---|
| Free | ❌ Blurred | ❌ Hidden | ❌ Blurred | ❌ Blurred | ❌ |
| Basic | ✅ | ✅ | ✅ | ✅ | ❌ |
| Pro | ✅ | ✅ | ✅ | ✅ | ❌ |
| Team | ✅ | ✅ | ✅ | ✅ | ✅ |

> **Current user (sumit sisodia) is on the Pro plan** — all premium widgets are accessible.

---

## Technology Stack (For Context)

- **Frontend:** React + TypeScript, Vite, TanStack Query
- **Backend API:** Node.js + Express, deployed on Vercel (`micromove-api.vercel.app`)
- **Database:** Supabase (PostgreSQL), project `yibuufuvvxdlltagsaex`
- **Auth:** Supabase JWT (Bearer token attached to all API calls)
- **Real-time:** Supabase Realtime channels (streak updates after session completion)
