// e2e/team/team_setup.spec.ts
// Playwright E2E tests for the Team Setup wizard.
// Follows the same fixture pattern as e2e/fixtures/auth.fixture.ts.
// All API calls are intercepted — no real network traffic required.

import { test as base, expect, Page } from '@playwright/test';
import { injectAuth, MOCK_USER, setupApiMocks } from '../fixtures/auth.fixture';

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_TEAM = {
  id:          'team-test-abc123',
  name:        'Test Corp',
  slug:        'test-corp',
  plan:        'pro',
  owner_id:    MOCK_USER.id,
  max_members: 48,
  metadata:    {},
  created_at:  new Date().toISOString(),
  updated_at:  new Date().toISOString(),
};

const MOCK_MEMBER = {
  user_id:      'user-member-001',
  team_id:      MOCK_TEAM.id,
  role:         'member',
  display_name: 'Alex Kim',
  avatar_url:   null,
  last_seen_at: null,
  joined_at:    new Date().toISOString(),
  invited_by:   MOCK_USER.id,
  department:   'Engineering',
  job_title:    'Senior Engineer',
};

const MOCK_INVITE_LINK = {
  id:                 'link-001',
  team_id:            MOCK_TEAM.id,
  token_preview:      'abc12345',
  domain_restriction: null,
  max_uses:           null,
  use_count:          0,
  expires_at:         null,
  created_at:         new Date().toISOString(),
  invite_url:         'https://micro-move.netlify.app/join?token=abc12345def67890',
};

// ─── API Mock helper ──────────────────────────────────────────────────────────

async function setupTeamApiMocks(page: Page, hasTeam = true) {
  const API = 'http://localhost:5001';

  const ok = (data: unknown, status = 200) => ({
    body: JSON.stringify({ success: true, data, message: 'ok', timestamp: new Date().toISOString() }),
    status,
    headers: { 'Content-Type': 'application/json' },
  });

  const fail = (message: string, status: number) => ({
    body: JSON.stringify({ success: false, message, error: { code: 'ERR', details: null }, timestamp: new Date().toISOString() }),
    status,
    headers: { 'Content-Type': 'application/json' },
  });

  // ── Supabase WebSocket realtime — block to prevent hanging connections ────
  await page.route('**/realtime/**', route => route.abort());

  // ── General wildcard routes first (evaluated last by Playwright) ─────────

  // Remove member
  await page.route(`**/api/teams/${MOCK_TEAM.id}/members/*`, async route => {
    if (route.request().method() === 'DELETE' && !route.request().url().endsWith('/invite')) {
      return route.fulfill(ok({ removed: true }));
    }
    return route.fallback();
  });

  // Member role update
  await page.route(`**/api/teams/${MOCK_TEAM.id}/members/*/role`, async route => {
    if (route.request().method() === 'PATCH') {
      return route.fulfill(ok({ role: 'coach' }));
    }
    return route.fallback();
  });

  // Revoke invite link
  await page.route(`**/api/teams/${MOCK_TEAM.id}/invite-links/*`, async route => {
    if (route.request().method() === 'DELETE') {
      return route.fulfill(ok({ revoked: true }));
    }
    return route.fallback();
  });

  // ── Specific routes next (evaluated first by Playwright) ─────────────────

  // My teams — returns the test team if hasTeam is true, else empty array
  await page.route('**/api/teams/my', route =>
    route.fulfill(ok({ teams: hasTeam ? [{ ...MOCK_TEAM, my_role: 'owner', joined_at: MOCK_TEAM.created_at }] : [] }))
  );

  // Team details
  await page.route(`**/api/teams/${MOCK_TEAM.id}`, async route => {
    if (route.request().method() === 'GET') {
      return route.fulfill(ok({ ...MOCK_TEAM, owner_profile: { display_name: MOCK_USER.display_name, avatar_url: null }, member_count: 1 }));
    }
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON();
      return route.fulfill(ok({ ...MOCK_TEAM, ...body }));
    }
    return route.fallback();
  });

  // Create team
  await page.route('**/api/teams', async route => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      return route.fulfill(ok({ ...MOCK_TEAM, name: body.name, slug: body.slug }, 201));
    }
    return route.fallback();
  });

  // Team members list
  await page.route(`**/api/teams/${MOCK_TEAM.id}/members`, async route => {
    if (route.request().method() === 'GET') {
      return route.fulfill(ok({ members: [MOCK_MEMBER] }));
    }
    return route.fallback();
  });

  // Invite member (by email)
  await page.route(`**/api/teams/${MOCK_TEAM.id}/members/invite`, async route => {
    const body = route.request().postDataJSON();
    const email = body?.email ?? '';

    // Simulate: test@existing.com or already@member.com is already a member
    if (email === 'already@member.com') {
      return route.fulfill(fail('This user is already a member of the team.', 409));
    }
    return route.fulfill(ok({ member_added: true, user_id: 'new-user-001', email }, 201));
  });

  // Invite links — list
  await page.route(`**/api/teams/${MOCK_TEAM.id}/invite-links`, async route => {
    if (route.request().method() === 'GET') {
      return route.fulfill(ok({ links: [MOCK_INVITE_LINK] }));
    }
    if (route.request().method() === 'POST') {
      return route.fulfill(ok({ ...MOCK_INVITE_LINK, invite_url: 'https://micro-move.netlify.app/join?token=newtoken123' }, 201));
    }
    return route.fallback();
  });

  // Invitations list
  await page.route(`**/api/teams/${MOCK_TEAM.id}/invitations`, route =>
    route.fulfill(ok({ invitations: [] }))
  );
}

// ─── Fixture ──────────────────────────────────────────────────────────────────

type TeamFixtures = { teamSetupPage: Page; teamSetupCreatePage: Page };

const test = base.extend<TeamFixtures>({
  /**
   * teamSetupPage — loads /team/setup with an existing team (skips Create Team step).
   * Injects auth + all team API mocks.
   */
  teamSetupPage: async ({ page }, use) => {
    await injectAuth(page);
    await setupApiMocks(page);
    await setupTeamApiMocks(page, true);
    await page.goto('/team/setup', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="team-setup-page"]', { timeout: 15_000 });
    await use(page);
  },

  /**
   * teamSetupCreatePage — loads /team/setup at the Create Team step (no existing team).
   */
  teamSetupCreatePage: async ({ page }, use) => {
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('response', resp => {
      if (resp.status() >= 400 || resp.url().includes('login')) {
        console.log('PAGE RESP:', resp.status(), resp.url());
      }
    });
    await injectAuth(page);
    await setupApiMocks(page);
    await setupTeamApiMocks(page, false);
    await page.goto('/team/setup', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="create-team-form"]', { timeout: 15_000 });
    await use(page);
  },

});

const { expect: pwExpect } = test;

// ─── Test Suites ──────────────────────────────────────────────────────────────

test.describe('Team Setup — Create Team', () => {
  test('shows the create team form when no team exists', async ({ teamSetupCreatePage: page }) => {
    await pwExpect(page.getByTestId('create-team-form')).toBeVisible();
    await pwExpect(page.getByTestId('create-team-submit')).toBeDisabled();
  });

  test('enables submit button when team name is entered', async ({ teamSetupCreatePage: page }) => {
    await page.fill('[data-testid="create-team-name"]', 'My Team');
    await pwExpect(page.getByTestId('create-team-submit')).toBeEnabled();
  });

  test('shows URL slug preview while typing team name', async ({ teamSetupCreatePage: page }) => {
    await page.fill('[data-testid="create-team-name"]', 'Apex Corp');
    await pwExpect(page.locator('text=URL slug: apex-corp')).toBeVisible();
  });

  test('creates team and advances to wizard', async ({ teamSetupCreatePage: page }) => {
    await page.fill('[data-testid="create-team-name"]', 'Test Corp');
    await page.click('[data-testid="create-team-submit"]');
    await pwExpect(page.getByTestId('team-setup-page')).toBeVisible({ timeout: 10_000 });
    // Should show the team name in the topbar
    await pwExpect(page.locator('text=Test Corp — Team Setup')).toBeVisible();
  });

  test('shows 409 conflict error when slug is taken', async ({ page }) => {
    await injectAuth(page);
    await setupApiMocks(page);
    await setupTeamApiMocks(page, false);

    // Override: always return 409 for team creation
    await page.route('**/api/teams', route =>
      route.fulfill({
        status: 409,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          message: "The slug 'taken-corp' is already taken. Please choose another.",
        }),
      })
    );

    await page.goto('/team/setup', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="create-team-name"]', { timeout: 15_000 });
    await page.fill('[data-testid="create-team-name"]', 'Taken Corp');
    await page.click('[data-testid="create-team-submit"]');
    await pwExpect(page.getByTestId('create-team-error')).toContainText('already taken', { timeout: 5_000 });
  });

  test('shows 403 plan gate error for free plan users', async ({ page }) => {
    await injectAuth(page);
    await setupApiMocks(page);
    await setupTeamApiMocks(page, false);

    await page.route('**/api/teams', route =>
      route.fulfill({
        status: 403,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          message: 'Team creation requires a Pro or Team plan. Please upgrade your subscription.',
        }),
      })
    );

    await page.goto('/team/setup', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="create-team-name"]', { timeout: 15_000 });
    await page.fill('[data-testid="create-team-name"]', 'Free Team');
    await page.click('[data-testid="create-team-submit"]');
    await pwExpect(page.getByTestId('create-team-error')).toContainText('Pro or Team plan', { timeout: 5_000 });
  });

});

test.describe('Team Setup — Wizard Navigation', () => {
  test('shows all 4 tabs after team is created', async ({ teamSetupPage: page }) => {
    await pwExpect(page.getByTestId('tab-hris')).toBeVisible();
    await pwExpect(page.getByTestId('tab-csv')).toBeVisible();
    await pwExpect(page.getByTestId('tab-invite')).toBeVisible();
    await pwExpect(page.getByTestId('tab-manual')).toBeVisible();
  });

  test('seat counter starts at 0', async ({ teamSetupPage: page }) => {
    await pwExpect(page.getByTestId('seat-counter')).toContainText('0');
  });

  test('Continue button is disabled until at least 1 member is added', async ({ teamSetupPage: page }) => {
    await pwExpect(page.getByTestId('continue-btn')).toBeDisabled();
    await pwExpect(page.getByTestId('next-btn')).toBeDisabled();
  });

  test('switching tabs preserves the wizard state', async ({ teamSetupPage: page }) => {
    // Switch to Manual tab, add a member, then switch back to HRIS — seat counter persists
    await page.click('[data-testid="tab-manual"]');
    await page.fill('[data-testid="manual-name"]', 'Jane Doe');
    await page.fill('[data-testid="manual-email"]', 'jane@corp.com');
    await page.selectOption('[data-testid="manual-dept"]', 'Engineering');
    await page.click('[data-testid="manual-add-btn"]');
    await page.waitForSelector('[data-testid="tsp-toast"]', { timeout: 5_000 });

    await page.click('[data-testid="tab-hris"]');
    // Seat counter should now show 1
    await pwExpect(page.getByTestId('seat-counter')).toContainText('1');
  });
});

test.describe('Team Setup — HRIS Tab', () => {
  test('shows 4 HRIS provider cards', async ({ teamSetupPage: page }) => {
    await pwExpect(page.getByTestId('hris-card-bamboo')).toBeVisible();
    await pwExpect(page.getByTestId('hris-card-workday')).toBeVisible();
    await pwExpect(page.getByTestId('hris-card-rippling')).toBeVisible();
    await pwExpect(page.getByTestId('hris-card-adp')).toBeVisible();
  });

  test('opens connection modal on provider click', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="hris-connect-bamboo"]');
    await pwExpect(page.getByTestId('hris-modal')).toBeVisible();
    await pwExpect(page.locator('text=Connect BambooHR')).toBeVisible();
  });

  test('test connection button disabled without credentials', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="hris-connect-workday"]');
    await pwExpect(page.getByTestId('hris-test-btn')).toBeDisabled();
    await page.fill('[data-testid="hris-subdomain"]', 'mycompany');
    // Still disabled — no API key
    await pwExpect(page.getByTestId('hris-test-btn')).toBeDisabled();
    await page.fill('[data-testid="hris-api-key"]', 'secret-key-123');
    await pwExpect(page.getByTestId('hris-test-btn')).toBeEnabled();
  });
});

test.describe('Team Setup — Manual Add Tab', () => {
  test('shows validation errors on empty submit', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-manual"]');
    await page.click('[data-testid="manual-add-btn"]');
    await pwExpect(page.locator('text=Full name is required')).toBeVisible();
    await pwExpect(page.locator('text=Email is required')).toBeVisible();
    await pwExpect(page.locator('text=Department is required')).toBeVisible();
  });

  test('adds a member and shows them in the recently added list', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-manual"]');
    await page.fill('[data-testid="manual-name"]', 'Maya Chen');
    await page.fill('[data-testid="manual-email"]', 'maya@corp.com');
    await page.selectOption('[data-testid="manual-dept"]', 'Engineering');
    await page.fill('[data-testid="manual-title"]', 'Senior Engineer');
    await page.click('[data-testid="manual-add-btn"]');

    // Toast appears
    await pwExpect(page.getByTestId('tsp-toast')).toContainText('Maya Chen', { timeout: 5_000 });
    // Recent list shows the new member
    await pwExpect(page.getByTestId('recent-member-0')).toContainText('Maya Chen');
    // Seat counter updates
    await pwExpect(page.getByTestId('seat-counter')).toContainText('1');
  });

  test('shows error toast when member is already in the team', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-manual"]');
    await page.fill('[data-testid="manual-name"]', 'Duplicate User');
    await page.fill('[data-testid="manual-email"]', 'already@member.com');
    await page.selectOption('[data-testid="manual-dept"]', 'Sales');
    await page.click('[data-testid="manual-add-btn"]');

    await pwExpect(page.getByTestId('tsp-toast')).toContainText('already a team member', { timeout: 5_000 });
    // Seat counter stays at 0
    await pwExpect(page.getByTestId('seat-counter')).toContainText('0');
  });

  test('clears form after successful add', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-manual"]');
    await page.fill('[data-testid="manual-name"]', 'James Lee');
    await page.fill('[data-testid="manual-email"]', 'james@corp.com');
    await page.selectOption('[data-testid="manual-dept"]', 'Product');
    await page.click('[data-testid="manual-add-btn"]');

    await page.waitForSelector('[data-testid="tsp-toast"]', { timeout: 5_000 });
    await pwExpect(page.locator('[data-testid="manual-name"]')).toHaveValue('');
    await pwExpect(page.locator('[data-testid="manual-email"]')).toHaveValue('');
  });

  test('Continue button is enabled after adding a member', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-manual"]');
    await page.fill('[data-testid="manual-name"]', 'Sam Jones');
    await page.fill('[data-testid="manual-email"]', 'sam@corp.com');
    await page.selectOption('[data-testid="manual-dept"]', 'HR');
    await page.click('[data-testid="manual-add-btn"]');
    await page.waitForSelector('[data-testid="tsp-toast"]', { timeout: 5_000 });

    await pwExpect(page.getByTestId('continue-btn')).toBeEnabled({ timeout: 5_000 });
    await pwExpect(page.getByTestId('next-btn')).toBeEnabled({ timeout: 5_000 });
  });
});

test.describe('Team Setup — Send Invites Tab', () => {
  test('shows active invite link from API', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-invite"]');
    // Link from the mocked invite-links endpoint should appear
    await pwExpect(page.getByTestId('invite-link-display')).toBeVisible({ timeout: 5_000 });
    await pwExpect(page.getByTestId('invite-link-display')).toContainText('micro-move.netlify.app');
  });

  test('generates a new invite link when "New" is clicked', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-invite"]');
    await page.click('[data-testid="invite-generate-link"]');
    await pwExpect(page.getByTestId('tsp-toast')).toContainText('generated', { timeout: 5_000 });
  });

  test('parses email chips from textarea input', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-invite"]');
    await page.fill('[data-testid="invite-email-input"]', 'alice@corp.com\nbob@corp.com');
    await pwExpect(page.getByTestId('invite-chips')).toContainText('alice@corp.com');
    await pwExpect(page.getByTestId('invite-chips')).toContainText('bob@corp.com');
  });

  test('send button is disabled with no emails', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-invite"]');
    await pwExpect(page.getByTestId('invite-send-btn')).toBeDisabled();
  });

  test('sends email invites and updates seat counter', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-invite"]');
    await page.fill('[data-testid="invite-email-input"]', 'newuser@corp.com');
    await pwExpect(page.getByTestId('invite-send-btn')).toBeEnabled();
    await page.click('[data-testid="invite-send-btn"]');

    await pwExpect(page.getByTestId('tsp-toast')).toContainText('invite', { timeout: 5_000 });
    await pwExpect(page.getByTestId('seat-counter')).toContainText('1');
  });
});

test.describe('Team Setup — CSV Upload Tab', () => {
  test('shows upload zone and download template button', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-csv"]');
    await pwExpect(page.getByTestId('csv-drop-zone')).toBeVisible();
    await pwExpect(page.getByTestId('csv-download-template')).toBeVisible();
  });

  test('parses and previews an uploaded CSV file', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-csv"]');

    // Inject a real CSV file via file chooser
    const csvContent = `Full Name,Email Address,Department,Job Title
Maya Chen,maya@test.com,Engineering,Senior Engineer
James Lee,james@test.com,Product,PM
Bad Row,,Sales,`;

    await page.setInputFiles('[data-testid="csv-file-input"]', {
      name: 'team.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csvContent),
    });

    await pwExpect(page.getByTestId('csv-preview')).toBeVisible({ timeout: 5_000 });
    await pwExpect(page.locator('text=Maya Chen')).toBeVisible();
    await pwExpect(page.locator('text=James Lee')).toBeVisible();
    // Invalid row without email
    await pwExpect(page.locator('.tsp-csv-status.err')).toBeVisible();
  });

  test('import button reflects valid row count', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-csv"]');
    const csvContent = `Full Name,Email Address,Department,Job Title
Alice Wong,alice@test.com,Design,UI Designer
Bob Smith,bob@test.com,Engineering,Backend Dev`;

    await page.setInputFiles('[data-testid="csv-file-input"]', {
      name: 'team.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csvContent),
    });

    await pwExpect(page.getByTestId('csv-import-btn')).toContainText('Import 2 Members', { timeout: 5_000 });
  });

  test('imports CSV members and updates seat counter', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-csv"]');
    const csvContent = `Full Name,Email Address,Department,Job Title
Alice Wong,alice@test.com,Design,UI Designer`;

    await page.setInputFiles('[data-testid="csv-file-input"]', {
      name: 'team.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csvContent),
    });

    await page.waitForSelector('[data-testid="csv-import-btn"]', { timeout: 5_000 });
    await page.click('[data-testid="csv-import-btn"]');
    await pwExpect(page.getByTestId('tsp-toast')).toContainText('imported', { timeout: 8_000 });
    await pwExpect(page.getByTestId('seat-counter')).toContainText('1');
  });
});

test.describe('Team Setup — Progress Bar', () => {
  test('progress fill increases as members are added', async ({ teamSetupPage: page }) => {
    await page.click('[data-testid="tab-manual"]');

    const fillBefore = await page.locator('[data-testid="progress-fill"]').getAttribute('style');

    await page.fill('[data-testid="manual-name"]', 'Test User');
    await page.fill('[data-testid="manual-email"]', 'test@corp.com');
    await page.selectOption('[data-testid="manual-dept"]', 'Marketing');
    await page.click('[data-testid="manual-add-btn"]');
    await page.waitForSelector('[data-testid="tsp-toast"]', { timeout: 5_000 });

    const fillAfter = await page.locator('[data-testid="progress-fill"]').getAttribute('style');
    // Width should have changed
    expect(fillBefore).not.toEqual(fillAfter);
  });
});
