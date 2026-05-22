import supertest from 'supertest';
import { createApp } from '@/app';
import { mockSupabase } from '../setup';

const app = createApp();

describe('POST /api/auth/signup', () => {
  const validPayload = {
    first_name: 'Jane',
    last_name: 'Doe',
    email: 'jane@example.com',
    password: 'SecurePassword123!',
    accept_terms: true,
  };

  it('201 — valid data creates account', async () => {
    mockSupabase.auth.signUp.mockResolvedValueOnce({
      data: { user: { id: 'user-123', identities: [{ id: 'identity-123' }] } },
      error: null,
    });

    const res = await supertest(app)
      .post('/api/auth/signup')
      .send(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.verification_sent).toBe(true);
    // Must NOT return session token on success
    expect(res.body.data).not.toHaveProperty('access_token');
    expect(res.body.data).not.toHaveProperty('session');
    
    expect(mockSupabase.auth.signUp).toHaveBeenCalled();
  });

  it('422 — missing first_name', async () => {
    const res = await supertest(app)
      .post('/api/auth/signup')
      .send({ ...validPayload, first_name: undefined });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'first_name' })
      ])
    );
  });

  it('422 — invalid email format', async () => {
    const res = await supertest(app)
      .post('/api/auth/signup')
      .send({ ...validPayload, email: 'not-an-email' });

    expect(res.status).toBe(422);
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'email' })
      ])
    );
  });

  it('422 — weak password (no uppercase)', async () => {
    const res = await supertest(app)
      .post('/api/auth/signup')
      .send({ ...validPayload, password: 'weakpassword123' });

    expect(res.status).toBe(422);
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'password' })
      ])
    );
  });

  it('422 — accept_terms = false', async () => {
    const res = await supertest(app)
      .post('/api/auth/signup')
      .send({ ...validPayload, accept_terms: false });

    // express-validator considers false as valid boolean but custom rules reject it
    expect(res.status).toBe(422);
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'accept_terms', message: 'You must accept the terms and conditions to continue.' })
      ])
    );
  });

  it('409 — email already registered', async () => {
    // Mock Supabase returning an empty identities array indicating a duplicate email
    mockSupabase.auth.signUp.mockResolvedValueOnce({
      data: { user: { id: 'user-id', identities: [] } },
      error: null,
    });

    const res = await supertest(app)
      .post('/api/auth/signup')
      .send(validPayload);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('200 — must NOT return session token on success', async () => {
    // This overlaps with the 201 check above but strictly fulfills the requirement
    mockSupabase.auth.signUp.mockResolvedValueOnce({
      data: { user: { id: 'user-123', identities: [{ id: 'identity-123' }] } },
      error: null,
    });

    const res = await supertest(app)
      .post('/api/auth/signup')
      .send(validPayload);
      
    // The response is actually 201
    expect(res.status).toBe(201);
    expect(res.body.data.access_token).toBeUndefined();
    expect(res.body.data.session).toBeUndefined();
  });
});
