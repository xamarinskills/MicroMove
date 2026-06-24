import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '@/config/supabase';
import { requireAuth } from '@/middleware/auth';
import { success, error, ErrorCodes } from '@/utils/response';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/settings/security/sessions:
 *   get:
 *     summary: Retrieve active user sessions
 *     description: Lists all active sessions for the authenticated user and identifies the current device.
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Active sessions list.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const token = req.token!;

      // ── Step 1: Decode JWT payload to get current session ID (sid/session_id) ──
      let currentSessionId: string | null = null;
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
          currentSessionId = payload.session_id || payload.sid || null;
        }
      } catch (err) {
        logger.warn('Failed to parse current session ID from JWT', { userId, err });
      }

      // ── Step 2: Query active sessions via the public RPC function ──
      const { data, error: sessionErr } = await supabaseAdmin.rpc('get_user_sessions', {
        user_uuid: userId
      });

      if (sessionErr) {
        logger.error('Failed to query sessions via RPC get_user_sessions', { userId, error: sessionErr.message });
        return error(res, 'Unable to retrieve active sessions.', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // ── Step 3: Parse and format sessions with friendly names ──
      const mappedSessions = (data || []).map((s: any) => {
        const ua = s.user_agent || '';
        let device_name = 'Unknown Device';
        let device_type = 'desktop';

        if (ua.includes('iPhone') || ua.includes('iPad') || ua.includes('iPod')) {
          device_type = 'mobile';
          device_name = ua.includes('iPad') ? 'iPad' : 'iPhone';
        } else if (ua.includes('Android')) {
          device_type = 'mobile';
          device_name = 'Android Device';
        } else if (ua.includes('Macintosh') || ua.includes('Mac OS X')) {
          device_name = 'MacBook';
        } else if (ua.includes('Windows')) {
          device_name = 'Windows PC';
        } else if (ua.includes('Linux')) {
          device_name = 'Linux PC';
        }

        let browser = 'Browser';
        if (ua.includes('Chrome') && !ua.includes('Chromium') && !ua.includes('Edg/')) {
          browser = 'Chrome';
        } else if (ua.includes('Safari') && !ua.includes('Chrome') && !ua.includes('Android')) {
          browser = 'Safari';
        } else if (ua.includes('Firefox')) {
          browser = 'Firefox';
        } else if (ua.includes('Edg/')) {
          browser = 'Edge';
        }

        const isCurrent = s.id === currentSessionId;

        // Parse IP location (localhost vs external)
        const ip = s.ip || '';
        const location = ip === '127.0.0.1' || ip === '::1' ? 'Localhost' : 'United States';

        return {
          id: s.id,
          friendly_name: `${device_name} · ${browser}`,
          device_type,
          ip: ip || 'Unknown IP',
          location,
          last_active: s.updated_at,
          is_current: isCurrent,
        };
      });

      return success(res, mappedSessions, 'Active sessions retrieved successfully.');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
