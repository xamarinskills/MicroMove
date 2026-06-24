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

describe('Conditions Route Integration Tests', () => {
  beforeAll(() => {
    (mockSupabase.db as any).order = jest.fn<any>();
  });

  beforeEach(() => {
    // Reset all mock implementations to default chain behavior
    mockSupabase.db.select.mockReturnValue(mockSupabase.db);
    mockSupabase.db.insert.mockReturnValue(mockSupabase.db);
    mockSupabase.db.update.mockReturnValue(mockSupabase.db);
    mockSupabase.db.upsert.mockReturnValue(mockSupabase.db);
    mockSupabase.db.delete.mockReturnValue(mockSupabase.db);
    mockSupabase.db.eq.mockReturnValue(mockSupabase.db);
    mockSupabase.db.neq.mockReturnValue(mockSupabase.db);
    (mockSupabase.db as any).order.mockReturnValue(mockSupabase.db);
    
    mockSupabase.db.single.mockReset();
    mockSupabase.db.maybeSingle.mockReset();
  });

  describe('GET /api/conditions', () => {
    it('GET 200 — retrieves list of conditions successfully', async () => {
      (mockSupabase.db as any).order.mockResolvedValueOnce({
        data: [
          {
            id: 'c1',
            name: 'Tech Neck',
            slug: 'tech-neck',
            description: 'Neck strain from looking down',
            body_region: 'neck',
          }
        ],
        error: null,
      });

      const res = await supertest(app).get('/api/conditions');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conditions).toBeInstanceOf(Array);
      expect(res.body.data.conditions[0].name).toBe('Tech Neck');
    });

    it('GET 500 — handles database error gracefully', async () => {
      (mockSupabase.db as any).order.mockResolvedValueOnce({
        data: null,
        error: { message: 'Database error' },
      });

      const res = await supertest(app).get('/api/conditions');

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INTERNAL_ERROR');
    });
  });

  describe('GET /api/conditions/:slug', () => {
    it('GET 200 — retrieves single condition with restrictions', async () => {
      mockSupabase.db.single.mockResolvedValueOnce({
        data: {
          id: 'c1',
          name: 'Tech Neck',
          slug: 'tech-neck',
        },
        error: null,
      });

      // Mock .eq to return the restrictions data when queried for condition_id
      mockSupabase.db.eq.mockImplementation((column: string, _value: any) => {
        if (column === 'condition_id') {
          return Promise.resolve({
            data: [
              {
                is_blocked: false,
                exercises: {
                  id: 'e1',
                  name: 'Chin Tuck',
                  slug: 'chin-tuck',
                  duration_sec: 60,
                  metadata: { emoji: '🦒' }
                }
              },
              {
                is_blocked: true,
                exercises: {
                  id: 'e2',
                  name: 'Overhead Press',
                  slug: 'overhead-press',
                  duration_sec: 120,
                  metadata: { emoji: '🏋️' }
                }
              }
            ],
            error: null,
          }) as any;
        }
        return mockSupabase.db;
      });

      const res = await supertest(app).get('/api/conditions/tech-neck');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Tech Neck');
      expect(res.body.data.safe_exercises).toHaveLength(1);
      expect(res.body.data.safe_exercises[0].name).toBe('Chin Tuck');
      expect(res.body.data.blocked_exercises).toHaveLength(1);
      expect(res.body.data.blocked_exercises[0].name).toBe('Overhead Press');
    });

    it('GET 404 — returns 404 if condition slug does not exist', async () => {
      mockSupabase.db.single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Not found' },
      });

      const res = await supertest(app).get('/api/conditions/invalid-slug');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('POST /api/conditions/user', () => {
    it('POST 201 — successfully tracks a condition', async () => {
      mockSupabase.db.single.mockResolvedValueOnce({
        data: {
          id: 'uc-123',
          user_id: 'user-123',
          condition_id: '5f995cf3-6891-4a3f-8383-ebce1fa4a05b',
          severity: 'moderate',
          is_active: true
        },
        error: null,
      });

      const res = await supertest(app)
        .post('/api/conditions/user')
        .send({
          condition_id: '5f995cf3-6891-4a3f-8383-ebce1fa4a05b',
          severity: 'moderate',
          notes: 'Hurts after screen time'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.condition_id).toBe('5f995cf3-6891-4a3f-8383-ebce1fa4a05b');
    });

    it('POST 422 — fails validation with invalid UUID or severity', async () => {
      const res = await supertest(app)
        .post('/api/conditions/user')
        .send({
          condition_id: 'invalid-uuid',
          severity: 'invalid-severity'
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('DELETE /api/conditions/user/:id', () => {
    it('DELETE 200 — successfully soft-deletes (archives) a tracked condition', async () => {
      mockSupabase.db.single.mockResolvedValueOnce({
        data: {
          id: 'uc-123',
          is_active: false
        },
        error: null,
      });

      const res = await supertest(app)
        .delete('/api/conditions/user/5f995cf3-6891-4a3f-8383-ebce1fa4a05b');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.is_active).toBe(false);
    });

    it('DELETE 404 — returns error if condition does not exist or user lacks ownership', async () => {
      mockSupabase.db.single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Not found' },
      });

      const res = await supertest(app)
        .delete('/api/conditions/user/5f995cf3-6891-4a3f-8383-ebce1fa4a05b');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });
});
