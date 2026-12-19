// e2e/settings/appearance.page.spec.ts
// E2E test suite to verify theme, text size, compact layout, animations, and high contrast options.

import { expect, Page } from '@playwright/test'
import { test, injectAuth, setupApiMocks, MOCK_USER, MOCK_DASHBOARD, MOCK_CALENDAR } from '../fixtures/auth.fixture'

const API_BASE = 'http://localhost:5001'

const MOCK_SETTINGS = {
  profile: {
    first_name: 'Alex',
    last_name: 'Kim',
    display_name: 'Alex Kim',
    email: 'alex@micromove.io'
  },
  settings: {
    break_duration_sec: 90,
    theme: 'dark',
    accent_color: '#C8F135',
    font_size: 'medium',
    compact_layout: false,
    animations: true,
    preferences: {
      font_size: 14,
      daily_target: 9
    }
  },
  appearance: {
    theme: 'dark',
    accent: '#C8F135',
    font_size: 14,
    compact_layout: false,
    animations: true
  },
  accessibility: {
    reduce_motion: false,
    high_contrast: false
  }
}

// Helper to setup mock settings endpoints
async function setupSettingsMocks(page: Page) {
  const ok = (data: unknown) => ({
    success: true,
    data,
    message: 'ok',
    timestamp: new Date().toISOString(),
  })

  // Auth & Dashboard overrides
  await page.route('**/api/auth/me', route =>
    route.fulfill({ json: ok({ profile: MOCK_USER, settings: null }) })
  )

  await page.route('**/api/dashboard', route =>
    route.fulfill({ json: ok(MOCK_DASHBOARD) })
  )

  await page.route('**/api/dashboard/streak/calendar', route =>
    route.fulfill({ json: ok(MOCK_CALENDAR) })
  )

  // Get Settings
  await page.route('**/api/settings', route =>
    route.fulfill({ json: ok(MOCK_SETTINGS) })
  )

  // Patch Settings Appearance
  await page.route('**/api/settings/appearance', route =>
    route.fulfill({ json: ok({ updated: true }) })
  )

  // Patch Settings Accessibility
  await page.route('**/api/settings/accessibility', route =>
    route.fulfill({ json: ok({ updated: true }) })
  )

  // Get Notifications (fetched by Topbar in AppLayout)
  await page.route('**/api/notifications', route =>
    route.fulfill({ json: ok({ notifications: [], unreadCount: 0 }) })
  )
}

test.describe('Appearance Settings & Accessibility Integrations', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuth(page)
    await setupApiMocks(page)
    await setupSettingsMocks(page)
    await page.goto('/settings', { waitUntil: 'networkidle' })
    await page.waitForTimeout(300)
  })

  // Helper to click Save Changes and wait for state propagation
  async function saveChanges(page: Page) {
    // Dismiss break alert toast if visible so it doesn't intercept SaveActionDock clicks
    const dismissBtn = page.getByRole('button', { name: 'Dismiss notification' })
    if (await dismissBtn.isVisible().catch(() => false)) {
      await dismissBtn.click()
    }
    const saveBtn = page.getByRole('button', { name: /Save Changes/i }).first()
    await saveBtn.waitFor({ state: 'visible', timeout: 5000 })
    await saveBtn.click({ force: true })
    await page.waitForTimeout(600)
  }

  test('visual preferences section is visible', async ({ page }) => {
    // Navigate or click to Appearance section/tab directly
    await page.locator('.settings-nav button').filter({ hasText: /Appearance/i }).click()
    await expect(page.getByText('Visual preferences')).toBeVisible()
  })

  test('theme selection - light mode toggles light-theme class', async ({ page }) => {
    await page.locator('.settings-nav button').filter({ hasText: /Appearance/i }).click()

    // Select Light theme card
    const lightCard = page.locator('.theme-card').filter({ hasText: 'Light' }).first()
    await expect(lightCard).toBeVisible()
    await lightCard.click({ force: true })

    // Save changes to apply theme classes
    await saveChanges(page)

    // Verify html element has light-theme class applied
    const hasClass = await page.evaluate(() => document.documentElement.classList.contains('light-theme'))
    expect(hasClass).toBe(true)
  })

  test('theme selection - dark mode toggles dark-theme class', async ({ page }) => {
    await page.locator('.settings-nav button').filter({ hasText: /Appearance/i }).click()

    const darkCard = page.locator('.theme-card').filter({ hasText: 'Dark' }).first()
    await darkCard.click({ force: true })

    await saveChanges(page)

    const hasClass = await page.evaluate(() => document.documentElement.classList.contains('dark-theme'))
    expect(hasClass).toBe(true)
  })

  test('text size & density - compact layout toggles compact-mode class', async ({ page }) => {
    await page.locator('.settings-nav button').filter({ hasText: /Appearance/i }).click()

    // Click the custom toggle switch slider (span.tog-sl) instead of the hidden input
    const compactRow = page.locator('.srow').filter({ hasText: 'Compact layout' })
    await compactRow.locator('label').first().click()

    await saveChanges(page)

    const hasClass = await page.evaluate(() => document.documentElement.classList.contains('compact-mode'))
    expect(hasClass).toBe(true)
  })

  test('text size & density - animations toggle applies reduce-motion when unchecked', async ({ page }) => {
    await page.locator('.settings-nav button').filter({ hasText: /Appearance/i }).click()

    const animRow = page.locator('.srow').filter({ hasText: 'Animations & transitions' })
    await animRow.locator('label').first().click()

    await saveChanges(page)

    const hasClass = await page.evaluate(() => document.documentElement.classList.contains('reduce-motion'))
    expect(hasClass).toBe(true)
  })

  test('accessibility section - reduce motion toggles reduce-motion class', async ({ page }) => {
    await page.locator('.settings-nav button').filter({ hasText: /Accessibility/i }).click()

    const motionRow = page.locator('.srow').filter({ hasText: 'Reduce motion' })
    await motionRow.locator('label').first().click()

    await saveChanges(page)

    const hasClass = await page.evaluate(() => document.documentElement.classList.contains('reduce-motion'))
    expect(hasClass).toBe(true)
  })

  test('accessibility section - high contrast toggles high-contrast-mode class', async ({ page }) => {
    await page.locator('.settings-nav button').filter({ hasText: /Accessibility/i }).click()

    const contrastRow = page.locator('.srow').filter({ hasText: 'High contrast mode' })
    await contrastRow.locator('label').first().click()

    await saveChanges(page)

    const hasClass = await page.evaluate(() => document.documentElement.classList.contains('high-contrast-mode'))
    expect(hasClass).toBe(true)
  })
})
