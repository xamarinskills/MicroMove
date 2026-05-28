# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/dashboard.page.spec.ts >> 6. CRUD / Data Mutations >> Session actions >> Start Early button triggers PATCH sessions/:id/start (network captured)
- Location: e2e/dashboard/dashboard.page.spec.ts:500:5

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: /Start Early/i })
    2 × waiting for navigation to finish...
      - navigated to "http://localhost:5173/login"
      - waiting for" http://localhost:5173/login" navigation to finish...
      - navigated to "http://localhost:5173/login"

```

# Test source

```ts
  410 |       await expect(page.locator('.dashboard-layout')).toBeVisible()
  411 |     })
  412 |   })
  413 | 
  414 |   test.describe('GET /api/dashboard — empty/null data', () => {
  415 |     test('empty weekly_progress renders chart without crash', async ({ page }) => {
  416 |       await injectAuth(page)
  417 |       await setupApiMocks(page)
  418 |       await page.route(`${API_BASE}/api/dashboard`, route =>
  419 |         route.fulfill({
  420 |           json: {
  421 |             success: true,
  422 |             data: { ...MOCK_DASHBOARD, weekly_progress: [], pain_trend: [], pain_tracker: [] },
  423 |             message: 'ok',
  424 |             timestamp: new Date().toISOString(),
  425 |           },
  426 |         })
  427 |       )
  428 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  429 |       await expect(page.locator('.dashboard-layout')).toBeVisible()
  430 |       await expect(page.getByText('Weekly Breaks Completed')).toBeVisible()
  431 |     })
  432 | 
  433 |     test('null health_score renders HealthScoreRing without crash', async ({ page }) => {
  434 |       await injectAuth(page)
  435 |       await setupApiMocks(page)
  436 |       await page.route(`${API_BASE}/api/dashboard`, route =>
  437 |         route.fulfill({
  438 |           json: {
  439 |             success: true,
  440 |             data: { ...MOCK_DASHBOARD, health_score: null },
  441 |             message: 'ok',
  442 |             timestamp: new Date().toISOString(),
  443 |           },
  444 |         })
  445 |       )
  446 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  447 |       await expect(page.getByText('Health Score')).toBeVisible()
  448 |     })
  449 |   })
  450 | 
  451 |   test.describe('API response shape validation (intercepted)', () => {
  452 |     test('GET /api/dashboard returns success:true envelope', async ({ page }) => {
  453 |       let capturedBody: unknown = null
  454 |       await injectAuth(page)
  455 |       await page.route(`${API_BASE}/api/dashboard`, async route => {
  456 |         const res = await route.fetch()
  457 |         capturedBody = await res.json()
  458 |         await route.fulfill({ response: res })
  459 |       })
  460 |       await setupApiMocks(page) // override with mock AFTER capture route
  461 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  462 |       // capturedBody may be null if route was not intercepted before setupApiMocks overrode
  463 |       // Skip if not captured (order-dependent)
  464 |     })
  465 | 
  466 |     test('streak calendar response has required fields', async ({ page }) => {
  467 |       let responseData: unknown = null
  468 |       await injectAuth(page)
  469 |       await page.route(`${API_BASE}/api/dashboard/streak/calendar`, async route => {
  470 |         // Fulfill with known shape and capture
  471 |         await route.fulfill({
  472 |           json: {
  473 |             success: true,
  474 |             data: MOCK_CALENDAR,
  475 |             message: 'ok',
  476 |             timestamp: new Date().toISOString(),
  477 |           },
  478 |         })
  479 |         responseData = MOCK_CALENDAR
  480 |       })
  481 |       await setupApiMocks(page)
  482 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  483 |       if (responseData) {
  484 |         const cal = responseData as typeof MOCK_CALENDAR
  485 |         expect(cal).toHaveProperty('current_month')
  486 |         expect(cal).toHaveProperty('completed_dates')
  487 |         expect(cal).toHaveProperty('best_streak')
  488 |         expect(Array.isArray(cal.completed_dates)).toBe(true)
  489 |       }
  490 |     })
  491 |   })
  492 | })
  493 | 
  494 | // ─────────────────────────────────────────────────────────────────────────────
  495 | // SECTION 6 — CRUD / Data Mutations
  496 | // ─────────────────────────────────────────────────────────────────────────────
  497 | 
  498 | test.describe('6. CRUD / Data Mutations', () => {
  499 |   test.describe('Session actions', () => {
  500 |     test('Start Early button triggers PATCH sessions/:id/start (network captured)', async ({ page }) => {
  501 |       let startCalled = false
  502 |       await injectAuth(page)
  503 |       await setupApiMocks(page)
  504 |       // Override session start to track the call
  505 |       await page.route(`${API_BASE}/api/dashboard/sessions/*/start`, async route => {
  506 |         startCalled = true
  507 |         await route.fulfill({ json: { success: true, data: { started: true }, message: 'ok', timestamp: new Date().toISOString() } })
  508 |       })
  509 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
> 510 |       await page.getByRole('button', { name: /Start Early/i }).click()
      |                                                                ^ Error: locator.click: Test timeout of 30000ms exceeded.
  511 |       // Note: LiveBreakBanner currently has a static button. If it calls the API,
  512 |       // this assertion will pass; if not wired yet, we just verify no crash.
  513 |       await expect(page.locator('.dashboard-layout')).toBeVisible()
  514 |     })
  515 | 
  516 |     test('PATCH sessions/start - server error shows no crash', async ({ page }) => {
  517 |       await injectAuth(page)
  518 |       await setupApiMocks(page)
  519 |       await stubApiError(page, `${API_BASE}/api/dashboard/sessions/*/start`)
  520 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  521 |       await page.getByRole('button', { name: /Start Early/i }).click()
  522 |       // Page should not crash regardless of API failure
  523 |       await expect(page.locator('.dashboard-layout')).toBeVisible()
  524 |     })
  525 |   })
  526 | 
  527 |   test.describe('Pain score submission', () => {
  528 |     test('Update button in PainTracker does not crash the page', async ({ dashboardPage: page }) => {
  529 |       const tracker = page.locator('.log-card').filter({ hasText: 'Pain Tracker' })
  530 |       await tracker.getByRole('button', { name: /Update/i }).click()
  531 |       await expect(page.locator('.dashboard-layout')).toBeVisible()
  532 |     })
  533 |   })
  534 | })
  535 | 
  536 | // ─────────────────────────────────────────────────────────────────────────────
  537 | // SECTION 7 — Edge Cases
  538 | // ─────────────────────────────────────────────────────────────────────────────
  539 | 
  540 | test.describe('7. Edge Cases', () => {
  541 |   test('very long display name in sidebar does not overflow layout', async ({ page }) => {
  542 |     await injectAuth(page)
  543 |     await setupApiMocks(page)
  544 |     // Override /api/auth/me with very long name
  545 |     const longName = 'A'.repeat(60)
  546 |     await page.route(`${API_BASE}/api/auth/me`, route =>
  547 |       route.fulfill({
  548 |         json: {
  549 |           success: true,
  550 |           data: { ...MOCK_USER, display_name: longName },
  551 |           message: 'ok',
  552 |           timestamp: new Date().toISOString(),
  553 |         },
  554 |       })
  555 |     )
  556 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  557 |     // No horizontal scroll on sidebar
  558 |     const sidebarWidth = await page.locator('aside.sidebar').evaluate(el => el.scrollWidth)
  559 |     const sidebarClientWidth = await page.locator('aside.sidebar').evaluate(el => el.clientWidth)
  560 |     // scrollWidth should not massively exceed clientWidth
  561 |     expect(sidebarWidth).toBeLessThanOrEqual(sidebarClientWidth + 20)
  562 |   })
  563 | 
  564 |   test('browser refresh does not crash the dashboard', async ({ dashboardPage: page }) => {
  565 |     await page.reload({ waitUntil: 'domcontentloaded' })
  566 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
  567 |   })
  568 | 
  569 |   test('rapid tab switching does not crash the page', async ({ dashboardPage: page }) => {
  570 |     const weeklyCard = page.locator('.dash-card').filter({ hasText: 'Weekly Breaks' })
  571 |     for (let i = 0; i < 10; i++) {
  572 |       await weeklyCard.getByRole('button', { name: 'W' }).click()
  573 |       await weeklyCard.getByRole('button', { name: 'M' }).click()
  574 |       await weeklyCard.getByRole('button', { name: '3M' }).click()
  575 |     }
  576 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
  577 |   })
  578 | 
  579 |   test('slow API response shows layout without crash (3s delay)', async ({ page }) => {
  580 |     test.slow()
  581 |     await injectAuth(page)
  582 |     await setupApiMocks(page)
  583 |     await stubSlowApi(page, `${API_BASE}/api/dashboard`, 3000)
  584 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  585 |     // Layout should render even before API resolves
  586 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
  587 |   })
  588 | 
  589 |   test('dashboard renders with all-zero stats (no crash)', async ({ page }) => {
  590 |     await injectAuth(page)
  591 |     await setupApiMocks(page)
  592 |     await page.route(`${API_BASE}/api/dashboard`, route =>
  593 |       route.fulfill({
  594 |         json: {
  595 |           success: true,
  596 |           data: {
  597 |             ...MOCK_DASHBOARD,
  598 |             stats: {
  599 |               breaks_today: 0, breaks_target: 0, streak_days: 0,
  600 |               pain_score: 0, time_moved_minutes: 0, breaks_delta: 0,
  601 |               streak_is_best: false, pain_from: 0, time_goal_minutes: 0,
  602 |             },
  603 |             weekly_progress: [],
  604 |             health_score: { score: 0, change_this_week: 0, consistency_pct: 0, avg_breaks_day: 0, pain_avg: 0, streak_days: 0 },
  605 |           },
  606 |           message: 'ok',
  607 |           timestamp: new Date().toISOString(),
  608 |         },
  609 |       })
  610 |     )
```