// e2e/team/team_setup_live.spec.ts
// Live E2E regression tests for Team Setup module.
// NO dummy mock data — interacts with live Express API (http://localhost:5001) and Supabase DB.

import { test, expect, Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL  = 'https://yibuufuvvxdlltagsaex.supabase.co';
const SUPABASE_ANON = 'sb_publishable_Dkw5QhE2t3RTvzqfPK9EZA_2VxkY_wY';
const API_BASE      = 'http://localhost:5001';

const TEST_USER = {
  email: 'e2e-live-team@micromove.io',
  password: 'Password123!',
};

let authToken: string = '';
let userId: string = '';

/** Helper to authenticate against live Supabase GoTrue and inject session into page */
async function loginAndInjectSession(page: Page) {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: TEST_USER.email,
    password: TEST_USER.password,
  });

  if (error || !data.session) {
    throw new Error(`Live authentication failed: ${error?.message}`);
  }

  authToken = data.session.access_token;
  userId    = data.user.id;

  await page.addInitScript(({ session, user }) => {
    const authStore = {
      state: {
        user: {
          id: user.id,
          email: user.email,
          display_name: user.user_metadata?.display_name || 'E2E Live Tester',
          role: 'user',
          plan: 'pro',
        },
        isAuthenticated: true,
        isLoading: false,
      },
      version: 0,
    };
    localStorage.setItem('micromove-auth-store', JSON.stringify(authStore));

    const fakeSession = {
      ...session,
      currentSession: session,
      expiresAt: session.expires_at,
    };
    localStorage.setItem('micromove-auth', JSON.stringify(fakeSession));
  }, { session: data.session, user: data.user });
}

test.describe('Live Regression Testing — Team Setup (No Mocks)', () => {
  let createdTeamId: string | null = null;

  test.beforeEach(async ({ page }) => {
    await loginAndInjectSession(page);
  });

  test.afterAll(async () => {
    // Clean up created team from live DB if leftover
    if (createdTeamId) {
      const SERVICE_KEY = 'sb_secret_ftkCi8jMeKWAf4U3ZB2-Ew_gKSrGmtS';
      const admin = createClient(SUPABASE_URL, SERVICE_KEY);
      await admin.from('teams').delete().eq('id', createdTeamId);
    }
  });

  test('1. Live API — Create team in database', async ({ request }) => {
    const uniqueSlug = `live-reg-${Date.now()}`;
    const res = await request.post(`${API_BASE}/api/teams`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        name: 'Live Regression Team',
        slug: uniqueSlug,
        description: 'Created by live Playwright regression suite',
      },
    });

    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.name).toBe('Live Regression Team');
    expect(body.data.slug).toBe(uniqueSlug);
    expect(body.data.owner_id).toBe(userId);

    createdTeamId = body.data.id;
  });

  test('2. Live API — Query user teams from database', async ({ request }) => {
    const res = await request.get(`${API_BASE}/api/teams/my`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data.teams)).toBe(true);

    if (createdTeamId) {
      const found = body.data.teams.find((t: any) => t.id === createdTeamId);
      expect(found).toBeTruthy();
      expect(found.my_role).toBe('owner');
    }
  });

  test('3. Live API — Fetch team details and owner profile', async ({ request }) => {
    if (!createdTeamId) test.skip();

    const res = await request.get(`${API_BASE}/api/teams/${createdTeamId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.id).toBe(createdTeamId);
    expect(body.data.member_count).toBeGreaterThanOrEqual(1);
    expect(body.data.owner_profile).toBeTruthy();
  });

  test('4. Live API — Invite a member via live backend', async ({ request }) => {
    if (!createdTeamId) test.skip();

    const inviteEmail = `member-${Date.now()}@micromove.test`;
    const res = await request.post(`${API_BASE}/api/teams/${createdTeamId}/members/invite`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        email: inviteEmail,
        display_name: 'Regression Member',
        department: 'Engineering',
        job_title: 'QA Lead',
        role: 'member',
      },
    });

    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  test('5. Live API — Generate and list invite links', async ({ request }) => {
    if (!createdTeamId) test.skip();

    // Create link
    const createRes = await request.post(`${API_BASE}/api/teams/${createdTeamId}/invite-links`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {},
    });

    expect(createRes.status()).toBe(201);
    const createBody = await createRes.json();
    expect(createBody.success).toBe(true);
    expect(createBody.data.invite_url).toContain('/join?token=');

    const linkId = createBody.data.id;

    // List links
    const listRes = await request.get(`${API_BASE}/api/teams/${createdTeamId}/invite-links`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    expect(listRes.status()).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.success).toBe(true);
    expect(listBody.data.links.some((l: any) => l.id === linkId)).toBe(true);

    // Revoke link
    const revokeRes = await request.delete(`${API_BASE}/api/teams/${createdTeamId}/invite-links/${linkId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(revokeRes.status()).toBe(200);
  });

  test('6. Live UI — Full Team Setup Wizard flow in browser', async ({ page }) => {
    // Navigate to live team setup route
    await page.goto('/team/setup', { waitUntil: 'networkidle' });

    // Page loads wizard or create team form
    const pageVisible = await page.getByTestId('team-setup-page').isVisible().catch(() => false);

    if (!pageVisible) {
      // Create Team step
      await expect(page.getByTestId('create-team-form')).toBeVisible();
      await page.fill('[data-testid="create-team-name"]', `UI Team ${Date.now()}`);
      await page.click('[data-testid="create-team-submit"]');
      await expect(page.getByTestId('team-setup-page')).toBeVisible({ timeout: 15_000 });
    }

    // Verify Seat Counter renders
    await expect(page.getByTestId('seat-counter')).toBeVisible();

    // Test Manual Add Tab
    await page.click('[data-testid="tab-manual"]');
    await page.fill('[data-testid="manual-name"]', 'Live Manual Member');
    await page.fill('[data-testid="manual-email"]', `live-manual-${Date.now()}@corp.com`);
    await page.selectOption('[data-testid="manual-dept"]', 'Engineering');
    await page.click('[data-testid="manual-add-btn"]');

    // Toast appears with live response
    await expect(page.getByTestId('tsp-toast')).toContainText('added to team', { timeout: 10_000 });

    // Test Send Invites Tab
    await page.click('[data-testid="tab-invite"]');
    await expect(page.getByTestId('invite-email-input')).toBeVisible();

    // Test CSV Upload Tab
    await page.click('[data-testid="tab-csv"]');
    await expect(page.getByTestId('csv-drop-zone')).toBeVisible();

    // Progress bar updates
    await expect(page.getByTestId('continue-btn')).toBeEnabled();
  });
});
