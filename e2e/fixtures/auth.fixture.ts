// e2e/fixtures/auth.fixture.ts
// Playwright fixture that injects a mocked authenticated session into localStorage
// and intercepts all API calls made by the Dashboard page.
// NO real Supabase or backend required.

import { test as base, expect, Page } from '@playwright/test'

// ---------------------------------------------------------------------------
// Mock data matching the existing MSW handlers (src/test/mocks/handlers.ts)
// ---------------------------------------------------------------------------

export const MOCK_USER = {
  id: 'user-test-123',
  email: 'alex@micromove.io',
  display_name: 'Alex Kim',
  avatar_url: null,
  role: 'user',
  plan: 'pro',
}

export const MOCK_DASHBOARD = {
  user: { ...MOCK_USER, initials: 'AK' },
  stats: {
    breaks_today: 6,
    breaks_target: 9,
    streak_days: 14,
    pain_score: 3.2,
    time_moved_minutes: 32,
    breaks_delta: 2,
    streak_is_best: true,
    pain_from: 7.4,
    time_goal_minutes: 45,
  },
  next_session: {
    id: 'sess-1',
    title: 'Seated Cat-Cow + Shoulder Rolls',
    description: 'Back & Core · 90 seconds',
    scheduled_at: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
    duration_secs: 90,
  },
  weekly_progress: [
    { day: 'Mon', breaks: 5, target: 9, value: 55, is_today: false, is_future: false },
    { day: 'Tue', breaks: 7, target: 9, value: 78, is_today: false, is_future: false },
    { day: 'Wed', breaks: 4, target: 9, value: 44, is_today: false, is_future: false },
    { day: 'Thu', breaks: 8, target: 9, value: 89, is_today: false, is_future: false },
    { day: 'Fri', breaks: 6, target: 9, value: 67, is_today: false, is_future: false },
    { day: 'Today', breaks: 6, target: 9, value: 67, is_today: true, is_future: false },
    { day: 'Sat', breaks: 0, target: 9, value: 0, is_today: false, is_future: true },
    { day: 'Sun', breaks: 0, target: 9, value: 0, is_today: false, is_future: true },
  ],
  health_score: {
    score: 87,
    change_this_week: 12,
    consistency_pct: 94,
    avg_breaks_day: 7.4,
    pain_avg: 3.2,
    streak_days: 14,
  },
  pain_trend: [
    { date: '2025-03-01', score: 7.4 },
    { date: '2025-03-15', score: 5.1 },
    { date: '2025-03-27', score: 3.2 },
  ],
  today_schedule: [
    { id: 'ts-1', time: '9:00 AM', exercise: 'Neck Stretches', status: 'completed', duration_secs: 60 },
    { id: 'ts-2', time: '12:00 PM', exercise: 'Cat-Cow Stretch', status: 'scheduled', duration_secs: 90 },
    { id: 'ts-3', time: '3:00 PM', exercise: 'Wall Angels', status: 'scheduled', duration_secs: 60 },
  ],
  recent_activity: [
    {
      id: 'act-1', icon: '🧘', icon_color: 'green',
      title: 'Seated Cat-Cow', meta: 'Back & Core · 60 sec',
      time: new Date().toISOString(), completed: true,
    },
  ],
  pain_tracker: [
    { id: 'pt-1', name: 'Tech Neck', icon: '🦒', score_before: 8.1, score_now: 2.4, reduction_pct: 75, trend: 'improving' },
  ],
}

export const MOCK_CALENDAR = {
  current_month: 'April 2025',
  year_month: '2025-04',
  completed_dates: ['2025-04-01', '2025-04-02', '2025-04-03'],
  total_days: 26,
  completed_count: 22,
  best_streak: 14,
  first_day_of_week: 0,
}

export const MOCK_RT_CONFIG = {
  user_id: MOCK_USER.id,
  enabled: false, // Disable realtime in tests to avoid Supabase WS connections
  channels: [],
}

// ---------------------------------------------------------------------------
// API mock setup helper — call before page.goto
// ---------------------------------------------------------------------------

export async function setupApiMocks(page: Page) {
  const API_BASE = 'http://localhost:5001'

  // Helper to create success envelope
  const ok = (data: unknown) => ({
    success: true,
    data,
    message: 'ok',
    timestamp: new Date().toISOString(),
  })

  const fail = (message: string, code: string, status: number) => ({
    success: false,
    message,
    error: { code, details: null },
    timestamp: new Date().toISOString(),
  })

  await page.route(`${API_BASE}/api/auth/me`, route =>
    route.fulfill({ json: ok({ profile: MOCK_USER, settings: null }) })
  )

  await page.route(`${API_BASE}/api/dashboard`, route =>
    route.fulfill({ json: ok(MOCK_DASHBOARD) })
  )

  await page.route(`${API_BASE}/api/dashboard/streak/calendar`, route =>
    route.fulfill({ json: ok(MOCK_CALENDAR) })
  )

  await page.route(`${API_BASE}/api/dashboard/realtime-config`, route =>
    route.fulfill({ json: ok(MOCK_RT_CONFIG) })
  )

  await page.route(`${API_BASE}/api/settings`, route =>
    route.fulfill({ json: ok({
      profile: {
        email: MOCK_USER.email,
        display_name: MOCK_USER.display_name,
        avatar_url: MOCK_USER.avatar_url,
      },
      notifications: {
        break_reminders: true,
        daily_summary: false,
        streak_alerts: true,
        sound_volume: 80,
        sound_theme: 'Calm Chime',
      },
      integrations: {
        google_calendar: false,
      },
      accessibility: {
        reduce_motion: 'System',
        high_contrast: 'System',
        color_blind: 'Off',
        custom_cursor: 'Off',
        audio_voice: 'Off',
        keyboard_shortcuts: 'On',
        screen_reader: 'Off',
      },
      preferences: {
        volume: 60,
      },
    }) })
  )

  await page.route(`${API_BASE}/api/dashboard/sessions/*/start`, route =>
    route.fulfill({ json: ok({ started: true }) })
  )

  await page.route(`${API_BASE}/api/dashboard/sessions/*/complete`, route =>
    route.fulfill({ json: ok({ completed: true }) })
  )

  await page.route(`${API_BASE}/api/dashboard/pain-score`, route =>
    route.fulfill({ json: ok({ logged: true }) })
  )

  // Block any Supabase WebSocket connections
  await page.route('**/realtime/v1/**', route => route.abort())

  // Notifications — prevent 401 crash in AppLayout shell
  await page.route(`${API_BASE}/api/notifications`, route =>
    route.fulfill({ json: ok({
      notifications: [
        { id: 'n-1', type: 'break', title: 'Break Reminder', body: 'Time for a quick stretch!', status: 'unread', url: '/dashboard' },
        { id: 'n-2', type: 'badge', title: 'Badge Unlocked', body: 'Unlocked "First Step"!', status: 'unread', url: '/badges' },
      ],
      unreadCount: 2
    }) })
  )

  await page.route('**/api/notifications/read-all', route =>
    route.fulfill({ json: ok([]) })
  )

  await page.route('**/api/notifications/*/read', route =>
    route.fulfill({ json: ok({ status: 'read' }) })
  )

  // Schedule settings — prevents 401 crash in TeamsBreakToast
  await page.route('**/api/schedule/settings', route =>
    route.fulfill({ json: ok({
      work_start: '09:00', work_end: '18:00', break_interval_min: 45,
      preferences: { active_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] }
    }) })
  )

  await page.route('**/api/missions/today', route =>
    route.fulfill({ json: ok([]) })
  )

  await page.route('**/api/hydration/today', route =>
    route.fulfill({ json: ok({ current_ml: 1200, target_ml: 2500 }) })
  )

  await page.route('**/api/dashboard/focus/**', route =>
    route.fulfill({ json: ok({ score: 85 }) })
  )

  await page.route('**/api/dashboard/ai-insight', route =>
    route.fulfill({ json: ok({ insight: 'Great momentum today!' }) })
  )

  // Catch-all for any unhandled /api/ requests in tests — returns empty envelope to avoid 401
  await page.route('**/api/**', async route => {
    return route.fulfill({ json: ok({}) })
  })
}

// ---------------------------------------------------------------------------
// Auth injection helper — plants fake session in localStorage
// so ProtectedRoute lets the user through
// ---------------------------------------------------------------------------

export async function injectAuth(page: Page) {
  await page.addInitScript((user) => {
    // Plant in Zustand-persisted store shape (Zustand uses "zustand" key by default)
    // and also seed the auth store directly via sessionStorage key
    const authStore = {
      state: {
        user,
        isAuthenticated: true,
        isLoading: false,
      },
      version: 0,
    }
    localStorage.setItem('micromove-auth-store', JSON.stringify(authStore))
    localStorage.setItem('mm_test_mock_auth', 'true')

    // Fake Supabase session so supabase.auth.getSession() returns a valid token
    const fakeSession = {
      access_token: 'mock-access-token-for-testing',
      refresh_token: 'mock-refresh-token',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      token_type: 'bearer',
      user: {
        id: user.id,
        email: user.email,
        user_metadata: { full_name: user.display_name },
        role: 'authenticated',
        aud: 'authenticated',
      },
    }
    localStorage.setItem('micromove-auth', JSON.stringify({
      ...fakeSession,
      currentSession: fakeSession,
      expiresAt: fakeSession.expires_at,
    }))
  }, MOCK_USER)
}

// ---------------------------------------------------------------------------
// Extended Playwright fixture type
// ---------------------------------------------------------------------------

type DashboardFixtures = {
  dashboardPage: Page
  unauthPage: Page
}

export const test = base.extend<DashboardFixtures>({
  /**
   * dashboardPage — opens /dashboard with auth + API mocks active.
   */
  dashboardPage: async ({ page }, use) => {
    await injectAuth(page)
    await setupApiMocks(page)
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
    // Wait for a sentinel element that confirms the dashboard rendered
    await page.waitForSelector('.dashboard-layout', { timeout: 15_000 })
    await use(page)
  },

  /**
   * unauthPage — opens the page WITHOUT any auth session.
   */
  unauthPage: async ({ page }, use) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
    await use(page)
  },
})

export { expect }
