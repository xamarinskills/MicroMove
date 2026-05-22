import supertest from 'supertest';
import { createApp } from '@/app';
import { mockSupabase } from '../setup';

const app = createApp();

describe('POST /api/auth/signin', () => {
  const validPayload = {
    email: 'user@example.com',
    password: 'SecurePassword123!',
  };

  it('200 — valid credentials', async () => {
    // 1. Mock signInWithPassword to succeed
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: {
        user: { id: 'user-123', email: validPayload.email, email_confirmed_at: '2023-01-01T00:00:00.000Z' },
        session: { access_token: 'valid.jwt.token', refresh_token: 'refresh-token', expires_at: 1234567890 }
      },
      error: null,
    });

    // 2. Mock profile fetch
    mockSupabase.db.single.mockResolvedValueOnce({
      data: { id: 'user-123', display_name: 'Test User', role: 'user', plan: 'free', is_active: true },
      error: null,
    });

    const res = await supertest(app)
      .post('/api/auth/signin')
      .send(validPayload);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.access_token).toBe('valid.jwt.token');
    expect(res.body.data.user.id).toBe('user-123');
  });

  it('401 — wrong password (generic message, no email hint)', async () => {
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials', name: 'AuthApiError', status: 400 },
    });

    const res = await supertest(app)
      .post('/api/auth/signin')
      .send({ email: validPayload.email, password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(res.body.message).toBe('Invalid email or password.');
  });

  it('401 — non-existent email (same 401, not 404)', async () => {
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials', name: 'AuthApiError', status: 400 },
    });

    const res = await supertest(app)
      .post('/api/auth/signin')
      .send({ email: 'unknown@example.com', password: 'password123' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(res.body.message).toBe('Invalid email or password.');
  });

  it('403 — unverified email (response includes email for resend)', async () => {
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: {
        user: { id: 'user-123', email: validPayload.email, email_confirmed_at: null }, // Null confirmed_at
        session: { access_token: 'jwt', refresh_token: 'rt' }
      },
      error: null,
    });

    const res = await supertest(app)
      .post('/api/auth/signin')
      .send(validPayload);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('EMAIL_NOT_VERIFIED');
    expect(res.body.data.email).toBe(validPayload.email);
  });

  it('403 — suspended account', async () => {
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: {
        user: { id: 'user-123', email: validPayload.email, email_confirmed_at: '2023-01-01' },
        session: { access_token: 'jwt', refresh_token: 'rt' }
      },
      error: null,
    });

    // Mock profile fetch returning is_active: false
    mockSupabase.db.single.mockResolvedValueOnce({
      data: { id: 'user-123', display_name: 'Test', role: 'user', plan: 'free', is_active: false },
      error: null,
    });

    const res = await supertest(app)
      .post('/api/auth/signin')
      .send(validPayload);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_SUSPENDED');
  });
});
