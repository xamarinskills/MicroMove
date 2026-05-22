import { Router } from 'express';
import listRouter from './list';
import getBySlugRouter from './getBySlug';
import userRouter from './user/index';

/**
 * Conditions router barrel — mounts all condition sub-routes.
 * 
 * Final route table (relative to /api/conditions):
 *   GET    /                    (public)
 *   GET    /user                (requireAuth)
 *   POST   /user                (requireAuth)
 *   GET    /user/safe-exercises (requireAuth)
 *   PATCH  /user/:id            (requireAuth)
 *   DELETE /user/:id            (requireAuth)
 *   GET    /:slug               (public)
 */
const conditionsRouter = Router();

// /user hierarchy MUST sit explicitly above /:slug or the wildcard will capture 'user' as a condition slug natively
conditionsRouter.use('/user', userRouter);

conditionsRouter.use('/:slug', getBySlugRouter);
conditionsRouter.use('/', listRouter);

export default conditionsRouter;
