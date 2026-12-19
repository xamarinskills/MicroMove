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

test.describe('Exercise Video Player E2E Integration', () => {
  test.skip(!EMAIL || !PASSWORD, 'Requires E2E_TEST_EMAIL and E2E_TEST_PASSWORD for live Supabase login');
  test('loads step-by-step videos and navigates between them', async ({ page }) => {
    // 1. Log in
    await realLogin(page);
    console.log('✅ Logged in successfully');

    // 2. Navigate to Brugger Relief exercise detail page (Start screen)
    const bruggerId = '23f1a197-156b-41ef-b907-b03358a10667';
    await page.goto(`${BASE_URL}/exercise/${bruggerId}/start`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-results/03_exercise_detail_loaded.png', fullPage: true });

    // 3. Click "Begin Session" using data-testid to go to the readiness screen
    const beginBtn = page.locator('[data-testid="idle-begin-btn"]').first();
    await beginBtn.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'test-results/04_readiness_screen.png', fullPage: true });
    console.log('📸 Readiness screen loaded');

    // 4. Click "Skip Check" to transition to playing phase immediately
    const skipCheckBtn = page.locator('[data-testid="readiness-skip-btn"]').first();
    await skipCheckBtn.click();
    await page.waitForTimeout(2000); // Allow video source and timer to initialize
    await page.screenshot({ path: 'test-results/05_exercise_playing_step_1.png', fullPage: true });
    console.log('📸 Exercise playing step 1 loaded');

    // 5. Verify the StepVideoPlayer wrapper and active video elements are present
    const videoWrap = page.locator('.ep-step-video-wrap');
    await expect(videoWrap).toBeVisible();

    const activeVideo = page.locator('.ep-step-video--active');
    await expect(activeVideo).toBeVisible();

    // Verify video source contains the expected URL structure from Supabase Storage
    const videoSrc = await activeVideo.getAttribute('src');
    console.log('🎬 Step 1 Video source:', videoSrc);
    expect(videoSrc).toContain('/storage/v1/object/public/exercise-videos/brugger-relief/step-01.mp4');

    // 6. Navigate to step 2 using the step navigation controls
    const nextBtn = page.locator('[data-testid="player-next-step-btn"]').first();
    await nextBtn.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test-results/06_exercise_playing_step_2.png', fullPage: true });
    console.log('📸 Step 2 loaded');

    // Verify step 2 video source is updated
    const videoSrcStep2 = await activeVideo.getAttribute('src');
    console.log('🎬 Step 2 Video source:', videoSrcStep2);
    expect(videoSrcStep2).toContain('/storage/v1/object/public/exercise-videos/brugger-relief/step-02.mp4');

    // 7. Verify step card clicks (clicking step 3 card directly)
    const step3Card = page.locator('[data-testid="step-card-2"]').first(); // 0-based index
    await step3Card.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test-results/07_exercise_playing_step_3_clicked.png', fullPage: true });
    console.log('📸 Step 3 loaded via click');

    const videoSrcStep3 = await activeVideo.getAttribute('src');
    expect(videoSrcStep3).toContain('/storage/v1/object/public/exercise-videos/brugger-relief/step-03.mp4');

    // 8. Test Pause State
    const playPauseBtn = page.locator('[data-testid="player-play-pause-btn"]').first();
    await playPauseBtn.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test-results/08_exercise_paused.png', fullPage: true });
    console.log('📸 Exercise paused state captured');

    console.log('✅ E2E validation completed successfully!');
  });

  test('falls back to thumbnail image when no step videos exist', async ({ page }) => {
    // 1. Log in
    await realLogin(page);

    // 2. Navigate to Chin Tuck (no step videos, only thumbnail)
    const chinTuckId = '91eef954-84ec-4ece-8dcd-67d552fd8e91';
    await page.goto(`${BASE_URL}/exercise/${chinTuckId}/start`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // 3. Verify start screen image is visible (verifying T2.1/T2.2)
    const idleImage = page.locator('.ep-idle-media');
    await expect(idleImage).toBeVisible();
    const idleSrc = await idleImage.getAttribute('src');
    expect(idleSrc).toContain('thumbnail.png');

    // 4. Go to readiness check
    const beginBtn = page.locator('[data-testid="idle-begin-btn"]').first();
    await beginBtn.click();
    await page.waitForTimeout(1500);

    // 5. Skip check to start playing
    const skipCheckBtn = page.locator('[data-testid="readiness-skip-btn"]').first();
    await skipCheckBtn.click();
    await page.waitForTimeout(2000);

    // 6. Verify image fallback is rendered instead of StepVideoPlayer
    const fallbackImage = page.locator('.ep-illustration-img');
    await expect(fallbackImage).toBeVisible();
    const fallbackTagName = await fallbackImage.evaluate(el => el.tagName.toLowerCase());
    expect(fallbackTagName).toBe('img');

    const fallbackSrc = await fallbackImage.getAttribute('src');
    console.log('🖼 Fallback image source:', fallbackSrc);
    expect(fallbackSrc).toContain('/storage/v1/object/public/exercise-videos/chin-tuck/thumbnail.png');

    console.log('✅ Fallback image E2E validation completed successfully!');
  });
});
