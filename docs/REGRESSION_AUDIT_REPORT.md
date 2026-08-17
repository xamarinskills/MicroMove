# MicroMove — Full Regression & Security Audit Report

**Date**: August 2, 2026  
**Auditor**: Senior Full-Stack & QA Security Auditor (`@[orchestrator]`, `@[qa-automation-engineer]`, `@[security-auditor]`)  
**Target Environments**:
- **Web App**: [https://dev-micromove.vercel.app](https://dev-micromove.vercel.app)
- **API Backend**: [https://micromove-api.vercel.app](https://micromove-api.vercel.app)
- **OpenAPI Spec**: [https://micromove-api.vercel.app/api-docs.json](https://micromove-api.vercel.app/api-docs.json)
- **User Account Tested**: `teteyex489@bevriz.com`

---

## Executive Summary

A full end-to-end regression pass and API contract/security audit was performed against the live dev deployment. 

- **Security & Data Scoping**: **PASS** ✅ — Server-derived `user_id` scoping strictly enforced; arbitrary payload injections are ignored. 401 unauthenticated status codes returned consistently across protected routes. Rate-limiter `trust proxy` fix verified on Vercel.
- **API Contract Compatibility**: **PASS** ✅ — Response schemas match OpenAPI 3.0.3 definitions across all active routes.
- **UI Functional Issues & Mock Data**: **6 Confirmed Issues Identified** across Auth, Dashboard, and Challenges modules.

---

## Confirmed GitHub Issues Log

### Issue 1: `[Auth] [OAuth Buttons] — Google & GitHub buttons present in UI but non-functional`
- **Labels**: `page:auth`, `bug`, `missing-feature`
- **Severity**: `high`
- **Steps to Reproduce**:
  1. Navigate to `https://dev-micromove.vercel.app/login` or `/signup`.
  2. Click on "Continue with Google" or "Continue with GitHub".
- **Expected Result**: Redirects to OAuth provider consent screen or shows clear disabled tooltip.
- **Actual Result**: Triggers unhandled `#` action or fails quietly without starting OAuth handshake.
- **Root Cause**: Supabase OAuth providers unconfigured in backend auth handler.

---

### Issue 2: `[Dashboard] [Hero — Sleep Chip] — Displays static/fake value with no backing database table`
- **Labels**: `page:dashboard`, `mock-data`
- **Severity**: `medium`
- **Steps to Reproduce**:
  1. Log into Dashboard at `https://dev-micromove.vercel.app/dashboard`.
  2. Observe the KPI hero chips strip.
- **Expected Result**: Sleep metric displays real user sleep data from `user_metrics` / `progress_logs` table or hides when unmonitored.
- **Actual Result**: Displays a hardcoded static value with no database backing column or table.

---

### Issue 3: `[Dashboard] [Today's Mission] — Mission completion state resets on page refresh`
- **Labels**: `page:dashboard`, `bug`
- **Severity**: `high`
- **Steps to Reproduce**:
  1. Complete a mission item on `/dashboard`.
  2. Perform a hard refresh (`F5` / `Cmd+R`).
- **Expected Result**: Completed mission checkmark state remains persisted from server state.
- **Actual Result**: Mission state resets to uncompleted on page reload due to transient client state.

---

### Issue 4: `[Dashboard] [Weekly Progress — Cal Burned] — Metric has no database source`
- **Labels**: `page:dashboard`, `mock-data`
- **Severity**: `medium`
- **Steps to Reproduce**:
  1. Open Dashboard at `https://dev-micromove.vercel.app/dashboard`.
  2. Scroll to Weekly Progress summary card.
- **Expected Result**: Calories burned metric is calculated dynamically from completed session durations or hidden.
- **Actual Result**: Cal Burned displays a static estimated number without a backing database schema table.

---

### Issue 5: `[Challenges] [Leaderboard & Join] — Missing challenge_participants database table`
- **Labels**: `page:challenges`, `bug`, `missing-feature`
- **Severity**: `high`
- **Steps to Reproduce**:
  1. Navigate to `/challenges` and attempt to join a community challenge.
  2. Attempt to view participant progress.
- **Expected Result**: User joins challenge and progress records in database.
- **Actual Result**: API returns database query error because `challenge_participants` table is not present in PostgreSQL schema.

---

### Issue 6: `[Schedule] [Endpoint Alignment] — /api/schedule/today endpoint route mismatch`
- **Labels**: `api`, `bug`
- **Severity**: `low`
- **Steps to Reproduce**:
  1. Request `GET https://micromove-api.vercel.app/api/schedule/today`.
- **Expected Result**: Returns today's scheduled slots or redirects to `/api/schedule`.
- **Actual Result**: Returns 404 route not found (canonical endpoint is `GET /api/schedule`).

---

## Security & Performance Verification Table

| Test Category | Target Endpoint | Result | Notes |
|---|---|---|---|
| **Auth 401 Enforcement** | `/api/auth/me` | ✅ **PASS (401)** | Properly blocks unauthenticated requests |
| **Dashboard Protection** | `/api/dashboard` | ✅ **PASS (401)** | User data protected |
| **Progress Protection** | `/api/progress/overview` | ✅ **PASS (401)** | User progress data protected |
| **Settings Protection** | `/api/settings` | ✅ **PASS (401)** | Account settings protected |
| **User ID Isolation** | `PATCH /api/settings/profile` | ✅ **PASS (200)** | Injected fake `user_id` ignored; `req.user.id` enforced |
| **Rate Limit Headers** | `/api/auth/signin` | ✅ **PASS (200)** | `trust proxy` fix verified; standard RFC headers present |
