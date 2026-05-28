# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/dashboard.page.spec.ts >> 5. API Data Regression >> GET /api/dashboard — success shape >> KPI labels render: Breaks Today, Streak, Pain Score, Time Moved
- Location: e2e/dashboard/dashboard.page.spec.ts:360:5

# Error details

```
Error: browserType.launch: Executable doesn't exist at /Users/sumit/Library/Caches/ms-playwright/webkit-2287/pw_run.sh
╔════════════════════════════════════════════════════════════╗
║ Looks like Playwright was just installed or updated.       ║
║ Please run the following command to download new browsers: ║
║                                                            ║
║     npx playwright install                                 ║
║                                                            ║
║ <3 Playwright Team                                         ║
╚════════════════════════════════════════════════════════════╝
```