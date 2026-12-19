import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173';
const EMAIL = process.env.E2E_TEST_EMAIL || '';
const PASSWORD = process.env.E2E_TEST_PASSWORD || '';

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

test.describe('Settings – Integrations & DND Auto-Pause', () => {
  test.skip(!EMAIL || !PASSWORD, 'Requires E2E_TEST_EMAIL and E2E_TEST_PASSWORD for live Supabase login');
  test('displays placeholders for coming-soon tools and triggers test auto-pause successfully', async ({ page }) => {
    let isConnected = false;

    // Mock/Intercept settings calls to simulate connection state
    await page.route('**/api/settings', async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      if (isConnected && json.data) {
        json.data.integrations = {
          connections: ['calendar'],
          googleEmail: 'developer-test@micromove.io'
        };
      } else if (!isConnected && json.data) {
        json.data.integrations = {
          connections: [],
          googleEmail: 'Not Connected'
        };
      }
      await route.fulfill({ response, json });
    });

    // Mock disconnect call to toggle state
    await page.route('**/api/integrations/google/disconnect', async (route) => {
      isConnected = false;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Google Calendar disconnected successfully' })
      });
    });

    // ── Login ──
    await realLogin(page);
    console.log('✅ Logged in successfully');

    // ── Navigate to Settings ──
    await page.goto(`${BASE_URL}/settings`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // ── Click Integrations tab ──
    const integrationsTab = page.locator('button, a, [role="button"]').filter({ hasText: /integrations/i });
    await integrationsTab.first().click();
    await page.waitForTimeout(1200);

    // ── Take Screenshot of initial state ──
    await page.screenshot({ path: 'test-results/01_integrations_page.png', fullPage: true });

    // ── Verify Wearables are disabled (Coming Soon) ──
    const comingSoonButtons = page.locator('button.disabled').filter({ hasText: /Coming Soon/i });
    const count = await comingSoonButtons.count();
    console.log(`Found ${count} "Coming Soon" disabled integration buttons`);
    expect(count).toBeGreaterThanOrEqual(5); // Outlook, Slack, Apple, Fitbit, Garmin

    // ── Check if Google Calendar has correct actions ──
    const googleCard = page.locator('.integ-card').filter({ hasText: /Google Calendar/i });
    await expect(googleCard).toBeVisible();

    const connectBtn = googleCard.locator('button').filter({ hasText: /Connect|Disconnect/i });
    await expect(connectBtn).toBeVisible();
    const btnText = await connectBtn.innerText();
    console.log(`Google Calendar button state: ${btnText}`);

    // Set window QA_MODE to true to make sure the developer test button is visible
    await page.evaluate(() => {
      (window as any).QA_MODE = 'true';
    });
    await page.waitForTimeout(400);

    // If connected already, disconnect it first for a clean test
    if (btnText.includes('Disconnect')) {
      await connectBtn.click();
      await page.waitForTimeout(1000);
      console.log('🔄 Disconnected Google Calendar for clean test state');
    }

    // Now it should show Connect button
    await expect(googleCard.locator('button').filter({ hasText: /Connect/i })).toBeVisible();
    console.log('✅ Google Calendar shows Connect button when disconnected');

    // Mock/Stub the redirect connect endpoint to bypass real google login redirection during testing
    await page.route('**/api/integrations/google/connect', async (route) => {
      // Return a mock redirect URL that goes to the callback with successful mock state
      const mockState = encodeURIComponent('encrypted-user-id-state');
      const callbackUrl = `${BASE_URL}/api/integrations/google/callback?code=mock-auth-code&state=${mockState}`;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, url: callbackUrl })
      });
    });

    // Mock the callback redirect to set connected status
    await page.route('**/api/integrations/google/callback**', async (route) => {
      // Simulate successful redirect page response
      await route.fulfill({
        status: 302,
        headers: {
          Location: `${BASE_URL}/settings?tab=integrations&status=success&email=developer-test@micromove.io`
        }
      });
    });

    // Click connect and check redirection/mock connection
    console.log('🔘 Clicking Connect Google Calendar...');
    const connectPromise = page.waitForResponse(
      (res: any) => res.url().includes('/api/integrations/google/connect')
    );
    await googleCard.locator('button').filter({ hasText: /Connect/i }).click();
    
    // Intercept connect API response
    const connectRes = await connectPromise;
    expect(connectRes.status()).toBe(200);
    const connectBody = await connectRes.json();
    console.log('📡 Mock Connect auth URL response:', connectBody);

    // Manually navigate to the generated redirect url to trigger callback simulation
    isConnected = true;
    await page.goto(connectBody.url);

    // Verify redirected back to Settings
    await expect(page).toHaveURL(/.*settings.*/);
    console.log('✅ Callback redirected back to Settings page');

    // Verify success toast notification was shown
    const toast = page.locator('.settings-toast');
    await expect(toast).toContainText('Google Calendar connected successfully');
    console.log('✅ Success toast notification verified');

    // Click Integrations tab again
    await page.locator('button, a, [role="button"]').filter({ hasText: /integrations/i }).first().click();
    await page.waitForTimeout(1000);

    await page.screenshot({ path: 'test-results/02_google_connected.png', fullPage: true });

    // Verify Google Card is now connected
    const activeGoogleCard = page.locator('.integ-card').filter({ hasText: /Google Calendar/i });
    const statusText = await activeGoogleCard.locator('.integ-st').innerText();
    console.log(`Connected Google status text: ${statusText}`);
    expect(statusText).toContain('Connected');

    // Verify that the Developer Test Auto-Pause button is visible
    const testPauseBtn = activeGoogleCard.locator('button').filter({ hasText: /Test Auto-Pause/i });
    await expect(testPauseBtn).toBeVisible();
    console.log('✅ Test Auto-Pause button is visible in Developer mode');

    // Click Test Auto-Pause button
    const testSyncPromise = page.waitForResponse(
      (res: any) => res.url().includes('/api/integrations/google/test-sync') && res.request().method() === 'POST'
    );
    await testPauseBtn.click();
    
    const syncRes = await testSyncPromise;
    expect(syncRes.status()).toBe(200);
    const syncBody = await syncRes.json();
    console.log('📡 Test Auto-Pause endpoint response:', syncBody);
    expect(syncBody.success).toBe(true);
    console.log('✅ Mock Calendar meeting DND auto-pause injected successfully');

    await page.screenshot({ path: 'test-results/03_dnd_mocked_success.png', fullPage: true });
  });
});
