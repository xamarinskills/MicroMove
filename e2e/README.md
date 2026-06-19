# Micromove Dashboard — Regression Test Environment Setup

## Required Environment Variables

Before running any tests, create a `.env.test` file (or set these in CI):

```bash
# .env.test — copy this and fill in real values for E2E against staging
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://localhost:5001

# Only needed for E2E tests against a live environment
# PLAYWRIGHT_BASE_URL=https://staging.micromove.io
```

> **Unit and API tests (Vitest)** do NOT need real credentials — MSW intercepts all requests.
>
> **E2E tests (Playwright)** run against the Vite dev server (auto-started by `playwright.config.ts`).
> API calls are intercepted by Playwright's `page.route()`. No real Supabase or backend needed.

---

## Test Architecture

```
micromove-react/
├── e2e/                              # Playwright E2E tests
│   ├── dashboard/
│   │   └── dashboard.page.spec.ts   # Full page regression (9 sections, 60+ tests)
│   ├── fixtures/
│   │   └── auth.fixture.ts          # Auth injection, API mocking, custom test fixtures
│   ├── helpers/
│   │   └── api-matchers.ts          # Error stubbing, capture, slow/offline helpers
│   ├── screenshots/                 # Captured screenshots (auto-created)
│   └── playwright-report/           # HTML report (auto-created)
│
├── src/test/
│   ├── dashboard/
│   │   ├── Dashboard.component.test.tsx  # Unit + integration (Vitest + RTL)
│   │   ├── dashboard.api.test.ts         # API regression (Vitest + MSW)
│   │   └── useDashboard.test.tsx         # Hook tests (existing, now fixed)
│   ├── mocks/
│   │   ├── handlers.ts              # MSW request handlers (BUG-001 fixed)
│   │   └── server.ts               # MSW Node server
│   ├── setup.ts                     # beforeAll/afterEach/afterAll MSW lifecycle
│   └── utils.tsx                    # renderWithProviders helper
│
└── playwright.config.ts             # Playwright configuration
```

---

## npm Scripts

| Script | What it runs |
|---|---|
| `npm run test` | All Vitest unit tests |
| `npm run test:unit` | Dashboard component unit tests only |
| `npm run test:api` | Dashboard API regression tests only |
| `npm run test:dashboard` | All dashboard tests (unit + API + hook) |
| `npm run test:e2e` | All Playwright E2E tests |
| `npm run test:e2e:ui` | Dashboard E2E tests only |
| `npm run test:e2e:headed` | Run Playwright with browser visible |
| `npm run test:e2e:debug` | Run Playwright in debug/step mode |
| `npm run test:e2e:update-snapshots` | Regenerate visual regression baselines |
| `npm run test:all` | Vitest + Playwright combined |
| `npm run test:report` | Open Playwright HTML report |

---

## Quick Start

```bash
# 1. Install dependencies (already done)
cd micromove-react
npm install

# 2. Run unit + API regression tests
npm run test:dashboard

# 3. Run E2E tests (starts dev server automatically)
npm run test:e2e:ui

# 4. Generate visual baselines (first run)
npm run test:e2e:update-snapshots

# 5. View E2E report
npm run test:report

# 6. Debug a failing test
npm run test:e2e:debug
```

---

## What Was Tested

### Vitest Tests (`src/test/dashboard/`)

#### `Dashboard.component.test.tsx` — 60+ tests
- **KPICards**: 4 cards rendered, labels, bar fills, delta indicators
- **LiveBreakBanner**: countdown timer format, Start Early button, countdown ticking
- **Topbar**: heading, date string, Export Report, Start Break Now, notification badge
- **WeeklyChart**: tabs W/M/3M switching state, bar columns, Today label, legend
- **PainChart**: 30d/90d tab switching, SVG chart, insight text, x-axis labels
- **HealthScoreRing**: SVG ring, score animation (0→85), breakdown items
- **StreakCalendar**: day cells, done/today/partial classes, day labels, best streak
- **TodaySchedule**: timeline items, Done/Now badges, exercise names
- **ActivityLog**: items, View All button, icons, timestamps, checkmarks
- **PainTracker**: items, Update button, before/now scores, progress bars, tip
- **Dashboard (full page)**: layout wrapper, sidebar, main grid, onboarding states

#### `dashboard.api.test.ts` — 35+ tests
- **GET /api/dashboard**: all required fields, types, nested array shapes, 500/401/network errors
- **GET /api/dashboard/streak/calendar**: date format, count logic, empty state
- **GET /api/dashboard/realtime-config**: enabled/channels shape
- **PATCH sessions/:id/start**: success, 404, 401, idempotency
- **PATCH sessions/:id/complete**: success, 500
- **POST /api/dashboard/pain-score**: success, 422 validation, 401, rapid submits
- **GET /api/dashboard/pain-logs**: array shape, empty state
- **ApiError class**: code, status, message, ERR_UNKNOWN fallback

#### `useDashboard.test.tsx` (fixed from BUG-001)
- Hook loading state, data resolution, plan helpers, error state

### Playwright E2E Tests (`e2e/dashboard/`)
- **60+ E2E tests** across 9 sections (page load, layout, interactions, auth, API, mutations, edge cases, a11y, screenshots)
- 3 browser configurations: desktop Chrome, tablet 768px, mobile 390px

---

## Bug Fixed in This Session

**BUG-001** (GitHub Issue #1): MSW handlers had `BASE = 'http://localhost:3001'` while `api.js` uses port 5001 as its default. This caused 5 `useDashboard` tests to fail. Fixed in `handlers.ts`.

---

## Known Limitations / Remaining Risks

| Risk | Severity | Notes |
|---|---|---|
| **BUG-006**: `node dist/server.js` crashes | P1 | E2E tests do NOT need the backend — all API calls are mocked. Still needs fix for production deployment. |
| **Components use hardcoded mock data** | P2 | KPICards, ActivityLog, TodaySchedule, PainTracker, StreakCalendar, WeeklyChart all render static data. Tests validate structure, not dynamic API data. |
| **HealthScoreRing score test is timer-dependent** | P2 | Uses `vi.useFakeTimers()` — if test environment runs very slow it may flake |
| **Playwright auth injection** | P2 | `injectAuth()` seeds localStorage and Supabase session key. If Zustand's persist middleware changes its storage key, tests will need updating. |
| **No Supabase Realtime tests** | P3 | `useDashboardRealtime` subscribes to 4 channels. Realtime is disabled in tests (`enabled: false`). Real-time behavior is untested. |
| **Visual snapshots need first-run baseline** | P3 | Run `npm run test:e2e:update-snapshots` on first run to generate `.png` baselines |
| **No cross-browser E2E** | P3 | Only Chromium configured. Add Firefox/WebKit in `playwright.config.ts` projects when needed. |

---

## Next Recommended Tests

1. **Supabase Realtime integration test** — simulate `postgres_changes` events and verify dashboard refetch
2. **ProtectedRoute tests** — verify redirect logic, plan gating, and spinner behavior
3. **Onboarding flow E2E** — `/onboarding` multi-step form regression
4. **Session start/complete UI flow** — when `LiveBreakBanner` Start Early is wired to the API
5. **PainTracker Update flow** — when Update button opens a modal/form
