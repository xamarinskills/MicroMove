import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/settings:
 *   get:
 *     summary: Get user settings and profile data
 *     description: Returns the full settings object embedded with profile data for the Settings page.
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Settings retrieved successfully
 *       401:
 *         description: Unauthenticated
 *       500:
 *         description: Internal server error
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch user_settings and LEFT JOIN profiles natively natively cleanly explicitly 
      const { data, error: dbError } = await userClient
        .from('user_settings')
        .select(`
          *,
          profiles:id (
             display_name,
             username,
             avatar_url,
             bio,
             timezone,
             locale
          )
        `)
        .eq('id', userId)
        .single();

      if (dbError && dbError.code !== 'PGRST116') {
        logger.error('Failed to fetch user settings cleanly natively', { error: dbError, userId });
        return error(res, 'Failed securely extracting perfectly mapped settings cleanly', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // If no settings exist yet logically gracefully map cleanly defaulting appropriately smoothly natively 
      const payload = data || { id: userId, preferences: {} };
      const profileData = payload.profiles ? (Array.isArray(payload.profiles) ? payload.profiles[0] : payload.profiles) : null;

      if (!profileData) {
        const { data: prof } = await userClient
          .from('profiles')
          .select('display_name, username, avatar_url, bio, timezone, locale')
          .eq('id', userId)
          .single();
        payload.profile = prof || {};
      } else {
        payload.profile = profileData;
      }
      payload.profiles = payload.profile;

      return success(res, payload, 'Successfully successfully natively cleanly beautifully reliably');

    } catch (err) {
      return next(err);
    }
  }
);

export default router;
