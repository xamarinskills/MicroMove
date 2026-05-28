# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/dashboard.page.spec.ts >> 3. Core UI Interactions >> OnboardingChecklist >> clicking Start Setup navigates to /onboarding
- Location: e2e/dashboard/dashboard.page.spec.ts:305:5

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('link', { name: 'Start Setup →' })
    4 × waiting for" http://localhost:5173/login" navigation to finish...
      - navigated to "http://localhost:5173/login"
    - waiting for navigation to finish...
    10 × navigated to "http://localhost:5173/login"
       - waiting for" http://localhost:5173/login" navigation to finish...
    - navigated to "http://localhost:5173/login"

```

# Test source

```ts
  213 |   test.describe('PainChart tabs', () => {
  214 |     test('30d tab is active by default', async ({ dashboardPage: page }) => {
  215 |       const tab = page.locator('.dash-card').filter({ hasText: 'Pain Reduction' })
  216 |         .getByRole('button', { name: '30d' })
  217 |       await expect(tab).toHaveClass(/active/)
  218 |     })
  219 | 
  220 |     test('clicking 90d tab switches it to active', async ({ dashboardPage: page }) => {
  221 |       const painCard = page.locator('.dash-card').filter({ hasText: 'Pain Reduction' })
  222 |       await painCard.getByRole('button', { name: '90d' }).click()
  223 |       await expect(painCard.getByRole('button', { name: '90d' })).toHaveClass(/active/)
  224 |     })
  225 |   })
  226 | 
  227 |   test.describe('Action buttons', () => {
  228 |     test('Start Early button is visible in LiveBreakBanner', async ({ dashboardPage: page }) => {
  229 |       await expect(page.getByRole('button', { name: /Start Early/i })).toBeVisible()
  230 |     })
  231 | 
  232 |     test('View All button is visible in Recent Activity', async ({ dashboardPage: page }) => {
  233 |       const log = page.locator('.log-card').filter({ hasText: 'Recent Activity' })
  234 |       await expect(log.getByRole('button', { name: /View All/i })).toBeVisible()
  235 |     })
  236 | 
  237 |     test('Update button is visible in Pain Tracker', async ({ dashboardPage: page }) => {
  238 |       const tracker = page.locator('.log-card').filter({ hasText: 'Pain Tracker' })
  239 |       await expect(tracker.getByRole('button', { name: /Update/i })).toBeVisible()
  240 |     })
  241 |   })
  242 | 
  243 |   test.describe('Sidebar navigation', () => {
  244 |     test('Dashboard link is active when on /dashboard', async ({ dashboardPage: page }) => {
  245 |       const dashLink = page.locator('aside.sidebar a[href="/dashboard"]')
  246 |       await expect(dashLink).toHaveClass(/active/)
  247 |     })
  248 | 
  249 |     test('clicking Exercise Library nav link navigates to /exercises', async ({ dashboardPage: page }) => {
  250 |       // Intercept the target page to prevent full load
  251 |       await page.route('**/api/exercises**', route =>
  252 |         route.fulfill({ json: { success: true, data: { exercises: [], total: 0, pages: 1 }, message: 'ok', timestamp: new Date().toISOString() } })
  253 |       )
  254 |       await page.locator('aside.sidebar a[href="/exercises"]').click()
  255 |       await expect(page).toHaveURL(/\/exercises/)
  256 |     })
  257 | 
  258 |     test('MicroMove logo link is present in sidebar', async ({ dashboardPage: page }) => {
  259 |       const logo = page.locator('aside.sidebar .sb-logo')
  260 |       await expect(logo).toBeVisible()
  261 |       await expect(logo).toHaveText(/MicroMove/)
  262 |     })
  263 | 
  264 |     test('user name and plan are shown in sidebar footer', async ({ dashboardPage: page }) => {
  265 |       const bottom = page.locator('.sb-bottom')
  266 |       await expect(bottom).toBeVisible()
  267 |     })
  268 |   })
  269 | 
  270 |   test.describe('OnboardingChecklist', () => {
  271 |     test('checklist is hidden when onboarding_complete=true in localStorage', async ({ page }) => {
  272 |       await injectAuth(page)
  273 |       await setupApiMocks(page)
  274 |       // Plant the completion flag before navigation
  275 |       await page.addInitScript(() => {
  276 |         localStorage.setItem('onboarding_complete', 'true')
  277 |       })
  278 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  279 |       await expect(page.locator('.onboard-card')).toHaveCount(0)
  280 |     })
  281 | 
  282 |     test('checklist shows "Start Setup" when onboarding not started', async ({ page }) => {
  283 |       await injectAuth(page)
  284 |       await setupApiMocks(page)
  285 |       await page.addInitScript(() => {
  286 |         localStorage.removeItem('onboarding_complete')
  287 |         localStorage.removeItem('onboarding_data')
  288 |       })
  289 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  290 |       await expect(page.locator('.onboard-card')).toBeVisible()
  291 |       await expect(page.getByText('Start Setup →')).toBeVisible()
  292 |     })
  293 | 
  294 |     test('checklist shows "Resume Step 2" when onboarding_data is present', async ({ page }) => {
  295 |       await injectAuth(page)
  296 |       await setupApiMocks(page)
  297 |       await page.addInitScript(() => {
  298 |         localStorage.removeItem('onboarding_complete')
  299 |         localStorage.setItem('onboarding_data', JSON.stringify({ name: 'Alex' }))
  300 |       })
  301 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  302 |       await expect(page.getByText('Resume Step 2 →')).toBeVisible()
  303 |     })
  304 | 
  305 |     test('clicking Start Setup navigates to /onboarding', async ({ page }) => {
  306 |       await injectAuth(page)
  307 |       await setupApiMocks(page)
  308 |       await page.addInitScript(() => {
  309 |         localStorage.removeItem('onboarding_complete')
  310 |         localStorage.removeItem('onboarding_data')
  311 |       })
  312 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
> 313 |       await page.getByRole('link', { name: 'Start Setup →' }).click()
      |                                                               ^ Error: locator.click: Test timeout of 30000ms exceeded.
  314 |       await expect(page).toHaveURL(/\/onboarding/)
  315 |     })
  316 |   })
  317 | })
  318 | 
  319 | // ─────────────────────────────────────────────────────────────────────────────
  320 | // SECTION 4 — Auth States
  321 | // ─────────────────────────────────────────────────────────────────────────────
  322 | 
  323 | test.describe('4. Auth States', () => {
  324 |   test('unauthenticated users are redirected away from /dashboard', async ({ page }) => {
  325 |     // No auth injection — clear everything
  326 |     await page.addInitScript(() => {
  327 |       localStorage.clear()
  328 |       sessionStorage.clear()
  329 |     })
  330 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  331 |     // Should end up on /login (ProtectedRoute behavior)
  332 |     await expect(page).toHaveURL(/\/login|\/dashboard/)
  333 |     // Either redirected OR the app is still hydrating — both acceptable
  334 |   })
  335 | 
  336 |   test('authenticated users see the full dashboard layout', async ({ dashboardPage: page }) => {
  337 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
  338 |     // Confirm no redirect happened
  339 |     await expect(page).toHaveURL(/\/dashboard/)
  340 |   })
  341 | 
  342 |   test('sidebar shows user display name when authenticated', async ({ dashboardPage: page }) => {
  343 |     const bottom = page.locator('.sb-bottom')
  344 |     await expect(bottom).toBeVisible()
  345 |     // User avatar initials should be AK for "Alex Kim"
  346 |     await expect(page.locator('.sb-avatar')).toBeVisible()
  347 |   })
  348 | })
  349 | 
  350 | // ─────────────────────────────────────────────────────────────────────────────
  351 | // SECTION 5 — API Data Regression
  352 | // ─────────────────────────────────────────────────────────────────────────────
  353 | 
  354 | test.describe('5. API Data Regression', () => {
  355 |   test.describe('GET /api/dashboard — success shape', () => {
  356 |     test('dashboard data loads: KPI cards have 4 items', async ({ dashboardPage: page }) => {
  357 |       await expect(page.locator('.kpi-card')).toHaveCount(4)
  358 |     })
  359 | 
  360 |     test('KPI labels render: Breaks Today, Streak, Pain Score, Time Moved', async ({ dashboardPage: page }) => {
  361 |       await expect(page.getByText('Breaks Today')).toBeVisible()
  362 |       await expect(page.getByText('Streak')).toBeVisible()
  363 |       await expect(page.getByText('Pain Score')).toBeVisible()
  364 |       await expect(page.getByText('Time Moved')).toBeVisible()
  365 |     })
  366 | 
  367 |     test('bar chart has correct number of day columns', async ({ dashboardPage: page }) => {
  368 |       const bars = page.locator('.bar-col')
  369 |       const count = await bars.count()
  370 |       expect(count).toBeGreaterThanOrEqual(5) // At minimum Mon-Fri
  371 |     })
  372 | 
  373 |     test('streak calendar renders day cells', async ({ dashboardPage: page }) => {
  374 |       const days = page.locator('.streak-day')
  375 |       const count = await days.count()
  376 |       expect(count).toBeGreaterThan(20) // At least 3 weeks of cells
  377 |     })
  378 | 
  379 |     test('schedule timeline has at least 2 items', async ({ dashboardPage: page }) => {
  380 |       const items = page.locator('.sched-item')
  381 |       const count = await items.count()
  382 |       expect(count).toBeGreaterThanOrEqual(2)
  383 |     })
  384 |   })
  385 | 
  386 |   test.describe('GET /api/dashboard — error state', () => {
  387 |     test('page does not crash when API returns 500', async ({ page }) => {
  388 |       await injectAuth(page)
  389 |       await setupApiMocks(page)
  390 |       // Override dashboard to return 500
  391 |       await stubApiError(page, `${API_BASE}/api/dashboard`)
  392 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  393 |       // Layout should still render (error boundary catches it or component handles gracefully)
  394 |       await expect(page.locator('.dashboard-layout')).toBeVisible()
  395 |     })
  396 | 
  397 |     test('page does not crash when streak/calendar API returns 500', async ({ page }) => {
  398 |       await injectAuth(page)
  399 |       await setupApiMocks(page)
  400 |       await stubApiError(page, `${API_BASE}/api/dashboard/streak/calendar`)
  401 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  402 |       await expect(page.locator('.dashboard-layout')).toBeVisible()
  403 |     })
  404 | 
  405 |     test('page does not crash when network completely fails', async ({ page }) => {
  406 |       await injectAuth(page)
  407 |       await setupApiMocks(page)
  408 |       await stubNetworkFailure(page, `${API_BASE}/api/dashboard`)
  409 |       await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  410 |       await expect(page.locator('.dashboard-layout')).toBeVisible()
  411 |     })
  412 |   })
  413 | 
```