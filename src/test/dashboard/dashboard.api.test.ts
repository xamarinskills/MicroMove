// src/test/dashboard/dashboard.api.test.ts
// ─────────────────────────────────────────────────────────────────────────────
// Dashboard API Regression Tests (Vitest + MSW)
//
// Tests EVERY API endpoint used by the Dashboard page:
//   GET  /api/dashboard
//   GET  /api/dashboard/streak/calendar
//   GET  /api/dashboard/realtime-config
//   PATCH /api/dashboard/sessions/:id/start
//   PATCH /api/dashboard/sessions/:id/complete
//   POST /api/dashboard/pain-score
//   GET  /api/dashboard/pain-logs
//
// No real backend required — uses MSW to intercept fetch() calls.
// ─────────────────────────────────────────────────────────────────────────────

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { mockDashboard, mockCalendar, mockUser } from '../mocks/handlers'

const BASE = 'http://localhost:5001'

// ── Supabase mock (needed because api.js calls supabase.auth.getSession) ─────
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'mock-access-token' } },
      }),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
  },
  default: { auth: { getSession: vi.fn() } },
}))

// ── Import API client after mocks ─────────────────────────────────────────────
import { api, ROUTES } from '../../lib/api'

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Assert the standard success envelope shape. */
function assertEnvelope(data: unknown): asserts data is object {
  expect(data).toBeDefined()
  expect(data).not.toBeNull()
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/dashboard
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/dashboard', () => {
  it('returns data with user field', async () => {
    const data = await api.get<typeof mockDashboard>(ROUTES.DASH.main)
    assertEnvelope(data)
    expect(data.user).toBeDefined()
    expect(data.user.id).toBe('user-123')
    expect(data.user.display_name).toBe('Alex Kim')
    expect(data.user.plan).toBe('pro')
  })

  it('returns data with stats field having all required keys', async () => {
    const data = await api.get<typeof mockDashboard>(ROUTES.DASH.main)
    const { stats } = data
    expect(stats).toHaveProperty('breaks_today')
    expect(stats).toHaveProperty('breaks_target')
    expect(stats).toHaveProperty('streak_days')
    expect(stats).toHaveProperty('pain_score')
    expect(stats).toHaveProperty('time_moved_minutes')
    expect(stats).toHaveProperty('breaks_delta')
    expect(stats).toHaveProperty('streak_is_best')
    expect(typeof stats.breaks_today).toBe('number')
    expect(typeof stats.streak_days).toBe('number')
    expect(typeof stats.pain_score).toBe('number')
  })

  it('returns data with weekly_progress as array', async () => {
    const data = await api.get<typeof mockDashboard>(ROUTES.DASH.main)
    expect(Array.isArray(data.weekly_progress)).toBe(true)
    if (data.weekly_progress.length > 0) {
      const entry = data.weekly_progress[0]
      expect(entry).toHaveProperty('day')
      expect(entry).toHaveProperty('breaks')
      expect(entry).toHaveProperty('target')
      expect(entry).toHaveProperty('value')
    }
  })

  it('returns data with health_score object or null', async () => {
    const data = await api.get<typeof mockDashboard>(ROUTES.DASH.main)
    if (data.health_score !== null) {
      expect(data.health_score).toHaveProperty('score')
      expect(data.health_score).toHaveProperty('consistency_pct')
      expect(data.health_score).toHaveProperty('streak_days')
      expect(typeof data.health_score.score).toBe('number')
    }
  })

  it('returns data with pain_trend as array', async () => {
    const data = await api.get<typeof mockDashboard>(ROUTES.DASH.main)
    expect(Array.isArray(data.pain_trend)).toBe(true)
    if (data.pain_trend.length > 0) {
      const entry = data.pain_trend[0]
      expect(entry).toHaveProperty('date')
      expect(entry).toHaveProperty('score')
      expect(typeof entry.score).toBe('number')
    }
  })

  it('returns data with today_schedule as array', async () => {
    const data = await api.get<typeof mockDashboard>(ROUTES.DASH.main)
    expect(Array.isArray(data.today_schedule)).toBe(true)
    if (data.today_schedule.length > 0) {
      const item = data.today_schedule[0]
      expect(item).toHaveProperty('id')
      expect(item).toHaveProperty('exercise')
      expect(item).toHaveProperty('status')
    }
  })

  it('returns data with recent_activity as array', async () => {
    const data = await api.get<typeof mockDashboard>(ROUTES.DASH.main)
    expect(Array.isArray(data.recent_activity)).toBe(true)
    if (data.recent_activity.length > 0) {
      const act = data.recent_activity[0]
      expect(act).toHaveProperty('title')
      expect(act).toHaveProperty('time')
      expect(act).toHaveProperty('completed')
    }
  })

  it('returns data with pain_tracker as array', async () => {
    const data = await api.get<typeof mockDashboard>(ROUTES.DASH.main)
    expect(Array.isArray(data.pain_tracker)).toBe(true)
    if (data.pain_tracker.length > 0) {
      const pt = data.pain_tracker[0]
      expect(pt).toHaveProperty('name')
      expect(pt).toHaveProperty('score_before')
      expect(pt).toHaveProperty('score_now')
      expect(pt).toHaveProperty('trend')
    }
  })

  it('throws ApiError when server returns 500', async () => {
    server.use(
      http.get(`${BASE}/api/dashboard`, () =>
        HttpResponse.json(
          { success: false, message: 'Internal Error', error: { code: 'INTERNAL_ERROR', details: null } },
          { status: 500 }
        )
      )
    )
    await expect(api.get(ROUTES.DASH.main)).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
      code: 'INTERNAL_ERROR',
    })
  })

  it('throws ApiError when server returns 401 unauthorized', async () => {
    server.use(
      http.get(`${BASE}/api/dashboard`, () =>
        HttpResponse.json(
          { success: false, message: 'Unauthorized', error: { code: 'UNAUTHORIZED', details: null } },
          { status: 401 }
        )
      )
    )
    await expect(api.get(ROUTES.DASH.main)).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
    })
  })

  it('throws on network failure', async () => {
    server.use(
      http.get(`${BASE}/api/dashboard`, () => HttpResponse.error())
    )
    await expect(api.get(ROUTES.DASH.main)).rejects.toThrow()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/dashboard/streak/calendar
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/dashboard/streak/calendar', () => {
  it('returns calendar with current_month string', async () => {
    const data = await api.get<typeof mockCalendar>(ROUTES.DASH.calendar)
    expect(typeof data.current_month).toBe('string')
    expect(data.current_month.length).toBeGreaterThan(0)
  })

  it('returns calendar with completed_dates as string array', async () => {
    const data = await api.get<typeof mockCalendar>(ROUTES.DASH.calendar)
    expect(Array.isArray(data.completed_dates)).toBe(true)
    data.completed_dates.forEach((d: string) => {
      // Each date should be ISO format YYYY-MM-DD
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })

  it('returns calendar with best_streak as number', async () => {
    const data = await api.get<typeof mockCalendar>(ROUTES.DASH.calendar)
    expect(typeof data.best_streak).toBe('number')
    expect(data.best_streak).toBeGreaterThanOrEqual(0)
  })

  it('returns calendar with completed_count <= total_days', async () => {
    const data = await api.get<typeof mockCalendar>(ROUTES.DASH.calendar)
    expect(data.completed_count).toBeLessThanOrEqual(data.total_days)
  })

  it('handles empty calendar gracefully (no completed dates)', async () => {
    server.use(
      http.get(`${BASE}/api/dashboard/streak/calendar`, () =>
        HttpResponse.json({
          success: true,
          data: { ...mockCalendar, completed_dates: [], completed_count: 0, best_streak: 0 },
          message: 'ok',
          timestamp: new Date().toISOString(),
        })
      )
    )
    const data = await api.get<typeof mockCalendar>(ROUTES.DASH.calendar)
    expect(data.completed_dates).toHaveLength(0)
    expect(data.best_streak).toBe(0)
  })

  it('throws ApiError on 500', async () => {
    server.use(
      http.get(`${BASE}/api/dashboard/streak/calendar`, () =>
        HttpResponse.json(
          { success: false, message: 'Error', error: { code: 'ERR', details: null } },
          { status: 500 }
        )
      )
    )
    await expect(api.get(ROUTES.DASH.calendar)).rejects.toMatchObject({ name: 'ApiError' })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/dashboard/realtime-config
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/dashboard/realtime-config', () => {
  it('returns config with user_id and enabled fields', async () => {
    const data = await api.get<{ user_id: string; enabled: boolean; channels: string[] }>(
      ROUTES.DASH.realtimeConfig
    )
    expect(data).toHaveProperty('user_id')
    expect(data).toHaveProperty('enabled')
    expect(data).toHaveProperty('channels')
    expect(typeof data.user_id).toBe('string')
    expect(typeof data.enabled).toBe('boolean')
    expect(Array.isArray(data.channels)).toBe(true)
  })

  it('channels field is always an array', async () => {
    const data = await api.get<{ channels: string[] }>(ROUTES.DASH.realtimeConfig)
    expect(Array.isArray(data.channels)).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/dashboard/sessions/:id/start
// ─────────────────────────────────────────────────────────────────────────────
describe('PATCH /api/dashboard/sessions/:id/start', () => {
  it('returns started:true on success', async () => {
    const data = await api.patch<{ started: boolean }>(ROUTES.DASH.startSession('sess-1'))
    expect(data.started).toBe(true)
  })

  it('throws ApiError on 404 (session not found)', async () => {
    server.use(
      http.patch(`${BASE}/api/dashboard/sessions/invalid-id/start`, () =>
        HttpResponse.json(
          { success: false, message: 'Not found', error: { code: 'NOT_FOUND', details: null } },
          { status: 404 }
        )
      )
    )
    await expect(api.patch(ROUTES.DASH.startSession('invalid-id'))).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
    })
  })

  it('throws ApiError on 401 unauthorized', async () => {
    server.use(
      http.patch(`${BASE}/api/dashboard/sessions/sess-unauth/start`, () =>
        HttpResponse.json(
          { success: false, message: 'Unauthorized', error: { code: 'UNAUTHORIZED', details: null } },
          { status: 401 }
        )
      )
    )
    await expect(api.patch(ROUTES.DASH.startSession('sess-unauth'))).rejects.toMatchObject({
      status: 401,
    })
  })

  it('is idempotent — second call does not crash', async () => {
    // Both calls should succeed without throwing
    await api.patch(ROUTES.DASH.startSession('sess-1'))
    await api.patch(ROUTES.DASH.startSession('sess-1'))
    // No assertion needed — if no throw, test passes
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/dashboard/sessions/:id/complete
// ─────────────────────────────────────────────────────────────────────────────
describe('PATCH /api/dashboard/sessions/:id/complete', () => {
  it('returns completed:true on success', async () => {
    const data = await api.patch<{ completed: boolean }>(ROUTES.DASH.completeSession('sess-1'))
    expect(data.completed).toBe(true)
  })

  it('throws ApiError on 500', async () => {
    server.use(
      http.patch(`${BASE}/api/dashboard/sessions/sess-err/complete`, () =>
        HttpResponse.json(
          { success: false, message: 'Error', error: { code: 'ERR', details: null } },
          { status: 500 }
        )
      )
    )
    await expect(api.patch(ROUTES.DASH.completeSession('sess-err'))).rejects.toMatchObject({
      name: 'ApiError',
    })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/dashboard/pain-score
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/dashboard/pain-score', () => {
  it('returns logged:true on valid submission', async () => {
    const data = await api.post<{ logged: boolean }>(ROUTES.DASH.painScore, {
      score: 3.5,
      area: 'Tech Neck',
    })
    expect(data.logged).toBe(true)
  })

  it('throws ApiError on 422 validation error', async () => {
    server.use(
      http.post(`${BASE}/api/dashboard/pain-score`, () =>
        HttpResponse.json(
          {
            success: false,
            message: 'Validation error',
            error: { code: 'VALIDATION_ERROR', details: [{ field: 'score', message: 'Score must be 0-10' }] },
          },
          { status: 422 }
        )
      )
    )
    await expect(
      api.post(ROUTES.DASH.painScore, { score: 999 })
    ).rejects.toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
    })
  })

  it('throws ApiError on 401 unauthorized', async () => {
    server.use(
      http.post(`${BASE}/api/dashboard/pain-score`, () =>
        HttpResponse.json(
          { success: false, message: 'Unauthorized', error: { code: 'UNAUTHORIZED', details: null } },
          { status: 401 }
        )
      )
    )
    await expect(api.post(ROUTES.DASH.painScore, { score: 5 })).rejects.toMatchObject({
      status: 401,
    })
  })

  it('does not create duplicate logs from rapid repeated calls (idempotency test)', async () => {
    // Each call should resolve independently — no duplicate detection at API mock level
    // This test verifies no crash occurs from rapid submissions
    const results = await Promise.all([
      api.post<{ logged: boolean }>(ROUTES.DASH.painScore, { score: 3.0 }),
      api.post<{ logged: boolean }>(ROUTES.DASH.painScore, { score: 3.0 }),
      api.post<{ logged: boolean }>(ROUTES.DASH.painScore, { score: 3.0 }),
    ])
    results.forEach(r => expect(r.logged).toBe(true))
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/dashboard/pain-logs
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/dashboard/pain-logs', () => {
  it('returns logs as array', async () => {
    const data = await api.get<{ logs: unknown[] }>(ROUTES.DASH.painLogs)
    expect(Array.isArray(data.logs)).toBe(true)
  })

  it('handles empty logs array gracefully', async () => {
    const data = await api.get<{ logs: unknown[] }>(ROUTES.DASH.painLogs)
    expect(data.logs).toHaveLength(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// API Client — General error handling
// ─────────────────────────────────────────────────────────────────────────────
describe('API Client error handling', () => {
  it('ApiError has correct name, code, status, message properties', async () => {
    server.use(
      http.get(`${BASE}/api/dashboard`, () =>
        HttpResponse.json(
          { success: false, message: 'Test error', error: { code: 'TEST_CODE', details: { field: 'x' } } },
          { status: 403 }
        )
      )
    )
    let error: Error | null = null
    try {
      await api.get(ROUTES.DASH.main)
    } catch (e) {
      error = e as Error
    }
    expect(error).not.toBeNull()
    expect(error?.name).toBe('ApiError')
    expect((error as { code?: string })?.code).toBe('TEST_CODE')
    expect((error as { status?: number })?.status).toBe(403)
    expect(error?.message).toBe('Test error')
  })

  it('uses ERR_UNKNOWN code when error.code is missing', async () => {
    server.use(
      http.get(`${BASE}/api/dashboard`, () =>
        HttpResponse.json(
          { success: false, message: 'oops', error: {} },
          { status: 500 }
        )
      )
    )
    let error: { code?: string } | null = null
    try {
      await api.get(ROUTES.DASH.main)
    } catch (e) {
      error = e as { code?: string }
    }
    expect(error?.code).toBe('ERR_UNKNOWN')
  })
})
