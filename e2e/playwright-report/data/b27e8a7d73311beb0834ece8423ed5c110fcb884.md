# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/dashboard.page.spec.ts >> 1. Page Load >> no console errors on page load
- Location: e2e/dashboard/dashboard.page.spec.ts:99:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "http://localhost:5173/dashboard", waiting until "networkidle"

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic [ref=e4]:
    - link "Micro Move" [ref=e5]:
      - /url: /
      - text: Micro
      - generic [ref=e7]: Move
    - generic [ref=e8]:
      - generic [ref=e9]: 🔥 Welcome back
      - heading "Your streak is waiting for you." [level=1] [ref=e10]:
        - text: Your streak is
        - text: waiting for you.
      - paragraph [ref=e11]: Every break adds up. Sign back in and keep building the habit that changes everything.
      - generic [ref=e12]:
        - generic [ref=e13]:
          - generic [ref=e14]: Alex Kim's Streak
          - generic [ref=e15]: 🏆 Top 3%
        - generic [ref=e16]: "14"
        - generic [ref=e17]: consecutive days · 267 breaks total
        - generic [ref=e18]:
          - generic [ref=e19]: M
          - generic [ref=e20]: T
          - generic [ref=e21]: W
          - generic [ref=e22]: T
          - generic [ref=e23]: F
          - generic [ref=e24]: S
          - generic [ref=e25]: S
      - generic [ref=e26]:
        - generic [ref=e27]:
          - generic [ref=e28]: 🏅
          - generic [ref=e29]:
            - generic [ref=e30]: Fortnight Force badge unlocked
            - generic [ref=e31]: 14-day streak achieved
          - generic [ref=e32]: Today
        - generic [ref=e33]:
          - generic [ref=e34]: 🧘
          - generic [ref=e35]:
            - generic [ref=e36]: Seated Cat-Cow completed
            - generic [ref=e37]: 60 sec · Back & Core
          - generic [ref=e38]: 9:47 AM
  - generic [ref=e40]:
    - generic [ref=e41]:
      - heading "Sign in" [level=2] [ref=e42]
      - paragraph [ref=e43]:
        - text: New to MicroMove?
        - link "Create a free account →" [ref=e44] [cursor=pointer]:
          - /url: /signup
    - generic [ref=e45]:
      - button "Google" [ref=e46]:
        - img [ref=e47]
        - text: Google
      - button "Apple" [ref=e52]:
        - img [ref=e53]
        - text: Apple
      - button "Microsoft" [ref=e55]:
        - img [ref=e56]
        - text: Microsoft
    - generic [ref=e61]:
      - generic [ref=e62]:
        - generic [ref=e63]: Email address
        - textbox "Email address" [active] [ref=e65]:
          - /placeholder: alex@company.com
      - generic [ref=e66]:
        - generic [ref=e67]:
          - text: Password
          - link "Forgot password?" [ref=e68] [cursor=pointer]:
            - /url: /auth/forgot-password
        - generic [ref=e69]:
          - textbox "Password Forgot password?" [ref=e70]:
            - /placeholder: Your password
          - button "Show password" [ref=e71]: 👁
      - generic [ref=e72]:
        - checkbox "Keep me signed in for 30 days" [ref=e73]
        - generic [ref=e74]: Keep me signed in for 30 days
      - button "Sign In →" [ref=e75] [cursor=pointer]
    - generic [ref=e76]:
      - text: Forgot your email?
      - link "Contact support" [ref=e77] [cursor=pointer]:
        - /url: /login
```

# Test source

```ts
  3   | // Dashboard Page — Complete Regression Test Suite
  4   | //
  5   | // Coverage:
  6   | //  1. Page Load
  7   | //  2. Layout & Responsiveness (desktop / tablet / mobile)
  8   | //  3. Core UI Interactions (buttons, tabs, navigation)
  9   | //  4. Auth States (unauthenticated, authenticated, plan gating)
  10  | //  5. API Data Regression (shapes, empty, error, unauthorized)
  11  | //  6. CRUD/Mutations (session start, session complete, pain score)
  12  | //  7. Edge Cases (empty data, slow API, API failure, rapid clicks)
  13  | //  8. Accessibility Smoke Tests
  14  | //  9. Visual Regression Screenshots
  15  | // ─────────────────────────────────────────────────────────────────────────────
  16  | 
  17  | import { expect, Page } from '@playwright/test'
  18  | import { test, setupApiMocks, injectAuth, MOCK_DASHBOARD, MOCK_CALENDAR, MOCK_USER } from '../fixtures/auth.fixture'
  19  | import {
  20  |   stubApiError,
  21  |   stubApiUnauthorized,
  22  |   stubNetworkFailure,
  23  |   stubSlowApi,
  24  |   collectConsoleErrors,
  25  |   collectFailedRequests,
  26  |   waitForDashboardReady,
  27  | } from '../helpers/api-matchers'
  28  | 
  29  | const API_BASE = 'http://localhost:5001'
  30  | 
  31  | // ─────────────────────────────────────────────────────────────────────────────
  32  | // SECTION 1 — Page Load
  33  | // ─────────────────────────────────────────────────────────────────────────────
  34  | 
  35  | test.describe('1. Page Load', () => {
  36  |   test('dashboard renders the main layout wrapper', async ({ dashboardPage: page }) => {
  37  |     await expect(page.locator('.dashboard-layout')).toBeVisible()
  38  |   })
  39  | 
  40  |   test('page title heading is visible', async ({ dashboardPage: page }) => {
  41  |     // Topbar always shows the greeting heading
  42  |     await expect(page.locator('.topbar h1')).toBeVisible()
  43  |   })
  44  | 
  45  |   test('sidebar is rendered with navigation links', async ({ dashboardPage: page }) => {
  46  |     const sidebar = page.locator('aside.sidebar')
  47  |     await expect(sidebar).toBeVisible()
  48  |     await expect(sidebar.getByText('Dashboard')).toBeVisible()
  49  |     await expect(sidebar.getByText('Exercise Library')).toBeVisible()
  50  |     await expect(sidebar.getByText('Schedule')).toBeVisible()
  51  |     await expect(sidebar.getByText('Progress')).toBeVisible()
  52  |     await expect(sidebar.getByText('Badges')).toBeVisible()
  53  |   })
  54  | 
  55  |   test('KPI cards row renders 4 stat cards', async ({ dashboardPage: page }) => {
  56  |     const cards = page.locator('.kpi-card')
  57  |     await expect(cards).toHaveCount(4)
  58  |   })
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
> 103 |     await page.goto('/dashboard', { waitUntil: 'networkidle' })
      |                ^ Error: page.goto: Test timeout of 30000ms exceeded.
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
  159 |     await expect(page.locator('.dashboard-layout')).toBeVisible()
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
```