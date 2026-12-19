const { chromium } = require('@playwright/test');

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173';
const EMAIL = 'cadburyboy2012@gmail.com';
const PASSWORD = 'Password@1';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log('Logging in...');
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  console.log('Logged in to:', page.url());

  const bruggerId = '23f1a197-156b-41ef-b907-b03358a10667';
  console.log(`Navigating to: ${BASE_URL}/exercise/${bruggerId}/start`);
  await page.goto(`${BASE_URL}/exercise/${bruggerId}/start`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);

  const html = await page.evaluate(() => document.body.innerHTML);
  console.log('--- BODY HTML SNIPPET ---');
  console.log(html.slice(0, 1500));
  console.log('-------------------------');

  const buttons = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button')).map(b => ({
      text: b.innerText,
      id: b.id,
      className: b.className,
      testId: b.getAttribute('data-testid')
    }));
  });
  console.log('Buttons found on page:', buttons);

  await browser.close();
}

run().catch(console.error);
