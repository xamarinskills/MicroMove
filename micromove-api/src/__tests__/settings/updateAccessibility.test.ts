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

describe('PATCH /api/settings/accessibility', () => {
  it('PATCH 200 — successfully updates and syncs accessibility preferences', async () => {
    // Mock the initial GET for existing preferences
    mockSupabase.db.maybeSingle.mockResolvedValueOnce({
      data: { preferences: { existing_key: 'value' } },
      error: null,
    });
    // Mock the upsert result
    mockSupabase.db.single.mockResolvedValueOnce({
      data: {
        preferences: {
          existing_key: 'value',
          reduce_motion: true,
          high_contrast: true,
          volume: 80,
          color_blind: true,
          custom_cursor: false,
          audio_voice: 'Voice (EN-US)',
          keyboard_shortcuts: true,
          screen_reader: false
        }
      },
      error: null,
    });

    const res = await supertest(app)
      .patch('/api/settings/accessibility')
      .send({
        reduce_motion: true,
        high_contrast: true,
        volume: 80,
        color_blind: true,
        custom_cursor: false,
        audio_voice: 'Voice (EN-US)',
        keyboard_shortcuts: true,
        screen_reader: false
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.preferences.reduce_motion).toBe(true);
    expect(res.body.data.preferences.high_contrast).toBe(true);
    expect(res.body.data.preferences.volume).toBe(80);
    expect(res.body.data.preferences.audio_voice).toBe('Voice (EN-US)');
  });

  it('PATCH 422 — fails validation with invalid volume values', async () => {
    const res = await supertest(app)
      .patch('/api/settings/accessibility')
      .send({ volume: 150 });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('PATCH 422 — fails validation with invalid audio voice values', async () => {
    const res = await supertest(app)
      .patch('/api/settings/accessibility')
      .send({ audio_voice: 'Invalid Accent' });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('PATCH 400 — returns NO_FIELDS when no accessibility fields are provided', async () => {
    const res = await supertest(app)
      .patch('/api/settings/accessibility')
      .send({ unrelated_field: 'value' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NO_FIELDS');
  });
});
