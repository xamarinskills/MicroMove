import { Router } from 'express';
import overviewRouter       from './overview';
import streakCalendarRouter from './streakCalendar';
import sessionStartRouter   from './sessionStart';
import sessionCompleteRouter from './sessionComplete';
import painScoreRouter      from './painScore';
import painLogsRouter       from './painLogs';
import realtimeConfigRouter from './realtimeConfig';

/**
 * Dashboard router barrel
 *
 * Final route table (relative to /api/dashboard):
 *   GET    /                            requireAuth — RPC overview
 *   GET    /streak/calendar             requireAuth — calendar tiles
 *   PATCH  /sessions/:id/start         requireAuth — start session
 *   PATCH  /sessions/:id/complete      requireAuth — complete session
 *   POST   /pain-score                 requireAuth — log pain entry
 *   GET    /pain-logs                  requireAuth, basic+ only
 *   GET    /realtime-config            requireAuth — channel definitions
 *
 * Static paths are mounted before parameterised routes.
 */
const dashboardRouter = Router();

dashboardRouter.use('/streak/calendar',          streakCalendarRouter);
dashboardRouter.use('/sessions/:id/start',       sessionStartRouter);
dashboardRouter.use('/sessions/:id/complete',    sessionCompleteRouter);
dashboardRouter.use('/pain-score',               painScoreRouter);
dashboardRouter.use('/pain-logs',                painLogsRouter);
dashboardRouter.use('/realtime-config',          realtimeConfigRouter);

// Base route last — comes after all named paths
dashboardRouter.use('/', overviewRouter);

export default dashboardRouter;
