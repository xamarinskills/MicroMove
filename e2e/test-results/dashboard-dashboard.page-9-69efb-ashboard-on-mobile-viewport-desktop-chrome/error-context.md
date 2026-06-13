# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/dashboard.page.spec.ts >> 9. Visual Regression Snapshots >> screenshot: dashboard on mobile viewport
- Location: e2e/dashboard/dashboard.page.spec.ts:707:3

# Error details

```
Error: A snapshot doesn't exist at /Users/sumit/Documents/Posture/Test/micromove-react/e2e/dashboard/dashboard.page.spec.ts-snapshots/dashboard-mobile-desktop-chrome-darwin.png, writing actual.
```

# Test source

```ts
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
  687 | })
  688 | 
  689 | // ─────────────────────────────────────────────────────────────────────────────
  690 | // SECTION 9 — Visual Regression Screenshots
  691 | // ─────────────────────────────────────────────────────────────────────────────
  692 | 
  693 | test.describe('9. Visual Regression Snapshots', () => {
  694 |   test('screenshot: dashboard initial loaded state (desktop)', async ({ dashboardPage: page }) => {
  695 |     await page.waitForLoadState('networkidle')
  696 |     await page.screenshot({
  697 |       path: 'e2e/screenshots/dashboard-loaded-desktop.png',
  698 |       fullPage: true,
  699 |     })
  700 |     // Snapshot comparison (will auto-create baseline on first run)
  701 |     await expect(page).toHaveScreenshot('dashboard-desktop.png', {
  702 |       fullPage: true,
  703 |       maxDiffPixelRatio: 0.03, // Allow 3% pixel difference for anti-aliasing
  704 |     })
  705 |   })
  706 | 
  707 |   test('screenshot: dashboard on mobile viewport', async ({ page }) => {
  708 |     await page.setViewportSize({ width: 390, height: 844 })
  709 |     await injectAuth(page)
  710 |     await setupApiMocks(page)
  711 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  712 |     await page.screenshot({
  713 |       path: 'e2e/screenshots/dashboard-mobile.png',
  714 |       fullPage: true,
  715 |     })
> 716 |     await expect(page).toHaveScreenshot('dashboard-mobile.png', {
      |     ^ Error: A snapshot doesn't exist at /Users/sumit/Documents/Posture/Test/micromove-react/e2e/dashboard/dashboard.page.spec.ts-snapshots/dashboard-mobile-desktop-chrome-darwin.png, writing actual.
  717 |       fullPage: true,
  718 |       maxDiffPixelRatio: 0.03,
  719 |     })
  720 |   })
  721 | 
  722 |   test('screenshot: dashboard with API error state', async ({ page }) => {
  723 |     await injectAuth(page)
  724 |     await setupApiMocks(page)
  725 |     await stubApiError(page, `${API_BASE}/api/dashboard`)
  726 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  727 |     await page.waitForTimeout(1000) // Allow error state to render
  728 |     await page.screenshot({
  729 |       path: 'e2e/screenshots/dashboard-error-state.png',
  730 |       fullPage: true,
  731 |     })
  732 |   })
  733 | 
  734 |   test('screenshot: dashboard with empty data state', async ({ page }) => {
  735 |     await injectAuth(page)
  736 |     await setupApiMocks(page)
  737 |     await page.route(`${API_BASE}/api/dashboard`, route =>
  738 |       route.fulfill({
  739 |         json: {
  740 |           success: true,
  741 |           data: {
  742 |             ...MOCK_DASHBOARD,
  743 |             weekly_progress: [],
  744 |             pain_trend: [],
  745 |             pain_tracker: [],
  746 |             today_schedule: [],
  747 |             recent_activity: [],
  748 |           },
  749 |           message: 'ok',
  750 |           timestamp: new Date().toISOString(),
  751 |         },
  752 |       })
  753 |     )
  754 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  755 |     await page.screenshot({
  756 |       path: 'e2e/screenshots/dashboard-empty-data.png',
  757 |       fullPage: true,
  758 |     })
  759 |   })
  760 | })
  761 | 
```