// playwright.config.ts
// Playwright E2E configuration for Micromove Dashboard regression tests.
// Runs against the Vite dev server. MSW handles API interception.

import { defineConfig, devices } from '@playwright/test'
import path from 'path'

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/test-results',

  // Never run tests in parallel by default — auth state isolation
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,

  // Timeout
  timeout: 30_000,
  expect: { timeout: 8_000 },

  // Reporter
  reporter: [
    ['html', { outputFolder: './e2e/playwright-report', open: 'never' }],
    ['list'],
  ],

  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5173',
    headless: true,
    viewport: { width: 1280, height: 720 },

    // Capture screenshot on failure and attach to report
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',

    // Disable all browser-native animations for stable tests
    launchOptions: {
      args: ['--disable-web-animations'],
    },
  },

  projects: [
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'tablet',
      use: {
        viewport: { width: 768, height: 1024 },
        userAgent: devices['iPad (gen 7)'].userAgent,
      },
    },
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'] },
    },
  ],

  // Automatically start Vite dev server before tests
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      VITE_API_URL: process.env.VITE_API_URL ?? 'http://localhost:5001',
      VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL ?? 'https://placeholder.supabase.co',
      VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY ?? 'placeholder-anon-key',
    },
  },
})
