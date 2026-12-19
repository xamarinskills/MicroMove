import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173';
const EMAIL = process.env.E2E_TEST_EMAIL || '';
const PASSWORD = process.env.E2E_TEST_PASSWORD || '';

// Real login using the /login page with actual credentials
async function realLogin(page: any) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"], input[name="email"], input[placeholder*="email" i]', EMAIL);
  await page.fill('input[type="password"], input[name="password"], input[placeholder*="password" i]', PASSWORD);
  await page.locator('button[type="submit"]').first().click();
  // Wait for redirect away from login page
  await page.waitForURL((url: URL) => !url.pathname.includes('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
}

test.use({ baseURL: BASE_URL });

test.describe('Settings – Exercise Preferences (Real API)', () => {
  test.skip(!EMAIL || !PASSWORD, 'Requires E2E_TEST_EMAIL and E2E_TEST_PASSWORD for live Supabase login');
  test('saves all exercise preference fields and persists after page refresh', async ({ page }) => {
    // ── Login ──
    await realLogin(page);
    console.log('✅ Logged in — current URL:', page.url());

    // ── Navigate to Settings ──
    await page.goto(`${BASE_URL}/settings`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // ── Click Exercise Preferences tab ──
    const exerciseTab = page.locator('button, a, [role="button"]').filter({ hasText: /exercise pref/i });
    await exerciseTab.first().click();
    await page.waitForTimeout(1200);

    // ── Screenshot: initial state ──
    await page.screenshot({ path: 'test-results/01_exercise_before.png', fullPage: true });
    console.log('📸 Initial state captured');

    // Read initial active states
    const backCoreBtn = page.locator('button.psel').filter({ hasText: /back.*core/i }).first();
    const advancedBtn = page.locator('button.psel').filter({ hasText: /advanced/i }).first();
    const lowerBackBtn = page.locator('button.psel').filter({ hasText: /lower back/i }).first();

    const initBackCore = await backCoreBtn.evaluate((el: Element) => el.classList.contains('active'));
    const initAdvanced = await advancedBtn.evaluate((el: Element) => el.classList.contains('active'));
    const initLowerBack = await lowerBackBtn.evaluate((el: Element) => el.classList.contains('active'));

    console.log(`Initial states — Back & Core: ${initBackCore}, Advanced: ${initAdvanced}, Lower Back: ${initLowerBack}`);

    // ── Make changes ──
    await backCoreBtn.click();
    await advancedBtn.click();
    await lowerBackBtn.click();
    await page.waitForTimeout(400);

    // ── Verify UI updated ──
    const afterBackCore = await backCoreBtn.evaluate((el: Element) => el.classList.contains('active'));
    const afterAdvanced = await advancedBtn.evaluate((el: Element) => el.classList.contains('active'));
    const afterLowerBack = await lowerBackBtn.evaluate((el: Element) => el.classList.contains('active'));
    console.log(`After click — Back & Core: ${afterBackCore}, Advanced: ${afterAdvanced}, Lower Back: ${afterLowerBack}`);
    expect(afterBackCore).toBe(!initBackCore);
    expect(afterAdvanced).toBe(!initAdvanced);
    expect(afterLowerBack).toBe(!initLowerBack);
    console.log('✅ UI state toggles correctly');

    // ── Intercept API PATCH — must be set up BEFORE the click ──
    const patchPromise = page.waitForResponse(
      (res: any) => res.url().includes('/api/settings/exercise-preferences') && res.request().method() === 'PATCH',
      { timeout: 15000 }
    );

    // ── Click the floating Save Changes bar (always visible when dirty) ──
    // Use the .save-btn in the floating save bar, not the topbar button
    const saveBtn = page.getByRole('button', { name: /Save Changes/i }).first();
    await saveBtn.waitFor({ state: 'visible', timeout: 5000 });
    await saveBtn.click();
    console.log('🔘 Floating Save Changes bar clicked');

    // ── Check API response ──
    const response = await patchPromise;
    const status = response.status();
    let body: any;
    try { body = await response.json(); } catch { body = { raw: 'non-JSON response' }; }

    console.log(`\n📡 PATCH /api/settings/exercise-preferences`);
    console.log(`   Status : ${status}`);
    console.log(`   Body   : ${JSON.stringify(body, null, 2)}`);

    // Screenshot after save
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-results/02_exercise_after_save.png', fullPage: true });

    // ── Assert 200 ──
    expect(status, `Expected 200 but got ${status}. Body: ${JSON.stringify(body)}`).toBe(200);
    console.log('✅ Save API returned 200');

    // ── Hard Refresh — check persistence ──
    await page.goto(`${BASE_URL}/settings`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // Re-click Exercise Preferences
    await page.locator('button, a, [role="button"]').filter({ hasText: /exercise pref/i }).first().click();
    await page.waitForTimeout(1200);

    await page.screenshot({ path: 'test-results/03_exercise_after_refresh.png', fullPage: true });
    console.log('📸 After-refresh screenshot taken');

    // Re-read states
    const refreshBackCore = await page.locator('button.psel').filter({ hasText: /back.*core/i }).first().evaluate((el: Element) => el.classList.contains('active'));
    const refreshAdvanced = await page.locator('button.psel').filter({ hasText: /advanced/i }).first().evaluate((el: Element) => el.classList.contains('active'));
    const refreshLowerBack = await page.locator('button.psel').filter({ hasText: /lower back/i }).first().evaluate((el: Element) => el.classList.contains('active'));

    console.log(`\n🔍 Persistence after refresh:`);
    console.log(`   Back & Core  : ${refreshBackCore} (expected: ${!initBackCore})`);
    console.log(`   Advanced     : ${refreshAdvanced} (expected: ${!initAdvanced})`);
    console.log(`   Lower Back   : ${refreshLowerBack} (expected: ${!initLowerBack})`);

    expect(refreshBackCore).toBe(!initBackCore);
    expect(refreshAdvanced).toBe(!initAdvanced);
    expect(refreshLowerBack).toBe(!initLowerBack);

    console.log('\n✅ ALL PERSISTENCE CHECKS PASSED — Exercise Preferences working end-to-end');
  });
});
