import { jest } from '@jest/globals';

jest.mock('@/middleware/auth', () => ({
  requireAuth: jest.fn((req: any, _res: any, next: any) => {
    req.user = { id: 'user-123', email: 'test@example.com', role: 'user', plan: 'free', display_name: 'Test' };
    // A mock JWT token structure with session_id/sid
    req.token = 'header.' + Buffer.from(JSON.stringify({ session_id: 'session-current' })).toString('base64') + '.signature';
    next();
  }),
  optionalAuth: jest.fn((_req: any, _res: any, next: any) => next()),
}));

import supertest from 'supertest';
import { createApp } from '@/app';
import { mockSupabase } from '../setup';

const app = createApp();

describe('Active Sessions Endpoints', () => {
  describe('GET /api/settings/security/sessions', () => {
    it('GET 200 — successfully lists mapped active sessions', async () => {
      // Mock get_user_sessions RPC returning list of sessions
      mockSupabase.rpc.mockResolvedValueOnce({
        data: [
          {
            id: 'session-current',
            user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            ip: '127.0.0.1',
            updated_at: '2026-06-23T12:00:00Z',
          },
          {
            id: 'session-other',
            user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
            ip: '8.8.8.8',
            updated_at: '2026-06-23T11:00:00Z',
          }
        ],
        error: null,
      });

      const res = await supertest(app)
        .get('/api/settings/security/sessions');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);

      // Check browser and device parsing
      const current = res.body.data.find((s: any) => s.id === 'session-current');
      expect(current.friendly_name).toBe('MacBook · Chrome');
      expect(current.device_type).toBe('desktop');
      expect(current.ip).toBe('127.0.0.1');
      expect(current.is_current).toBe(true);
      expect(current.location).toBe('Localhost');

      const other = res.body.data.find((s: any) => s.id === 'session-other');
      expect(other.friendly_name).toBe('iPhone · Safari');
      expect(other.device_type).toBe('mobile');
      expect(other.ip).toBe('8.8.8.8');
      expect(other.is_current).toBe(false);
      expect(other.location).toBe('United States');
    });

    it('GET 500 — handles RPC database errors gracefully', async () => {
      mockSupabase.rpc.mockResolvedValueOnce({
        data: null,
        error: { message: 'Database failure' } as any,
      });

      const res = await supertest(app)
        .get('/api/settings/security/sessions');

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });
  });

  describe('DELETE /api/settings/security/sessions/:id', () => {
    it('DELETE 200 — successfully revokes a session owned by user', async () => {
      // Mock listing user sessions to verify ownership
      mockSupabase.rpc.mockResolvedValueOnce({
        data: [
          { id: 'session-other', user_agent: 'Firefox', ip: '127.0.0.1', updated_at: '2026-06-23T12:00:00Z' }
        ],
        error: null,
      });

      // Mock revoke session RPC call (success)
      mockSupabase.rpc.mockResolvedValueOnce({
        data: true,
        error: null,
      });

      const res = await supertest(app)
        .delete('/api/settings/security/sessions/session-other');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockSupabase.rpc).toHaveBeenNthCalledWith(1, 'get_user_sessions', { user_uuid: 'user-123' });
      expect(mockSupabase.rpc).toHaveBeenNthCalledWith(2, 'revoke_user_session', { session_uuid: 'session-other' });
    });

    it('DELETE 403 — prevents revoking sessions that do not belong to the user', async () => {
      // Mock listing user sessions (target session is not in list)
      mockSupabase.rpc.mockResolvedValueOnce({
        data: [
          { id: 'session-mine', user_agent: 'Firefox', ip: '127.0.0.1', updated_at: '2026-06-23T12:00:00Z' }
        ],
        error: null,
      });

      const res = await supertest(app)
        .delete('/api/settings/security/sessions/session-someone-elses');

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });
});
