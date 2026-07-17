import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { createClient } from '@supabase/supabase-js';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter, generalLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

// Helper for default settings payload
const DEFAULT_SCHEDULE_SETTINGS = {
  work_start: '09:00',
  work_end: '18:00',
  break_interval_min: 45,
  break_duration_min: 5,
  notif_ex: true,
  notif_pos: true,
  notif_hyd: true,
  notif_eye: true,
  notif_eod: true,
  notif_morn: false,
  notif_hrv: false,
  preferences: {
    active_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    sound_mode: 'on',
    volume: 60,
    theme: 'chime',
    voice: false,
    dimming: false,
    preview: true,
    dnd_calendar: true,
    dnd_typing: true,
    dnd_focus: false,
    dnd_manual: false,
    dnd_duration: 30,
    notif_style: 'widget',
    allow_snooze: true,
    snooze_min: 5,
    snooze_max: 2,
  }
};

/**
 * @swagger
 * /api/schedule/sessions:
 *   post:
 *     summary: Create an ad-hoc break session
 *     description: Creates a new session entry for an exercise in scheduled_sessions. Returns the session object.
 *     tags:
 *       - Schedule
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - exercise_id
 *             properties:
 *               exercise_id:
 *                 type: string
 *                 format: uuid
 *               status:
 *                 type: string
 *                 enum: [scheduled, in_progress, completed]
 *                 default: scheduled
 *               scheduled_at:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Session created successfully.
 *       400:
 *         description: Validation error.
 *       404:
 *         description: Exercise not found.
 *       500:
 *         description: Internal server error.
 */
router.post(
  '/sessions',
  writeLimiter,
  requireAuth,
  [
    body('exercise_id')
      .isUUID()
      .withMessage('exercise_id must be a valid UUID'),
    body('status')
      .optional()
      .isIn(['scheduled', 'in_progress', 'completed'])
      .withMessage('status must be scheduled, in_progress, or completed'),
    body('scheduled_at')
      .optional()
      .isISO8601()
      .withMessage('scheduled_at must be a valid ISO 8601 timestamp'),
    body('completed_at')
      .optional()
      .isISO8601()
      .withMessage('completed_at must be a valid ISO 8601 timestamp'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { exercise_id, status = 'scheduled', scheduled_at = new Date().toISOString(), completed_at } = req.body;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // 1. Look up the exercise to get its name and default duration
      const { data: exercise, error: exErr } = await userClient
        .from('exercises')
        .select('name, duration_sec')
        .eq('id', exercise_id)
        .single();

      if (exErr || !exercise) {
        logger.error('Failed to resolve exercise for ad-hoc session', { error: exErr, exercise_id });
        return error(res, 'Exercise not found', 404, ErrorCodes.NOT_FOUND);
      }

      const durationMin = Math.max(1, Math.round((exercise.duration_sec || 120) / 60));

      // 2. Insert into scheduled_sessions
      const sessionData: Record<string, unknown> = {
        user_id: userId,
        title: exercise.name,
        scheduled_at,
        duration_min: durationMin,
        status,
        metadata: { exercise_id },
        ...(completed_at ? { completed_at } : {}),
      };

      const { data: session, error: dbErr } = await userClient
        .from('scheduled_sessions')
        .insert(sessionData)
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to create scheduled session', { error: dbErr, userId });
        return error(res, 'Failed to create scheduled session', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, session, 'Scheduled session created successfully', 201);
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/schedule/sessions/:id/exercises
 *
 * Inserts a session_exercises row linking the session to its exercise.
 * This is the CRITICAL fix — session_exercises table was at 0 rows because
 * no INSERT was ever made when a session started.
 *
 * Must be called immediately after creating the scheduled_sessions row.
 */
router.post(
  '/sessions/:id/exercises',
  writeLimiter,
  requireAuth,
  [
    body('exercise_id')
      .isUUID()
      .withMessage('exercise_id must be a valid UUID'),
    body('sort_order')
      .optional()
      .isInt({ min: 0 })
      .withMessage('sort_order must be a non-negative integer'),
    body('duration_sec')
      .optional()
      .isInt({ min: 1 })
      .withMessage('duration_sec must be a positive integer'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sessionId = req.params.id;
      const userId = req.user!.id;
      const { exercise_id, sort_order = 0, duration_sec } = req.body;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } },
      );

      // Verify the session belongs to this user
      const { data: session, error: sessionErr } = await userClient
        .from('scheduled_sessions')
        .select('id, user_id')
        .eq('id', sessionId)
        .eq('user_id', userId)
        .single();

      if (sessionErr || !session) {
        return error(res, 'Session not found', 404, ErrorCodes.NOT_FOUND);
      }

      // Fetch exercise duration if not provided
      let exerciseDuration = duration_sec;
      if (!exerciseDuration) {
        const { data: ex } = await userClient
          .from('exercises')
          .select('duration_sec')
          .eq('id', exercise_id)
          .single();
        exerciseDuration = ex?.duration_sec ?? 90;
      }

      const { data: sessionEx, error: insertErr } = await userClient
        .from('session_exercises')
        .insert({
          session_id: sessionId,
          exercise_id,
          sort_order,
          duration_sec: exerciseDuration,
          completed: false,
        })
        .select()
        .single();

      if (insertErr) {
        logger.error('Failed to insert session_exercises row', {
          error: insertErr,
          sessionId,
          exercise_id,
        });
        return error(
          res,
          'Failed to attach exercise to session',
          500,
          ErrorCodes.INTERNAL_ERROR,
        );
      }

      return success(res, sessionEx, 'Exercise attached to session', 201);
    } catch (err) {
      return next(err);
    }
  },
);

/**
 * GET /api/schedule/settings
 */
router.get(
  '/settings',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .select('*')
        .eq('id', userId)
        .single();

      if (dbErr && dbErr.code !== 'PGRST116') {
        logger.error('Failed to fetch schedule settings', { error: dbErr, userId });
        return error(res, 'Failed to retrieve schedule settings', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (!data) {
        return success(res, { id: userId, ...DEFAULT_SCHEDULE_SETTINGS }, 'Default schedule settings');
      }

      const preferences = data.preferences || {};

      const payload = {
        id: userId,
        work_start: data.work_start ? data.work_start.substring(0, 5) : '09:00',
        work_end: data.work_end ? data.work_end.substring(0, 5) : '18:00',
        break_interval_min: data.break_interval_min || 45,
        break_duration_min: data.break_duration_min || 5,
        notif_ex: preferences.notif_ex !== undefined ? preferences.notif_ex : true,
        notif_pos: preferences.notif_pos !== undefined ? preferences.notif_pos : true,
        notif_hyd: preferences.notif_hyd !== undefined ? preferences.notif_hyd : true,
        notif_eye: preferences.notif_eye !== undefined ? preferences.notif_eye : true,
        notif_eod: preferences.notif_eod !== undefined ? preferences.notif_eod : true,
        notif_morn: preferences.notif_morn !== undefined ? preferences.notif_morn : false,
        notif_hrv: preferences.notif_hrv !== undefined ? preferences.notif_hrv : false,
        preferences: {
          active_days: preferences.active_days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          sound_mode: preferences.sound_mode || 'on',
          volume: preferences.volume !== undefined ? preferences.volume : 60,
          theme: preferences.theme || 'chime',
          voice: preferences.voice !== undefined ? preferences.voice : false,
          dimming: preferences.dimming !== undefined ? preferences.dimming : false,
          preview: preferences.preview !== undefined ? preferences.preview : true,
          dnd_calendar: preferences.dnd_calendar !== undefined ? preferences.dnd_calendar : true,
          dnd_typing: preferences.dnd_typing !== undefined ? preferences.dnd_typing : true,
          dnd_focus: preferences.dnd_focus !== undefined ? preferences.dnd_focus : false,
          dnd_manual: preferences.dnd_manual !== undefined ? preferences.dnd_manual : false,
          dnd_duration: preferences.dnd_duration !== undefined ? preferences.dnd_duration : 30,
          notif_style: preferences.notif_style || 'widget',
          allow_snooze: preferences.allow_snooze !== undefined ? preferences.allow_snooze : true,
          snooze_min: preferences.snooze_min !== undefined ? preferences.snooze_min : 5,
          snooze_max: preferences.snooze_max !== undefined ? preferences.snooze_max : 2,
        }
      };

      return success(res, payload, 'Schedule settings retrieved');
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PATCH /api/schedule/settings
 */
router.patch(
  '/settings',
  writeLimiter,
  requireAuth,
  [
    body('work_start').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Must be HH:mm format'),
    body('work_end').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Must be HH:mm format'),
    body('break_interval_min').optional().isInt({ min: 10, max: 120 }),
    body('break_duration_min').optional().isInt({ min: 1, max: 30 }),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Get current settings first to merge preferences
      const { data: currentSettings, error: getErr } = await userClient
        .from('user_settings')
        .select('*')
        .eq('id', userId)
        .single();

      if (getErr && getErr.code !== 'PGRST116') {
        logger.error('Failed to retrieve settings before update', { error: getErr.message, userId });
        return error(res, 'Failed to update schedule settings', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const currentPrefs = currentSettings?.preferences || {};

      // ── SECURITY: Explicitly whitelist allowed fields ──
      const { 
        work_start, 
        work_end, 
        break_interval_min, 
        break_duration_min,
        notif_ex,
        notif_pos,
        notif_hyd,
        notif_eye,
        notif_eod,
        notif_morn,
        notif_hrv,
        preferences
      } = req.body;

      const updates: Record<string, unknown> = {};
      if (work_start !== undefined) updates.work_start = work_start;
      if (work_end !== undefined) updates.work_end = work_end;
      if (break_interval_min !== undefined) updates.break_interval_min = break_interval_min;
      if (break_duration_min !== undefined) updates.break_duration_min = break_duration_min;

      // Check cross-field validation
      const finalStart = work_start !== undefined ? work_start : currentSettings?.work_start;
      const finalEnd = work_end !== undefined ? work_end : currentSettings?.work_end;
      if (finalStart && finalEnd && finalStart >= finalEnd) {
        return error(res, 'work_end must be later than work_start', 400, ErrorCodes.VALIDATION_ERROR);
      }

      // Merge and construct the new preferences object
      const mergedPrefs = {
        ...currentPrefs,
        ...(preferences || {}),
        notif_ex: notif_ex !== undefined ? notif_ex : (currentPrefs.notif_ex ?? true),
        notif_pos: notif_pos !== undefined ? notif_pos : (currentPrefs.notif_pos ?? true),
        notif_hyd: notif_hyd !== undefined ? notif_hyd : (currentPrefs.notif_hyd ?? true),
        notif_eye: notif_eye !== undefined ? notif_eye : (currentPrefs.notif_eye ?? true),
        notif_eod: notif_eod !== undefined ? notif_eod : (currentPrefs.notif_eod ?? true),
        notif_morn: notif_morn !== undefined ? notif_morn : (currentPrefs.notif_morn ?? false),
        notif_hrv: notif_hrv !== undefined ? notif_hrv : (currentPrefs.notif_hrv ?? false),
      };

      updates.preferences = mergedPrefs;

      const { data, error: dbErr } = await userClient
        .from('user_settings')
        .upsert({ id: userId, ...updates }, { onConflict: 'id' })
        .select()
        .single();

      if (dbErr) {
        logger.error('Failed to update schedule settings in DB', { error: dbErr.message, userId });
        return error(res, 'Failed to update schedule settings', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // ── Sync timezone to profiles.timezone so DB triggers use the correct locale ──
      // DB triggers (hydration, streaks, badges) read from profiles.timezone,
      // not from the preferences JSONB. We keep them in sync here on every save.
      const incomingTimezone = mergedPrefs.timezone;
      if (incomingTimezone && typeof incomingTimezone === 'string') {
        const { error: tzErr } = await userClient
          .from('profiles')
          .update({ timezone: incomingTimezone })
          .eq('id', userId);

        if (tzErr) {
          // Non-fatal: log but don't fail the request — settings were saved successfully
          logger.warn('Failed to sync timezone to profiles', { error: tzErr.message, userId, timezone: incomingTimezone });
        }
      }

      // Return matching payload
      const returnPayload = {
        id: userId,
        work_start: data.work_start ? data.work_start.substring(0, 5) : '09:00',
        work_end: data.work_end ? data.work_end.substring(0, 5) : '18:00',
        break_interval_min: data.break_interval_min || 45,
        break_duration_min: data.break_duration_min || 5,
        notif_ex: mergedPrefs.notif_ex,
        notif_pos: mergedPrefs.notif_pos,
        notif_hyd: mergedPrefs.notif_hyd,
        notif_eye: mergedPrefs.notif_eye,
        notif_eod: mergedPrefs.notif_eod,
        notif_morn: mergedPrefs.notif_morn,
        notif_hrv: mergedPrefs.notif_hrv,
        preferences: mergedPrefs
      };

      return success(res, returnPayload, 'Schedule settings updated');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;

