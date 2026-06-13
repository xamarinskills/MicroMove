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

describe('PATCH /api/auth/reset-password', () => {
  const validPayload = {
    new_password: 'SecurePassword123!',
    confirm_password: 'SecurePassword123!',
  };

  it('200 — valid password change + other sessions invalidated', async () => {
    mockSupabase.auth.updateUser.mockResolvedValueOnce({
      data: { user: { id: 'user-123' } },
      error: null,
    });
    mockSupabase.auth.signOut.mockResolvedValueOnce({ error: null });

    const res = await supertest(app)
      .patch('/api/auth/reset-password')
      .send(validPayload);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // User client is used for signOut instead of Admin now
    expect(mockSupabase.auth.signOut).toHaveBeenCalledWith({ scope: 'others' });
  });

  it('400 — same password submitted', async () => {
    mockSupabase.auth.updateUser.mockResolvedValueOnce({
      data: { user: null },
      error: { message: 'should be different from the old password', name: 'AuthApiError', status: 400 },
    });

    const res = await supertest(app)
      .patch('/api/auth/reset-password')
      .send(validPayload);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('SAME_PASSWORD');
  });

  it('422 — passwords do not match', async () => {
    const res = await supertest(app)
      .patch('/api/auth/reset-password')
      .send({ ...validPayload, confirm_password: 'DifferentPassword123!' });

    expect(res.status).toBe(422);
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'confirm_password', message: 'Passwords do not match.' })
      ])
    );
  });
});
