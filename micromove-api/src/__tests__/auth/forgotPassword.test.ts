import supertest from 'supertest';
import { createApp } from '@/app';
import { mockSupabase } from '../setup';

const app = createApp();

describe('POST /api/auth/forgot-password', () => {
  it('200 — known email', async () => {
    mockSupabase.auth.resetPasswordForEmail.mockResolvedValueOnce({
      data: {},
      error: null,
    });

    const res = await supertest(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'known@example.com' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockSupabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'known@example.com',
      expect.any(Object)
    );
  });

  it('200 — UNKNOWN email (MUST still return 200)', async () => {
    mockSupabase.auth.resetPasswordForEmail.mockResolvedValueOnce({
      data: {},
      // Supabase realistically might return null error or an error depending on exact settings, 
      // but our endpoint must return 200 regardless if the mock resolves or errors.
      error: { message: 'User not found', name: 'AuthApiError', status: 404 },
    });

    const res = await supertest(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'unknown@example.com' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('400 — invalid email format', async () => {
    const res = await supertest(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'invalid-email' });

    expect(res.status).toBe(422); // Note: Our validation uses 422
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('429 — 4th request within rate limit window', async () => {
    mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({
      data: {},
      error: null,
    });
    
    const originalEnv = process.env.NODE_ENV;
    // Set to 'production' so the skip callback returns false (limit is enforced).
    // In 'test' or 'development' mode, skip() returns true and the limiter is bypassed.
    process.env.NODE_ENV = 'production';

    await supertest(app).post('/api/auth/forgot-password').send({ email: 'test@example.com' });
    await supertest(app).post('/api/auth/forgot-password').send({ email: 'test@example.com' });
    await supertest(app).post('/api/auth/forgot-password').send({ email: 'test@example.com' });
    
    // 4th request — should now be rate limited
    const res = await supertest(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'test@example.com' });
      
    process.env.NODE_ENV = originalEnv;

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
