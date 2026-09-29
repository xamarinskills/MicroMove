// src/lib/api.js
// Central API client — single source of truth for all backend requests.
// Automatically attaches the Supabase JWT Bearer token to every call.

import { supabase } from './supabase';

const DEFAULT_PROD_API = 'https://micromove-api.vercel.app';
const rawApiUrl = import.meta.env.VITE_API_URL;
const isRemoteHost = typeof window !== 'undefined' && window.location && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';
const BASE = (rawApiUrl && rawApiUrl.trim() !== '')
  ? rawApiUrl.trim()
  : (import.meta.env.PROD || isRemoteHost ? DEFAULT_PROD_API : 'http://localhost:5001');

// ---------------------------------------------------------------------------
// Error class
// ---------------------------------------------------------------------------

export class ApiError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {number} status
   * @param {any} [details]
   */
  constructor(code, message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

// ---------------------------------------------------------------------------
// Core fetch wrapper
// ---------------------------------------------------------------------------

/**
 * Performs an authenticated API request.
 * @template T
 * @param {string} method  - HTTP method (GET, POST, PATCH, DELETE)
 * @param {string} path    - API path starting with /api/...
 * @param {unknown} [body] - JSON body (optional)
 * @returns {Promise<T>}
 */
async function request(method, path, body) {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  /** @type {Record<string, string>} */
  const headers = { 'Content-Type': 'application/json' };
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new ApiError('ERR_NETWORK', err?.message || 'Failed to fetch', 0);
  }

  let json;
  try {
    json = await res.json();
  } catch {
    throw new ApiError('ERR_INVALID_RESPONSE', 'Invalid JSON response from server', res.status);
  }

  if (!json.success) {
    throw new ApiError(
      json.error?.code ?? 'ERR_UNKNOWN',
      json.message ?? 'An unexpected error occurred.',
      res.status,
      json.error?.details
    );
  }

  return /** @type {T} */ (json.data);
}

// ---------------------------------------------------------------------------
// Convenience methods
// ---------------------------------------------------------------------------

export const api = {
  /** @template T @param {string} p @returns {Promise<T>} */
  get: (p) => request('GET', p),

  /** @template T @param {string} p @param {unknown} [b] @returns {Promise<T>} */
  post: (p, b) => request('POST', p, b),

  /** @template T @param {string} p @param {unknown} [b] @returns {Promise<T>} */
  patch: (p, b) => request('PATCH', p, b),

  /** @template T @param {string} p @param {unknown} [b] @returns {Promise<T>} */
  delete: (p, b) => request('DELETE', p, b),
};

// ---------------------------------------------------------------------------
// Route constants — all endpoints from micromove_full_api_guide.html
// ---------------------------------------------------------------------------

export const ROUTES = {
  AUTH: {
    signup:             '/api/auth/signup',
    signin:             '/api/auth/signin',
    signout:            '/api/auth/signout',
    me:                 '/api/auth/me',
    patchMe:            '/api/auth/me',
    forgotPassword:     '/api/auth/forgot-password',
    resetPassword:      '/api/auth/reset-password',
    verifyEmail:        '/api/auth/verify-email',
    resendVerification: '/api/auth/resend-verification',
  },

  DASH: {
    main:                    '/api/dashboard',
    calendar:                '/api/dashboard/streak/calendar',
    /** @param {string} id */
    startSession:    (id) => `/api/dashboard/sessions/${id}/start`,
    /** @param {string} id */
    completeSession: (id) => `/api/dashboard/sessions/${id}/complete`,
    /** @param {string} id */
    snoozeSession:   (id) => `/api/dashboard/sessions/${id}/snooze`,
    painScore:               '/api/dashboard/pain-score',
    painLogs:                '/api/dashboard/pain-logs',
    realtimeConfig:          '/api/dashboard/realtime-config',
    aiInsight:               '/api/dashboard/ai-insight',
    aiInsightRefresh:        '/api/dashboard/ai-insight/refresh',
    focusToday:              '/api/dashboard/focus/today',
    focusLogBreak:           '/api/dashboard/focus/log-break',
    focusScore:              (period = 'today') => `/api/dashboard/focus/score?period=${period}`,
    focusScoreBreakdown:     (period = 'today') => `/api/dashboard/focus/score/breakdown?period=${period}`,
  },

  EX: {
    list:       '/api/exercises',
    categories: '/api/exercises/categories',
    favourites: '/api/exercises/favourites',
    /** @param {string} id */
    detail:    (id) => `/api/exercises/${id}`,
    /** @param {string} id */
    addFav:    (id) => `/api/exercises/${id}/favourite`,
    /** @param {string} id */
    removeFav: (id) => `/api/exercises/${id}/favourite`,
  },

  SCHED: {
    sessions:         '/api/schedule/sessions',
    settings:         '/api/schedule/settings',
    plans:            '/api/schedule/plans',
    /** @param {string} id */
    patchSession:     (id) => `/api/schedule/sessions/${id}`,
    /** @param {string} id */
    deleteSession:    (id) => `/api/schedule/sessions/${id}`,
    /** @param {string} id */
    sessionExercises: (id) => `/api/schedule/sessions/${id}/exercises`,
  },

  COND: {
    list:         '/api/conditions',
    /** @param {string} slug */
    bySlug:       (slug) => `/api/conditions/${slug}`,
    user:         '/api/conditions/user',
    safeExercises:'/api/conditions/user/safe-exercises',
    /** @param {string} id */
    patchUser:    (id) => `/api/conditions/user/${id}`,
    /** @param {string} id */
    deleteUser:   (id) => `/api/conditions/user/${id}`,
  },

  PROG: {
    overview:  '/api/progress/overview',
    sessions:  '/api/progress/sessions',
    metrics:   '/api/progress/metrics',
    goals:     '/api/progress/goals',
    /** @param {string} id */
    patchGoal: (id) => `/api/progress/goals/${id}`,
    onboarding:'/api/progress/onboarding',
    aiInsights:'/api/progress/ai-insights',
  },

  BADGE: {
    catalogue:  '/api/badges',
    user:       '/api/badges/user',
    unnotified: '/api/badges/user/unnotified',
    /** @param {string} badgeId */
    notify:     (badgeId) => `/api/badges/user/${badgeId}/notify`,
    leaderboard:'/api/badges/leaderboard',
    leaderboardMe: '/api/badges/leaderboard/me',
  },

  CHAL: {
    list:          '/api/challenges',
    /** @param {string} id */
    detail:        (id) => `/api/challenges/${id}`,
    myAssignments: '/api/challenges/my-assignments',
    history:       '/api/challenges/history',
    invites:       '/api/challenges/invites',
    /** @param {string} id */
    respondInvite: (id) => `/api/challenges/invites/${id}`,
    /** @param {string} id */
    join:          (id) => `/api/challenges/${id}/join`,
    /** @param {string} id */
    patchProgress: (id) => `/api/challenges/assignments/${id}/progress`,
    /** @param {string} templateId */
    leaderboard:   (templateId) => `/api/challenges/leaderboard/${templateId}`,
  },

  TEAM: {
    my:                   '/api/teams/my',
    /** @param {string} id */
    detail:               (id)       => `/api/teams/${id}`,
    /** @param {string} id */
    update:               (id)       => `/api/teams/${id}`,
    /** @param {string} id */
    members:              (id)       => `/api/teams/${id}/members`,
    /** @param {string} id */
    invite:               (id)       => `/api/teams/${id}/members/invite`,
    /** @param {string} id — alias used by TeamSetupPage DUMMY_MODE */
    add:                  (id)       => `/api/teams/${id}/members/invite`,
    /** @param {string} tid @param {string} uid */
    removeMember:         (tid, uid) => `/api/teams/${tid}/members/${uid}`,
    /** @param {string} tid @param {string} uid */
    updateRole:           (tid, uid) => `/api/teams/${tid}/members/${uid}/role`,
    /** @param {string} id */
    inviteLinks:          (id)       => `/api/teams/${id}/invite-links`,
    /** @param {string} tid @param {string} lid */
    revokeLink:           (tid, lid) => `/api/teams/${tid}/invite-links/${lid}`,
    /** @param {string} id */
    invitations:          (id)       => `/api/teams/${id}/invitations`,
    /** @param {string} tid @param {string} iid */
    revokeInvitation:     (tid, iid) => `/api/teams/${tid}/invitations/${iid}`,
    /** @param {string} id */
    stats:                (id)       => `/api/teams/${id}/stats`,
    /** @param {string} id */
    export:               (id)       => `/api/teams/${id}/export`,
  },

  SET: {
    all:             '/api/settings',
    profile:         '/api/settings/profile',
    notifications:   '/api/settings/notifications',
    schedule:        '/api/settings/schedule',
    exercisePrefs:   '/api/settings/exercise-preferences',
    appearance:      '/api/settings/appearance',
    accessibility:   '/api/settings/accessibility',
    privacy:         '/api/settings/privacy',
    account:         '/api/settings/account',
    changePassword:  '/api/settings/security/password',
    listSessions:    '/api/settings/security/sessions',
    revokeSession:   (id) => `/api/settings/security/sessions/${id}`,
    layout:          '/api/settings/layout',
  },

  HYDRATION: {
    today:   '/api/hydration/today',
    log:     '/api/hydration/log',
    goal:    '/api/hydration/goal',
    history: '/api/hydration/history',
  },

  XP: {
    total:   '/api/xp/total',
    history: '/api/xp/history',
    award:   '/api/xp/award',
  },

  MISSIONS: {
    today:    '/api/missions/today',
    complete: '/api/missions/complete',
  },

  BILL: {
    plans:            '/api/billing/plans',
    validateCoupon:   '/api/billing/validate-coupon',
    checkout:         '/api/billing/checkout',
    razorpayCheckout: '/api/billing/razorpay/checkout',
    subscription:     '/api/billing/subscription',
    cancel:           '/api/billing/subscription/cancel',
    invoices:         '/api/billing/invoices',
    paymentMethods:   '/api/billing/payment-methods',
  },

  NOTIF: {
    list:        '/api/notifications',
    readAll:     '/api/notifications/read-all',
    preferences: '/api/notifications/preferences',
    /** @param {string} id */
    markRead:   (id) => `/api/notifications/${id}/read`,
  },

  DEVICES: {
    register: '/api/devices',
  },

  AI: {
    postureCheck:   '/api/ai/posture-check',
    healthCoach:    '/api/ai/health-coach',
    analyzeWorkout: '/api/ai/analyze-workout',
  },
};
