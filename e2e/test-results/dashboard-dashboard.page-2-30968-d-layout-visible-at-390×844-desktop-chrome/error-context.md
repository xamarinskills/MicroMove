# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/dashboard.page.spec.ts >> 2. Layout & Responsiveness >> mobile: dashboard layout visible at 390×844
- Location: e2e/dashboard/dashboard.page.spec.ts:154:3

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
    2 × waiting for" http://localhost:5173/login" navigation to finish...
      - navigated to "http://localhost:5173/login"

```

# Test source

```ts
  59  | 
  60  |   test('LiveBreakBanner is visible', async ({ dashboardPage: page }) => {
  61  |     await expect(page.locator('.live-card')).toBeVisible()
  62  |     await expect(page.getByText('Next Break In')).toBeVisible()
  63  |   })
  64  | 
  65  |   test('WeeklyChart is visible', async ({ dashboardPage: page }) => {
  66  |     await expect(page.getByText('Weekly Breaks Completed')).toBeVisible()
  67  |     await expect(page.locator('.bar-chart')).toBeVisible()
  68  |   })
  69  | 
  70  |   test('PainChart is visible', async ({ dashboardPage: page }) => {
  71  |     await expect(page.getByText('Pain Reduction Over Time')).toBeVisible()
  72  |     await expect(page.locator('.pain-svg')).toBeVisible()
  73  |   })
  74  | 
  75  |   test('HealthScoreRing is visible', async ({ dashboardPage: page }) => {
  76  |     await expect(page.getByText('Health Score')).toBeVisible()
  77  |     await expect(page.locator('.score-ring-wrap')).toBeVisible()
  78  |   })
  79  | 
  80  |   test('StreakCalendar is visible', async ({ dashboardPage: page }) => {
  81  |     await expect(page.locator('.streak-calendar')).toBeVisible()
  82  |   })
  83  | 
  84  |   test("TodaySchedule section renders timeline", async ({ dashboardPage: page }) => {
  85  |     await expect(page.getByText("Today's Schedule")).toBeVisible()
  86  |     await expect(page.locator('.schedule-timeline')).toBeVisible()
  87  |   })
  88  | 
  89  |   test('ActivityLog is visible', async ({ dashboardPage: page }) => {
  90  |     await expect(page.getByText('Recent Activity')).toBeVisible()
  91  |     await expect(page.locator('.log-list')).toBeVisible()
  92  |   })
  93  | 
  94  |   test('PainTracker is visible', async ({ dashboardPage: page }) => {
  95  |     await expect(page.getByText('Pain Tracker')).toBeVisible()
  96  |     await expect(page.locator('.pain-tracker-list')).toBeVisible()
  97  |   })
  98  | 
  99  |   test('no console errors on page load', async ({ page }) => {
  100 |     const getErrors = collectConsoleErrors(page)
  101 |     await injectAuth(page)
  102 |     await setupApiMocks(page)
  103 |     await page.goto('/dashboard', { waitUntil: 'networkidle' })
  104 |     // Filter out known non-critical warnings (e.g. MSW unhandled-request)
  105 |     const errors = getErrors().filter(e =>
  106 |       !e.includes('MSW') &&
  107 |       !e.includes('favicon') &&
  108 |       !e.includes('realtime')
  109 |     )
  110 |     expect(errors).toHaveLength(0)
  111 |   })
  112 | 
  113 |   test('no failed API requests on page load', async ({ page }) => {
  114 |     const getFailed = collectFailedRequests(page)
  115 |     await injectAuth(page)
  116 |     await setupApiMocks(page)
  117 |     await page.goto('/dashboard', { waitUntil: 'networkidle' })
  118 |     const failed = getFailed()
  119 |     expect(failed).toHaveLength(0)
  120 |   })
  121 | })
  122 | 
  123 | // ─────────────────────────────────────────────────────────────────────────────
  124 | // SECTION 2 — Layout & Responsiveness
  125 | // ─────────────────────────────────────────────────────────────────────────────
  126 | 
  127 | test.describe('2. Layout & Responsiveness', () => {
  128 |   test('desktop: no horizontal overflow on body', async ({ dashboardPage: page }) => {
  129 |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
  130 |     const windowWidth = await page.evaluate(() => window.innerWidth)
  131 |     expect(bodyWidth).toBeLessThanOrEqual(windowWidth + 2) // 2px tolerance for scrollbars
  132 |   })
  133 | 
  134 |   test('desktop: sidebar and main content are side-by-side', async ({ dashboardPage: page }) => {
  135 |     const sidebar = await page.locator('aside.sidebar').boundingBox()
  136 |     const main = await page.locator('.dash-main').boundingBox()
  137 |     expect(sidebar).not.toBeNull()
  138 |     expect(main).not.toBeNull()
  139 |     // Sidebar should be to the LEFT of main content
  140 |     expect(sidebar!.x).toBeLessThan(main!.x)
  141 |   })
  142 | 
  143 |   test('tablet: dashboard layout visible at 768×1024', async ({ page }) => {
  144 |     await page.setViewportSize({ width: 768, height: 1024 })
  145 |     await injectAuth(page)
  146 |     await setupApiMocks(page)
  147 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  148 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
  149 |     // Check no horizontal overflow
  150 |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
  151 |     expect(bodyWidth).toBeLessThanOrEqual(770)
  152 |   })
  153 | 
  154 |   test('mobile: dashboard layout visible at 390×844', async ({ page }) => {
  155 |     await page.setViewportSize({ width: 390, height: 844 })
  156 |     await injectAuth(page)
  157 |     await setupApiMocks(page)
  158 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
> 159 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
      |                                                     ^ Error: expect(locator).toBeVisible() failed
  160 |   })
  161 | 
  162 |   test('Start Break Now button is always visible in topbar', async ({ dashboardPage: page }) => {
  163 |     const btn = page.getByRole('button', { name: /Start Break Now/i })
  164 |     await expect(btn).toBeVisible()
  165 |     const box = await btn.boundingBox()
  166 |     expect(box).not.toBeNull()
  167 |     // Must not be clipped off-screen
  168 |     expect(box!.x).toBeGreaterThanOrEqual(0)
  169 |   })
  170 | 
  171 |   test('Export Report button is visible in topbar', async ({ dashboardPage: page }) => {
  172 |     await expect(page.getByRole('button', { name: /Export Report/i })).toBeVisible()
  173 |   })
  174 | 
  175 |   test('notification bell with badge is visible', async ({ dashboardPage: page }) => {
  176 |     await expect(page.locator('.tb-notif')).toBeVisible()
  177 |     await expect(page.locator('.tb-notif-badge')).toBeVisible()
  178 |   })
  179 | })
  180 | 
  181 | // ─────────────────────────────────────────────────────────────────────────────
  182 | // SECTION 3 — Core UI Interactions
  183 | // ─────────────────────────────────────────────────────────────────────────────
  184 | 
  185 | test.describe('3. Core UI Interactions', () => {
  186 |   test.describe('WeeklyChart tabs', () => {
  187 |     test('W tab is active by default', async ({ dashboardPage: page }) => {
  188 |       const wTab = page.getByRole('button', { name: 'W' })
  189 |       await expect(wTab).toHaveClass(/active/)
  190 |     })
  191 | 
  192 |     test('clicking M tab makes it active', async ({ dashboardPage: page }) => {
  193 |       await page.getByRole('button', { name: 'M' }).click()
  194 |       await expect(page.getByRole('button', { name: 'M' })).toHaveClass(/active/)
  195 |       await expect(page.getByRole('button', { name: 'W' })).not.toHaveClass(/active/)
  196 |     })
  197 | 
  198 |     test('clicking 3M tab makes it active', async ({ dashboardPage: page }) => {
  199 |       await page.getByRole('button', { name: '3M' }).click()
  200 |       await expect(page.getByRole('button', { name: '3M' })).toHaveClass(/active/)
  201 |     })
  202 | 
  203 |     test('tabs are clickable without page crash', async ({ dashboardPage: page }) => {
  204 |       const tabs = ['W', 'M', '3M']
  205 |       for (const t of tabs) {
  206 |         await page.getByRole('button', { name: t }).first().click()
  207 |         // No error boundary should appear
  208 |         await expect(page.locator('.dashboard-layout')).toBeVisible()
  209 |       }
  210 |     })
  211 |   })
  212 | 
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
```