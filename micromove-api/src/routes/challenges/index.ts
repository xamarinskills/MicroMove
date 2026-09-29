import { Router } from 'express';
import listRouter from './list';
import getByIdRouter from './getById';
import createRouter from './create';
import joinRouter from './join';
import updateProgressRouter from './updateProgress';
import myAssignmentsRouter from './myAssignments';
import leaderboardRouter from './leaderboard';
import invitesRouter from './invites';
import historyRouter from './history';

/**
 * Challenges router barrel
 *
 * Route table (relative to /api/challenges):
 *   GET    /                            (optionalAuth) — browse catalogue
 *   POST   /                            (requireAuth)  — create challenge
 *   GET    /my-assignments              (requireAuth)  — active challenges
 *   GET    /history                     (requireAuth)  — completed/abandoned
 *   GET    /invites                     (requireAuth)  — pending invites
 *   PATCH  /invites/:id                 (requireAuth)  — accept/decline invite
 *   GET    /leaderboard/:template_id    (optionalAuth) — leaderboard
 *   GET    /:id                         (optionalAuth) — challenge detail
 *   POST   /:id/join                    (requireAuth)  — join challenge
 *   PATCH  /assignments/:id/progress    (requireAuth)  — update progress
 */
const challengesRouter = Router();

// Static routes BEFORE parameter routes
challengesRouter.use('/my-assignments', myAssignmentsRouter);
challengesRouter.use('/history', historyRouter);
challengesRouter.use('/invites', invitesRouter);
challengesRouter.use('/leaderboard/:template_id', leaderboardRouter);
challengesRouter.use('/assignments/:id/progress', updateProgressRouter);

// Parameter routes
challengesRouter.use('/:id/join', joinRouter);
challengesRouter.use('/:id', getByIdRouter);

// Base routes
challengesRouter.use('/', createRouter);
challengesRouter.use('/', listRouter);

export default challengesRouter;
