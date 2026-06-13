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

describe('POST /api/auth/signout', () => {
  it('200 — valid signout', async () => {
    mockSupabase.auth.signOut.mockResolvedValueOnce({ error: null });

    const res = await supertest(app)
      .post('/api/auth/signout')
      .send({ scope: 'local' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockSupabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('200 — signout returns 200 even if token is already expired', async () => {
    mockSupabase.auth.signOut.mockResolvedValueOnce({ 
      error: { message: 'Token has expired', name: 'AuthError', status: 400 } 
    });

    const res = await supertest(app)
      .post('/api/auth/signout')
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
