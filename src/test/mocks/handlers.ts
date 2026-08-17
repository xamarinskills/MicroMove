// src/test/mocks/handlers.ts
// MSW request handlers that intercept every API call made in tests.
import { http, HttpResponse } from 'msw'

// BUG-001 FIX: was 'http://localhost:3001' — must match VITE_API_URL default (5001)
const BASE = 'http://localhost:5001'

// ── Fixture data ──────────────────────────────────────────────────────────────

export const mockUser = {
  id: 'user-123',
  email: 'alex@micromove.io',
  display_name: 'Alex Kim',
  avatar_url: null,
  role: 'user' as const,
  plan: 'pro' as const,
}

export const mockDashboard = {
  user: { ...mockUser, initials: 'AK' },
  stats: {
    breaks_today: 6, breaks_target: 9, streak_days: 14,
    pain_score: 3.2, time_moved_minutes: 32, breaks_delta: 2,
    streak_is_best: true, pain_from: 7.4, time_goal_minutes: 45,
  },
  next_session: {
    id: 'sess-1', title: 'Seated Cat-Cow + Shoulder Rolls',
    description: 'Back & Core · 90 seconds',
    scheduled_at: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
    duration_secs: 90,
  },
  weekly_progress: [
    { day: 'Mon', breaks: 5, target: 9, value: 55, is_today: false, is_future: false },
    { day: 'Today', breaks: 6, target: 9, value: 67, is_today: true,  is_future: false },
    { day: 'Sat',  breaks: 0, target: 9, value: 0,  is_today: false, is_future: true  },
  ],
  health_score: {
    score: 87, change_this_week: 12, consistency_pct: 94,
    avg_breaks_day: 7.4, pain_avg: 3.2, streak_days: 14,
  },
  pain_trend: [
    { date: '2025-03-01', score: 7.4 },
    { date: '2025-03-15', score: 5.1 },
    { date: '2025-03-27', score: 3.2 },
  ],
  today_schedule: [
    { id: 'ts-1', time: '9:00 AM',  exercise: 'Neck Stretches',  status: 'completed',   duration_secs: 60 },
    { id: 'ts-2', time: '12:00 PM', exercise: 'Cat-Cow Stretch', status: 'in_progress', duration_secs: 90 },
    { id: 'ts-3', time: '3:00 PM',  exercise: 'Wall Angels',     status: 'scheduled',   duration_secs: 60 },
  ],
  recent_activity: [
    { id: 'act-1', icon: '🧘', icon_color: 'green', title: 'Seated Cat-Cow', meta: 'Back & Core · 60 sec', time: new Date().toISOString(), completed: true },
  ],
  pain_tracker: [
    { id: 'pt-1', name: 'Tech Neck', icon: '🦒', score_before: 8.1, score_now: 2.4, reduction_pct: 75, trend: 'improving' as const },
  ],
}

export const mockCalendar = {
  current_month: 'April 2025',
  year_month: '2025-04',
  completed_dates: ['2025-04-01', '2025-04-02', '2025-04-03'],
  total_days: 26, completed_count: 22, best_streak: 14,
  first_day_of_week: 0,
}

// ── Handlers ──────────────────────────────────────────────────────────────────

export const handlers = [
  // Auth
  http.get(`${BASE}/api/auth/me`, () =>
    HttpResponse.json({ success: true, data: mockUser, message: 'ok', timestamp: new Date().toISOString() })
  ),

  // Dashboard main
  http.get(`${BASE}/api/dashboard`, () =>
    HttpResponse.json({ success: true, data: mockDashboard, message: 'ok', timestamp: new Date().toISOString() })
  ),

  // Streak calendar
  http.get(`${BASE}/api/dashboard/streak/calendar`, () =>
    HttpResponse.json({ success: true, data: mockCalendar, message: 'ok', timestamp: new Date().toISOString() })
  ),

  // Session mutations
  http.patch(`${BASE}/api/dashboard/sessions/:id/start`, () =>
    HttpResponse.json({ success: true, data: { started: true }, message: 'ok', timestamp: new Date().toISOString() })
  ),
  http.patch(`${BASE}/api/dashboard/sessions/:id/complete`, () =>
    HttpResponse.json({ success: true, data: { completed: true }, message: 'ok', timestamp: new Date().toISOString() })
  ),

  // Pain score
  http.post(`${BASE}/api/dashboard/pain-score`, () =>
    HttpResponse.json({ success: true, data: { logged: true }, message: 'ok', timestamp: new Date().toISOString() })
  ),

  // Pain logs
  http.get(`${BASE}/api/dashboard/pain-logs`, () =>
    HttpResponse.json({ success: true, data: { logs: [] }, message: 'ok', timestamp: new Date().toISOString() })
  ),

  // Realtime config — required by useDashboardRealtime; disabled in tests
  http.get(`${BASE}/api/dashboard/realtime-config`, () =>
    HttpResponse.json({
      success: true,
      data: { user_id: 'user-123', enabled: false, channels: [] },
      message: 'ok',
      timestamp: new Date().toISOString(),
    })
  ),

  // Focus score today
  http.get(`${BASE}/api/dashboard/focus/today`, () =>
    HttpResponse.json({
      success: true,
      data: { focus_score: 95, breaks_completed: 4, breaks_scheduled: 4 },
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),

  // AI Health Coach insights
  http.get(`${BASE}/api/dashboard/ai-insight`, () =>
    HttpResponse.json({
      success: true,
      data: [
        {
          id: 'insight-1',
          type: 'tip',
          title: 'Upper Back Fatigue Detected',
          desc: 'Our poses show slight rounding. Try 3 Chest Openers.',
          icon: '🧘'
        }
      ],
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),

  // Notifications
  http.get(`${BASE}/api/notifications`, () =>
    HttpResponse.json({
      success: true,
      data: {
        notifications: [
          {
            id: 'notif-1',
            type: 'break',
            title: 'Time for a break!',
            message: 'Step away and stretch for 2 minutes.',
            url: '/schedule',
            status: 'unread',
            created_at: new Date().toISOString()
          }
        ],
        unreadCount: 1
      },
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),

  http.post(`${BASE}/api/notifications/read-all`, () =>
    HttpResponse.json({
      success: true,
      data: [],
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),

  http.patch(`${BASE}/api/notifications/:id/read`, () =>
    HttpResponse.json({
      success: true,
      data: { status: 'read' },
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),

  // Auth me (fallback)
  http.get(`${BASE}/api/auth/me`, () =>
    HttpResponse.json({ success: true, data: { id: 'user-123', email: 'alex@micromove.io', display_name: 'Alex Kim', avatar_url: null, role: 'user', plan: 'pro' }, message: 'ok', timestamp: new Date().toISOString() })
  ),

  // Hydration
  http.get(`${BASE}/api/hydration/today`, () =>
    HttpResponse.json({
      success: true,
      data: {
        date: '2026-06-29',
        total_ml: 1000,
        glasses_count: 4,
        goal_ml: 2000,
        glass_size: 250,
        goal_glasses: 8,
        pct: 50,
        goal_met: false
      },
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
  http.post(`${BASE}/api/hydration/log`, () =>
    HttpResponse.json({
      success: true,
      data: {
        log: { id: 'log-1', amount_ml: 250, source: 'manual' },
        summary: { total_ml: 1250, glasses_count: 5, goal_ml: 2000, glass_size: 250, goal_glasses: 8, pct: 62, goal_met: false }
      },
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),

  // Missions
  http.get(`${BASE}/api/missions/today`, () =>
    HttpResponse.json({
      success: true,
      data: [
        { id: 'breaks', type: 'breaks', name: 'Complete 5 Breaks', current: 3, target: 5, completed: false, xp_value: 200 },
        { id: '20-20-20', type: '20-20-20', name: '20-20-20 Rule', current: 0, target: 1, completed: false, xp_value: 50 },
        { id: 'hydration', type: 'hydration', name: 'Drink 8 Glasses of Water', current: 4, target: 8, completed: false, xp_value: 100 }
      ],
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
  http.post(`${BASE}/api/missions/complete`, () =>
    HttpResponse.json({
      success: true,
      data: { id: 'comp-1', mission_type: '20-20-20', xp_awarded: 50, date: '2026-06-29' },
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),

  // Layout
  http.patch(`${BASE}/api/settings/layout`, () =>
    HttpResponse.json({
      success: true,
      data: { preferences: { widget_layout: ['mission-row', 'kpi-row', 'timeline-row', 'exercise-row', 'progress-row'] } },
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
  http.get(`${BASE}/api/settings`, () =>
    HttpResponse.json({
      success: true,
      data: { preferences: { widget_layout: ['mission-row', 'kpi-row', 'timeline-row', 'exercise-row', 'progress-row'] } },
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
  http.get(`${BASE}/api/badges`, () =>
    HttpResponse.json({
      success: true,
      data: [],
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
  http.get(`${BASE}/api/badges/user`, () =>
    HttpResponse.json({
      success: true,
      data: [],
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
  http.get(`${BASE}/api/badges/user/unnotified`, () =>
    HttpResponse.json({
      success: true,
      data: [],
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
  
  // Conditions
  http.get(`${BASE}/api/conditions`, () =>
    HttpResponse.json({
      success: true,
      data: [],
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
  http.get(`${BASE}/api/conditions/user`, () =>
    HttpResponse.json({
      success: true,
      data: [],
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
  http.get(`${BASE}/api/conditions/user/safe-exercises`, () =>
    HttpResponse.json({
      success: true,
      data: { exercises: [] },
      message: 'ok',
      timestamp: new Date().toISOString()
    })
  ),
]
