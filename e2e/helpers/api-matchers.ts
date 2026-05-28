// e2e/helpers/api-matchers.ts
// Reusable helpers for API response shape validation in Playwright tests.

import { expect, Page, Route } from '@playwright/test'

// ---------------------------------------------------------------------------
// API envelope shape assertions
// ---------------------------------------------------------------------------

/** Assert that a JSON response matches the standard API success envelope. */
export function assertSuccessEnvelope(body: unknown): asserts body is {
  success: true; data: unknown; message: string; timestamp: string
} {
  expect(body).toMatchObject({
    success: true,
    data: expect.anything(),
    message: expect.any(String),
    timestamp: expect.any(String),
  })
}

/** Assert that the timestamp in an envelope is a valid ISO string. */
export function assertValidTimestamp(ts: string) {
  expect(new Date(ts).getTime()).not.toBeNaN()
}

// ---------------------------------------------------------------------------
// Network intercept + capture helpers
// ---------------------------------------------------------------------------

/** Capture the next matching API request. Returns the intercepted route. */
export function captureApiRequest(page: Page, urlPattern: string | RegExp) {
  return new Promise<{ url: string; method: string; body: unknown }>((resolve) => {
    page.route(urlPattern, async (route) => {
      const req = route.request()
      let body: unknown = null
      try { body = JSON.parse(req.postData() ?? '{}') } catch { /* no body */ }
      await route.continue()
      resolve({ url: req.url(), method: req.method(), body })
    })
  })
}

/** Stub a route to return a 500 error envelope. */
export async function stubApiError(
  page: Page,
  url: string | RegExp,
  code = 'INTERNAL_ERROR',
  message = 'Internal Server Error',
) {
  await page.route(url, route =>
    route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        message,
        error: { code, details: null },
        timestamp: new Date().toISOString(),
      }),
    })
  )
}

/** Stub a route to return a 401 unauthorized envelope. */
export async function stubApiUnauthorized(page: Page, url: string | RegExp) {
  await page.route(url, route =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        message: 'Unauthorized',
        error: { code: 'UNAUTHORIZED', details: null },
        timestamp: new Date().toISOString(),
      }),
    })
  )
}

/** Stub a route to simulate a slow response (use with test.slow()). */
export async function stubSlowApi(page: Page, url: string | RegExp, delayMs = 3000) {
  await page.route(url, async (route) => {
    await new Promise(r => setTimeout(r, delayMs))
    await route.continue()
  })
}

/** Stub a route to simulate a network failure (offline). */
export async function stubNetworkFailure(page: Page, url: string | RegExp) {
  await page.route(url, route => route.abort('failed'))
}

// ---------------------------------------------------------------------------
// Dashboard-specific helpers
// ---------------------------------------------------------------------------

/** Wait for the dashboard to finish loading (no skeleton spinners, no network). */
export async function waitForDashboardReady(page: Page) {
  // Wait for network to be idle and no loading indicators
  await page.waitForLoadState('networkidle')
  // Ensure the topbar heading is visible
  await page.waitForSelector('.topbar h1', { state: 'visible' })
}

/** Collect all console errors logged during test. */
export function collectConsoleErrors(page: Page): () => string[] {
  const errors: string[] = []
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  return () => errors
}

/** Collect all failed network requests during test. */
export function collectFailedRequests(page: Page): () => Array<{ url: string; status: number }> {
  const failed: Array<{ url: string; status: number }> = []
  page.on('requestfailed', req => {
    // Ignore intentionally aborted Supabase WS calls
    if (!req.url().includes('realtime')) {
      failed.push({ url: req.url(), status: -1 })
    }
  })
  page.on('response', async res => {
    if (res.status() >= 400 && !res.url().includes('realtime')) {
      failed.push({ url: res.url(), status: res.status() })
    }
  })
  return () => failed
}
