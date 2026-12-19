import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173';
const EMAIL = process.env.E2E_TEST_EMAIL || '';
const PASSWORD = process.env.E2E_TEST_PASSWORD || '';

// Real login helper
async function realLogin(page: any) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"], input[name="email"], input[placeholder*="email" i]', EMAIL);
  await page.fill('input[type="password"], input[name="password"], input[placeholder*="password" i]', PASSWORD);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL((url: URL) => !url.pathname.includes('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
}

test.use({ baseURL: BASE_URL });

test.describe('Sprint 4: Camera Privacy & Skip Readiness E2E Tests', () => {
  test.skip(!EMAIL || !PASSWORD, 'Requires E2E_TEST_EMAIL and E2E_TEST_PASSWORD for live Supabase login');
  test('camera status toggle, offline overlay, and skip readiness count persistence', async ({ page }) => {
    // 1. Setup window dialog handler to auto-accept the "Always skip" confirm dialog
    let dialogTriggered = false;
    page.on('dialog', async (dialog) => {
      dialogTriggered = true;
      console.log('💬 Dialog detected:', dialog.message());
      expect(dialog.message()).toContain('Always skip the posture camera check');
      await dialog.accept();
    });

    // 2. Log in
    await realLogin(page);
    console.log('✅ Logged in successfully');

    // ── STEP 1: Verify Camera Toggle and Paused Overlay ──
    const bruggerId = '23f1a197-156b-41ef-b907-b03358a10667';
    await page.goto(`${BASE_URL}/exercise/${bruggerId}/start`);
    await page.waitForLoadState('networkidle');

    // Click "Begin Session" to open readiness check
    await page.locator('[data-testid="idle-begin-btn"]').first().click();
    await page.waitForTimeout(1000);

    // Click "Skip Check" to enter playing phase
    await page.locator('[data-testid="readiness-skip-btn"]').first().click();
    await page.waitForTimeout(1500);

    // Verify playing phase posture camera active status pill
    const statusPill = page.locator('[data-testid="camera-status-pill"]').first();
    await expect(statusPill).toBeVisible();
    await expect(statusPill).toContainText('Camera on');

    // Click camera disable button
    const toggleBtn = page.locator('[data-testid="camera-toggle-btn"]').first();
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();
    await page.waitForTimeout(1000);

    // Verify status pill changes and paused overlay appears
    await expect(statusPill).toContainText('Camera off');
    const pausedOverlay = page.locator('[data-testid="camera-paused-overlay"]').first();
    await expect(pausedOverlay).toBeVisible();
    console.log('✅ Camera off overlay verified successfully');

    // Click camera enable button again
    await toggleBtn.click();
    await page.waitForTimeout(1000);

    // Verify status pill reverts and paused overlay is hidden
    await expect(statusPill).toContainText('Camera on');
    await expect(pausedOverlay).not.toBeVisible();
    console.log('✅ Camera toggle cycle verified successfully');

    // ── STEP 2: Skip readiness counters test ──
    // Clear skip counter from localStorage first to ensure clean state
    await page.evaluate(() => localStorage.setItem('consecutive_skips', '0'));

    // Skip #1: go back to details page and start again
    await page.goto(`${BASE_URL}/exercise/${bruggerId}/start`);
    await page.waitForLoadState('networkidle');
    await page.locator('[data-testid="idle-begin-btn"]').first().click();
    await page.waitForTimeout(1000);

    // Click Skip check button
    await page.locator('[data-testid="readiness-skip-btn"]').first().click();
    await page.waitForTimeout(1500);

    // Verify skip count updated to 1
    const skipCount1 = await page.evaluate(() => localStorage.getItem('consecutive_skips'));
    console.log('Skip Count after 1st skip:', skipCount1);
    expect(skipCount1).toBe('1');

    // Skip #2: repeat start and skip
    await page.goto(`${BASE_URL}/exercise/${bruggerId}/start`);
    await page.waitForLoadState('networkidle');
    await page.locator('[data-testid="idle-begin-btn"]').first().click();
    await page.waitForTimeout(1000);

    // Click Skip check button -> triggers confirm dialog
    await page.locator('[data-testid="readiness-skip-btn"]').first().click();
    await page.waitForTimeout(1500);

    // Verify skip count updated to 2 and dialog was accepted
    const skipCount2 = await page.evaluate(() => localStorage.getItem('consecutive_skips'));
    console.log('Skip Count after 2nd skip:', skipCount2);
    expect(skipCount2).toBe('2');
    expect(dialogTriggered).toBe(true);
    console.log('✅ Ask always skip confirmation dialog triggered and accepted successfully');
  });
});
