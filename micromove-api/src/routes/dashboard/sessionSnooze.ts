import { Router, Request, Response, NextFunction } from 'express';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

router.patch(
  '/',
  writeLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sessionId = req.params.id;
      const userId = req.user!.id;
      const snoozeMinutes = parseInt(req.body?.minutes || '10', 10);

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const { data: session, error: fetchErr } = await userClient
        .from('scheduled_sessions')
        .select('id, user_id, status, scheduled_at')
        .eq('id', sessionId)
        .maybeSingle();

      if (fetchErr || !session) {
        return error(res, 'Session not found', 404, ErrorCodes.NOT_FOUND);
      }

      if (session.user_id !== userId) {
        return error(res, 'You do not have permission to snooze this session', 403, ErrorCodes.FORBIDDEN);
      }

      const currentScheduled = new Date(session.scheduled_at).getTime();
      const newScheduled = new Date(currentScheduled + snoozeMinutes * 60 * 1000).toISOString();

      const { data: updated, error: updateErr } = await userClient
        .from('scheduled_sessions')
        .update({ scheduled_at: newScheduled })
        .eq('id', sessionId)
        .select()
        .single();

      if (updateErr) {
        logger.error('Failed to snooze session', { error: updateErr, sessionId, userId });
        return error(res, 'Failed to snooze session', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, updated, `Session snoozed by ${snoozeMinutes} minutes`);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
