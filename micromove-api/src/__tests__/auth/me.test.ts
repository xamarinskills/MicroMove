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

describe('GET & PATCH /api/auth/me', () => {
  it('GET 200 — authenticated user gets profile + settings', async () => {
    // 1. Array of promises resolving in Promise.all internally uses single() twice
    mockSupabase.db.single
      .mockResolvedValueOnce({
        data: { id: 'user-123', username: 'tester', display_name: 'Test' },
        error: null,
      })
      .mockResolvedValueOnce({
        data: { theme: 'dark' },
        error: null,
      });

    const res = await supertest(app).get('/api/auth/me');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.profile.username).toBe('tester');
    expect(res.body.data.settings.theme).toBe('dark');
  });

  it('PATCH 200 — valid display_name update', async () => {
    mockSupabase.db.single.mockResolvedValueOnce({
      data: { id: 'user-123', display_name: 'New Name' },
      error: null,
    });

    const res = await supertest(app)
      .patch('/api/auth/me')
      .send({ display_name: 'New Name' });

    expect(res.status).toBe(200);
    expect(res.body.data.display_name).toBe('New Name');
  });

  it('PATCH 409 — username already taken', async () => {
    // mock first query (username check) to return an existing profile
    mockSupabase.db.single.mockResolvedValueOnce({
      data: { id: 'some-other-user-id' },
      error: null,
    });

    const res = await supertest(app)
      .patch('/api/auth/me')
      .send({ username: 'taken_name' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USERNAME_TAKEN');
  });

  it('PATCH 400 — no fields provided', async () => {
    const res = await supertest(app)
      .patch('/api/auth/me')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('NO_FIELDS');
  });
});
