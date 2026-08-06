import { Router } from 'express';
import listRouter from './list';
import categoriesRouter from './categories';
import getByIdRouter from './getById';
import favouriteRouter from './favourite';
import listFavouritesRouter from './listFavourites';
import featuredRouter from './featured';

/**
 * Exercises router barrel — mounts all exercises sub-routes.
 * 
 * Final route table (relative to /api/exercises):
 *   GET    /categories          (public)
 *   GET    /favourites          (requireAuth)
 *   GET    /featured            (requireAuth)
 *   GET    /                    (optionalAuth)
 *   GET    /:id                 (optionalAuth)
 *   POST   /:id/favourite       (requireAuth)
 *   DELETE /:id/favourite       (requireAuth)
 */
const exercisesRouter = Router();

// /categories, /favourites and /featured must be bound BEFORE /:id to prevent :id swallowing them.
exercisesRouter.use('/categories', categoriesRouter);
exercisesRouter.use('/favourites', listFavouritesRouter);
exercisesRouter.use('/featured', featuredRouter);

exercisesRouter.use('/:id/favourite', favouriteRouter);
exercisesRouter.use('/:id', getByIdRouter);

exercisesRouter.use('/', listRouter);

export default exercisesRouter;

