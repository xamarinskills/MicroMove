import { requireAuth } from '@/middleware/auth';
import { mockSupabase } from '../setup';

describe('Auth Middleware', () => {
  it('401 — no Authorization header', async () => {
    const req = { headers: {} } as any;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    const next = jest.fn();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: { code: 'UNAUTHENTICATED' } }));
  });

  it('401 — invalid token / Supabase error', async () => {
    const req = { headers: { authorization: 'Bearer invalid' } } as any;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    const next = jest.fn();

    mockSupabase.auth.getUser.mockResolvedValueOnce({
      data: { user: null },
      error: { message: 'Invalid token' }
    });

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('200 — valid session attaches user to request', async () => {
    const req = { headers: { authorization: 'Bearer valid.jwt' } } as any;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    const next = jest.fn();

    mockSupabase.auth.getUser.mockResolvedValueOnce({
      data: { user: { id: 'user-123', email: 'test@example.com' } },
      error: null
    });

    mockSupabase.db.single.mockResolvedValueOnce({
      data: { id: 'user-123', role: 'user', plan: 'free', display_name: 'Test' },
      error: null
    });

    await requireAuth(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user.id).toBe('user-123');
    expect(req.token).toBe('valid.jwt');
  });
});
