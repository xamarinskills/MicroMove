# Technical Requirement Document (TRD)
## Product: DeskFit (Micro-Exercise Reminder App)

---

## 1. System Architecture Overview

Architecture: Client-heavy + Lightweight Backend

Mobile/Web Clients → API Layer → Backend Service → PostgreSQL DB → Notification Services (FCM/APNs)

Key Decisions:
- Client-side scheduling (offline-first)
- Backend handles logging + sync only
- Stateless backend

---

## 2. Frontend Responsibilities

### Mobile (Flutter)
- Local break scheduling
- Notifications handling
- Exercise playback (GIF/video + timer)
- State management (streak, counts)
- Offline-first
- Periodic sync

### Web (React)
- Mirror mobile
- Browser notifications
- Lightweight dashboard (future)

---

## 3. Backend Responsibilities

Tech: Node.js / Firebase

- User management (UUID-based)
- Event logging (completed, snoozed, skipped)
- Data aggregation (stats, streaks)
- Sync APIs

Not included:
- No scheduling
- No real-time orchestration
- No AI/recommendation logic

---

## 4. Database Schema

### users
- id (UUID)
- created_at
- timezone
- work_start_time
- work_end_time
- break_interval
- notifications_enabled

### exercises
- id
- name
- category
- duration_seconds
- media_url
- instructions

### events
- id
- user_id
- event_type
- exercise_id
- timestamp
- metadata

### daily_stats (optional)
- user_id
- date
- breaks_completed

---

## 5. API Structure

Base: /api/v1/

### Users
POST /users
GET /users/{id}

### Exercises
GET /exercises

### Events
POST /events/batch

### Stats
GET /users/{id}/stats

---

## 6. Authentication Strategy

MVP:
- Anonymous UUID-based users

Future:
- Email / Google login
- Account linking

Security:
- Rate limiting
- API protection

---

## 7. Third-Party Dependencies

- FCM / APNs (notifications)
- Cloud Storage / CDN (media)
- Hosting: Vercel / Render / Fly.io
- Database: Supabase / Neon
- Analytics (optional): Firebase / PostHog

---

## 8. Scalability Considerations

- Stateless backend
- Event-based logging
- Client-side scheduling reduces load
- DB partitioning (future)
- No backend-triggered notifications (MVP)

---

## 9. Reliability Principles

- Offline-first
- Idempotent APIs
- Minimal dependencies
- Graceful degradation

---

## 10. MVP Build Plan

Phase 1:
- Frontend loop
- Scheduling
- Exercises

Phase 2:
- Backend APIs
- Sync

Phase 3:
- Stats + streaks
- Testing

---

## Summary

- Keep backend simple
- Push logic to client
- Optimize for reliability and scale from day 1

