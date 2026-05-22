import { Router } from 'express';
import listRouter from './list';
import getByIdRouter from './getById';
import createRouter from './create';
import joinRouter from './join';
import updateProgressRouter from './updateProgress';
import myAssignmentsRouter from './myAssignments';
import leaderboardRouter from './leaderboard';

/**
 * Challenges router barrel
 *
 * Final route table (relative to /api/challenges):
 *   GET    /                          (optionalAuth)
 *   POST   /                          (requireAuth)
 *   GET    /my-assignments            (requireAuth)
 *   GET    /leaderboard/:template_id  (optionalAuth)
 *   GET    /:id                       (optionalAuth)
 *   POST   /:id/join                  (requireAuth)
 *   PATCH  /assignments/:id/progress  (requireAuth)
 */
const challengesRouter = Router();

// Static routes before parameters
challengesRouter.use('/my-assignments', myAssignmentsRouter);
challengesRouter.use('/leaderboard/:template_id', leaderboardRouter);
challengesRouter.use('/assignments/:id/progress', updateProgressRouter);

// Parameter routes
challengesRouter.use('/:id/join', joinRouter);
challengesRouter.use('/:id', getByIdRouter);

// Base routes
challengesRouter.use('/', createRouter);
challengesRouter.use('/', listRouter);

export default challengesRouter;
