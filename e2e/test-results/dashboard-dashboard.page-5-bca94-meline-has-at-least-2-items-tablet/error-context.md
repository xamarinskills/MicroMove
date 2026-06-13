# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/dashboard.page.spec.ts >> 5. API Data Regression >> GET /api/dashboard — success shape >> schedule timeline has at least 2 items
- Location: e2e/dashboard/dashboard.page.spec.ts:379:5

# Error details

```
TimeoutError: page.waitForSelector: Timeout 15000ms exceeded.
Call log:
  - waiting for locator('.dashboard-layout') to be visible
    2 × waiting for" http://localhost:5173/login" navigation to finish...
      - navigated to "http://localhost:5173/login"
    - waiting for navigation to finish...
    2 × navigated to "http://localhost:5173/login"
      - waiting for" http://localhost:5173/login" navigation to finish...
    - navigated to "http://localhost:5173/login"

```

# Test source

```ts
  106 |   })
  107 | 
  108 |   const fail = (message: string, code: string, status: number) => ({
  109 |     success: false,
  110 |     message,
  111 |     error: { code, details: null },
  112 |     timestamp: new Date().toISOString(),
  113 |   })
  114 | 
  115 |   await page.route(`${API_BASE}/api/auth/me`, route =>
  116 |     route.fulfill({ json: ok(MOCK_USER) })
  117 |   )
  118 | 
  119 |   await page.route(`${API_BASE}/api/dashboard`, route =>
  120 |     route.fulfill({ json: ok(MOCK_DASHBOARD) })
  121 |   )
  122 | 
  123 |   await page.route(`${API_BASE}/api/dashboard/streak/calendar`, route =>
  124 |     route.fulfill({ json: ok(MOCK_CALENDAR) })
  125 |   )
  126 | 
  127 |   await page.route(`${API_BASE}/api/dashboard/realtime-config`, route =>
  128 |     route.fulfill({ json: ok(MOCK_RT_CONFIG) })
  129 |   )
  130 | 
  131 |   await page.route(`${API_BASE}/api/dashboard/sessions/*/start`, route =>
  132 |     route.fulfill({ json: ok({ started: true }) })
  133 |   )
  134 | 
  135 |   await page.route(`${API_BASE}/api/dashboard/sessions/*/complete`, route =>
  136 |     route.fulfill({ json: ok({ completed: true }) })
  137 |   )
  138 | 
  139 |   await page.route(`${API_BASE}/api/dashboard/pain-score`, route =>
  140 |     route.fulfill({ json: ok({ logged: true }) })
  141 |   )
  142 | 
  143 |   // Block any Supabase WebSocket connections
  144 |   await page.route('**/realtime/v1/**', route => route.abort())
  145 | }
  146 | 
  147 | // ---------------------------------------------------------------------------
  148 | // Auth injection helper — plants fake session in localStorage
  149 | // so ProtectedRoute lets the user through
  150 | // ---------------------------------------------------------------------------
  151 | 
  152 | export async function injectAuth(page: Page) {
  153 |   await page.addInitScript((user) => {
  154 |     // Plant in Zustand-persisted store shape (Zustand uses "zustand" key by default)
  155 |     // and also seed the auth store directly via sessionStorage key
  156 |     const authStore = {
  157 |       state: {
  158 |         user,
  159 |         isAuthenticated: true,
  160 |         isLoading: false,
  161 |       },
  162 |       version: 0,
  163 |     }
  164 |     localStorage.setItem('micromove-auth-store', JSON.stringify(authStore))
  165 | 
  166 |     // Fake Supabase session so supabase.auth.getSession() returns a valid token
  167 |     const fakeSession = {
  168 |       access_token: 'mock-access-token-for-testing',
  169 |       refresh_token: 'mock-refresh-token',
  170 |       expires_in: 3600,
  171 |       expires_at: Math.floor(Date.now() / 1000) + 3600,
  172 |       token_type: 'bearer',
  173 |       user: {
  174 |         id: user.id,
  175 |         email: user.email,
  176 |         user_metadata: { full_name: user.display_name },
  177 |         role: 'authenticated',
  178 |         aud: 'authenticated',
  179 |       },
  180 |     }
  181 |     localStorage.setItem('micromove-auth', JSON.stringify({
  182 |       currentSession: fakeSession,
  183 |       expiresAt: fakeSession.expires_at,
  184 |     }))
  185 |   }, MOCK_USER)
  186 | }
  187 | 
  188 | // ---------------------------------------------------------------------------
  189 | // Extended Playwright fixture type
  190 | // ---------------------------------------------------------------------------
  191 | 
  192 | type DashboardFixtures = {
  193 |   dashboardPage: Page
  194 |   unauthPage: Page
  195 | }
  196 | 
  197 | export const test = base.extend<DashboardFixtures>({
  198 |   /**
  199 |    * dashboardPage — opens /dashboard with auth + API mocks active.
  200 |    */
  201 |   dashboardPage: async ({ page }, use) => {
  202 |     await injectAuth(page)
  203 |     await setupApiMocks(page)
  204 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  205 |     // Wait for a sentinel element that confirms the dashboard rendered
> 206 |     await page.waitForSelector('.dashboard-layout', { timeout: 15_000 })
      |                ^ TimeoutError: page.waitForSelector: Timeout 15000ms exceeded.
  207 |     await use(page)
  208 |   },
  209 | 
  210 |   /**
  211 |    * unauthPage — opens the page WITHOUT any auth session.
  212 |    */
  213 |   unauthPage: async ({ page }, use) => {
  214 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  215 |     await use(page)
  216 |   },
  217 | })
  218 | 
  219 | export { expect }
  220 | 
```