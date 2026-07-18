import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';
import { supabaseAdmin } from '@/config/supabase';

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

      // Fetch user_settings and LEFT JOIN profiles natively natively cleanly explicitly 
      const { data, error: dbError } = await supabaseAdmin
        .from('user_settings')
        .select(`
          *,
          profiles (
             display_name,
             username,
             avatar_url,
             bio,
             timezone,
             locale,
             first_name,
             last_name,
             department,
             phone,
             job_title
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
        const { data: prof } = await supabaseAdmin
          .from('profiles')
          .select('display_name, username, avatar_url, bio, timezone, locale, first_name, last_name, department, phone, job_title')
          .eq('id', userId)
          .single();
        payload.profile = prof || {};
      } else {
        payload.profile = profileData;
      }
      payload.profiles = payload.profile;

      // Inject the real auth email — profiles table has no email column,
      // the source of truth is auth.users.
      try {
        const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId);
        if (authUser?.user?.email) {
          payload.profile = { ...payload.profile, email: authUser.user.email };
          payload.profiles = payload.profile;
        }
      } catch (_) {
        // Non-fatal — email will be missing from profile but everything else loads fine
      }

      const formatTime = (t: string | null) => {
        if (!t) return null;
        const match = t.match(/^(\d{2}:\d{2})/);
        return match ? match[1] : t;
      };

      // Construct standard mapped notifications object for frontend binding
      payload.notifications = {
        notif_breaks: payload.notif_breaks ?? true,
        notif_reminders: payload.notif_reminders ?? true,
        notif_achievements: payload.notif_achievements ?? true,
        notif_coach_msgs: payload.notif_coach_msgs ?? true,
        notif_quiet_start: formatTime(payload.notif_quiet_start) || "18:00",
        notif_quiet_end: formatTime(payload.notif_quiet_end) || "09:00",
        ...(payload.preferences?.notifications || {})
      };

      // Construct standard mapped appearance and accessibility objects for frontend binding
      payload.appearance = {
        theme: payload.theme || payload.preferences?.theme || 'dark',
        accent: payload.accent_color || payload.preferences?.accent_color || '#C8F135',
        compact_layout: payload.preferences?.compact_layout ?? false,
        animations: payload.preferences?.animations ?? true,
        font_size: payload.preferences?.font_size || 14
      };

      payload.accessibility = {
        reduce_motion: payload.reduce_motion ?? payload.preferences?.reduce_motion ?? false,
        high_contrast: payload.high_contrast ?? payload.preferences?.high_contrast ?? false,
        color_blind: payload.preferences?.color_blind ?? false,
        custom_cursor: payload.preferences?.custom_cursor ?? true,
        audio_voice: payload.preferences?.audio_voice || "Off",
        keyboard_shortcuts: payload.preferences?.keyboard_shortcuts ?? true,
        screen_reader: payload.preferences?.screen_reader ?? false,
      };

      // ── Integrations Section Mappings ──
      const { data: userIntegrations } = await supabaseAdmin
        .from('user_integrations')
        .select('provider')
        .eq('user_id', userId)
        .eq('is_connected', true);

      const connectedProviders = [];
      const hasGoogle = userIntegrations?.some((ui: any) => ui.provider === 'google') ?? false;
      if (hasGoogle) {
        connectedProviders.push('calendar');
      }

      // Fetch the authenticated Google email from credentials
      let googleEmail = 'Not Connected';
      if (hasGoogle) {
        const { data: googleCreds } = await supabaseAdmin
          .from('integration_credentials')
          .select('external_user_id')
          .eq('user_id', userId)
          .maybeSingle();
        if (googleCreds?.external_user_id) {
          googleEmail = googleCreds.external_user_id;
        }
      }

      payload.integrations = {
        connections: connectedProviders,
        googleEmail
      };

      // Construct exercise preferences from stored JSONB fields → frontend shape
      const prefs = payload.preferences || {};

      // Difficulty: prefer the full multi-select array (preferred_difficulties),
      // fall back to single value (preferred_difficulty) for backward compat
      let difficultyArr: string[];
      if (Array.isArray(prefs.preferred_difficulties) && prefs.preferred_difficulties.length > 0) {
        difficultyArr = prefs.preferred_difficulties.map(
          (d: string) => d.charAt(0).toUpperCase() + d.slice(1)
        );
      } else if (prefs.preferred_difficulty) {
        const d = prefs.preferred_difficulty;
        difficultyArr = [d.charAt(0).toUpperCase() + d.slice(1)];
      } else {
        difficultyArr = ['Beginner'];
      }

      payload.exercises = {
        categories: prefs.preferred_categories ?? ['Neck & Shoulders', 'Wrists & Hands', 'Full Body Reset'],
        difficulty: difficultyArr,
        audio_cues: prefs.audio_coaching_enabled ?? false,
        position: prefs.exercise_position ?? ['Seated'],
        randomise: prefs.exercise_randomise ?? true,
        pain_areas: prefs.pain_areas ?? [],
      };

      payload.preferences = {
        ...(payload.preferences || {}),
        font_size: payload.preferences?.font_size || 14
      };

      return success(res, payload, 'Successfully successfully natively cleanly beautifully reliably');

    } catch (err) {
      return next(err);
    }
  }
);

export default router;
