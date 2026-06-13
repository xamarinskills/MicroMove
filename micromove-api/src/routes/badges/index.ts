import { Router } from 'express';
import listRouter from './list';
import userBadgesRouter from './userBadges';
import unnotifiedRouter from './unnotified';
import notifyRouter from './notify';
import leaderboardRouter from './leaderboard';

/**
 * Badges router barrel — mounts all badge sub-routes.
 *
 * Final route table (relative to /api/badges):
 *   GET  /                          public
 *   GET  /user                      requireAuth
 *   GET  /user/unnotified           requireAuth
 *   POST /user/:badge_id/notify     requireAuth (writeLimiter)
 *   GET  /leaderboard               optionalAuth
 *
 * IMPORTANT ordering:
 *   - /leaderboard before /:badge_id so it is not swallowed by the param route
 *   - /user/unnotified before /user so the static path wins
 */
const badgesRouter = Router();

badgesRouter.use('/leaderboard', leaderboardRouter);

// /user/unnotified must sit above /user to prevent the GET /user handler
// from catching `unnotified` as a dynamic segment
badgesRouter.use('/user/unnotified', unnotifiedRouter);
badgesRouter.use('/user/:badge_id/notify', notifyRouter);
badgesRouter.use('/user', userBadgesRouter);

badgesRouter.use('/', listRouter);

export default badgesRouter;
