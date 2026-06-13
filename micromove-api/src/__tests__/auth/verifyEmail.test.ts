import supertest from 'supertest';
import { createApp } from '@/app';
import { mockSupabase } from '../setup';

const app = createApp();

describe('POST /api/auth/verify-email', () => {
  const validPayload = {
    email: 'user@example.com',
    otp: '123456',
  };

  it('200 — valid 6-digit OTP', async () => {
    mockSupabase.auth.verifyOtp.mockResolvedValueOnce({
      data: {
        user: { id: 'user-123', email_confirmed_at: '2023-01-01T00:00:00.000Z' },
        session: { access_token: 'jwt', refresh_token: 'rt', expires_at: 12345 }
      },
      error: null,
    });

    // Mock profile fetch
    mockSupabase.db.single.mockResolvedValueOnce({
      data: { id: 'user-123', display_name: 'Test', role: 'user', plan: 'free', is_active: true },
      error: null,
    });

    const res = await supertest(app)
      .post('/api/auth/verify-email')
      .send(validPayload);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockSupabase.auth.verifyOtp).toHaveBeenCalledWith({
      email: validPayload.email,
      token: validPayload.otp,
      type: 'email',
    });
  });

  it('400 — wrong OTP code', async () => {
    mockSupabase.auth.verifyOtp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid OTP', name: 'AuthApiError', status: 400 },
    });

    const res = await supertest(app)
      .post('/api/auth/verify-email')
      .send({ email: validPayload.email, otp: '654321' });

    expect(res.status).toBe(400); // Invalid OTP mapped correctly
    expect(res.body.error.code).toBe('INVALID_OTP');
  });

  it('400 — expired OTP', async () => {
    mockSupabase.auth.verifyOtp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Token has expired', name: 'AuthApiError', status: 400 },
    });

    const res = await supertest(app)
      .post('/api/auth/verify-email')
      .send({ email: validPayload.email, otp: '111111' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('422 — OTP not 6 digits', async () => {
    const res = await supertest(app)
      .post('/api/auth/verify-email')
      .send({ email: validPayload.email, otp: '123' });

    expect(res.status).toBe(422);
  });

  it('422 — OTP contains letters', async () => {
    const res = await supertest(app)
      .post('/api/auth/verify-email')
      .send({ email: validPayload.email, otp: '123abc' });

    expect(res.status).toBe(422);
  });
});
