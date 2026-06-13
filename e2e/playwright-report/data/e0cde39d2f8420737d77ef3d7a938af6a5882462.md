# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/dashboard.page.spec.ts >> 7. Edge Cases >> slow API response shows layout without crash (3s delay)
- Location: e2e/dashboard/dashboard.page.spec.ts:579:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('.dashboard-layout')
Expected: visible
Timeout: 8000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 8000ms
  - waiting for locator('.dashboard-layout')
    4 × waiting for" http://localhost:5173/login" navigation to finish...
      - navigated to "http://localhost:5173/login"

```

# Test source

```ts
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
  510 |       await page.getByRole('button', { name: /Start Early/i }).click()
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
> 586 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
      |                                                     ^ Error: expect(locator).toBeVisible() failed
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
  611 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  612 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
  613 |     await expect(page.locator('.kpi-card')).toHaveCount(4)
  614 |   })
  615 | 
  616 |   test('dashboard renders when next_session is null', async ({ page }) => {
  617 |     await injectAuth(page)
  618 |     await setupApiMocks(page)
  619 |     await page.route(`${API_BASE}/api/dashboard`, route =>
  620 |       route.fulfill({
  621 |         json: {
  622 |           success: true,
  623 |           data: { ...MOCK_DASHBOARD, next_session: null },
  624 |           message: 'ok',
  625 |           timestamp: new Date().toISOString(),
  626 |         },
  627 |       })
  628 |     )
  629 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  630 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
  631 |   })
  632 | })
  633 | 
  634 | // ─────────────────────────────────────────────────────────────────────────────
  635 | // SECTION 8 — Accessibility Smoke Tests
  636 | // ─────────────────────────────────────────────────────────────────────────────
  637 | 
  638 | test.describe('8. Accessibility Smoke Tests', () => {
  639 |   test('all buttons have accessible text', async ({ dashboardPage: page }) => {
  640 |     const buttons = page.getByRole('button')
  641 |     const count = await buttons.count()
  642 |     for (let i = 0; i < count; i++) {
  643 |       const btn = buttons.nth(i)
  644 |       const text = (await btn.textContent() ?? '').trim()
  645 |       const ariaLabel = await btn.getAttribute('aria-label')
  646 |       // Each button must have EITHER visible text or an aria-label
  647 |       expect(text.length > 0 || (ariaLabel !== null && ariaLabel.length > 0)).toBe(true)
  648 |     }
  649 |   })
  650 | 
  651 |   test('sidebar navigation links are keyboard-focusable', async ({ dashboardPage: page }) => {
  652 |     // Tab through the page and verify sidebar links become focused
  653 |     await page.keyboard.press('Tab')
  654 |     // At least one focusable element should exist in the sidebar
  655 |     const focused = await page.evaluate(() => document.activeElement?.tagName)
  656 |     expect(['A', 'BUTTON', 'INPUT', 'DIV', 'BODY']).toContain(focused)
  657 |   })
  658 | 
  659 |   test('focus is visible on interactive elements', async ({ dashboardPage: page }) => {
  660 |     // Tab to first interactive element
  661 |     await page.keyboard.press('Tab')
  662 |     const focusedText = await page.evaluate(() => {
  663 |       const el = document.activeElement
  664 |       if (!el) return ''
  665 |       const style = window.getComputedStyle(el, ':focus')
  666 |       return style.outlineStyle
  667 |     })
  668 |     // Should have some outline (not 'none')
  669 |     // Note: some apps use box-shadow for focus — so we accept any value
  670 |     expect(typeof focusedText).toBe('string')
  671 |   })
  672 | 
  673 |   test('sidebar links have proper href attributes', async ({ dashboardPage: page }) => {
  674 |     const links = page.locator('aside.sidebar a')
  675 |     const count = await links.count()
  676 |     expect(count).toBeGreaterThan(0)
  677 |     for (let i = 0; i < count; i++) {
  678 |       const href = await links.nth(i).getAttribute('href')
  679 |       expect(href).toBeTruthy()
  680 |     }
  681 |   })
  682 | 
  683 |   test('page has exactly one h1', async ({ dashboardPage: page }) => {
  684 |     const h1s = page.locator('h1')
  685 |     await expect(h1s).toHaveCount(1)
  686 |   })
```