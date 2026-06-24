import { jest } from '@jest/globals';

jest.mock('@/middleware/auth', () => ({
  requireAuth: jest.fn((req: any, _res: any, next: any) => {
    req.user = { id: 'user-123', email: 'test@example.com', role: 'user', plan: 'free', display_name: 'Test' };
    req.token = 'valid.jwt.token';
    next();
  }),
  optionalAuth: jest.fn((_req: any, _res: any, next: any) => next()),
}));

import supertest from 'supertest';
import { createApp } from '@/app';
import { mockSupabase } from '../setup';

const app = createApp();

describe('PATCH /api/settings/security/password', () => {
  it('PATCH 200 — successfully updates password and invalidates other sessions', async () => {
    // Step 1: Re-auth sign-in mock (success)
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: { user: { id: 'user-123' }, session: { access_token: 'temp-token' } },
      error: null,
    });

    // Step 2: Update user mock (success)
    mockSupabase.auth.updateUser.mockResolvedValueOnce({
      data: { user: { id: 'user-123' } },
      error: null,
    });

    // Step 3: Sign out others mock (success)
    mockSupabase.auth.signOut.mockResolvedValueOnce({
      error: null,
    });

    const res = await supertest(app)
      .patch('/api/settings/security/password')
      .send({
        current_password: 'OldPassword123',
        new_password: 'NewPassword123!',
        confirm_password: 'NewPassword123!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.other_sessions_invalidated).toBe(true);
    expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'OldPassword123',
    });
    expect(mockSupabase.auth.updateUser).toHaveBeenCalledWith({
      password: 'NewPassword123!',
    });
    expect(mockSupabase.auth.signOut).toHaveBeenCalledWith({ scope: 'others' });
  });

  it('PATCH 400 — fails if current password is wrong', async () => {
    // Step 1: Re-auth sign-in mock (fails)
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: new Error('Invalid login credentials') as any,
    });

    const res = await supertest(app)
      .patch('/api/settings/security/password')
      .send({
        current_password: 'WrongPassword123',
        new_password: 'NewPassword123!',
        confirm_password: 'NewPassword123!'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Incorrect current password');
    expect(mockSupabase.auth.updateUser).not.toHaveBeenCalled();
  });

  it('PATCH 400 — fails if new password is same as current password', async () => {
    // Step 1: Re-auth sign-in mock (success)
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: { user: { id: 'user-123' }, session: { access_token: 'temp-token' } },
      error: null,
    });

    const res = await supertest(app)
      .patch('/api/settings/security/password')
      .send({
        current_password: 'SamePassword123!',
        new_password: 'SamePassword123!',
        confirm_password: 'SamePassword123!'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('SAME_PASSWORD');
    expect(mockSupabase.auth.updateUser).not.toHaveBeenCalled();
  });

  it('PATCH 422 — fails validation if new password lacks complexity', async () => {
    const res = await supertest(app)
      .patch('/api/settings/security/password')
      .send({
        current_password: 'OldPassword123',
        new_password: 'simple',
        confirm_password: 'simple'
      });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('PATCH 422 — fails validation if confirmation does not match', async () => {
    const res = await supertest(app)
      .patch('/api/settings/security/password')
      .send({
        current_password: 'OldPassword123',
        new_password: 'NewPassword123!',
        confirm_password: 'Different123!'
      });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
