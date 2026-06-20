import { Router } from 'express';
import listRouter from './list';
import categoriesRouter from './categories';
import getByIdRouter from './getById';
import addFavouriteRouter from './addFavourite';
import removeFavouriteRouter from './removeFavourite';
import listFavouritesRouter from './listFavourites';

/**
 * Exercises router barrel — mounts all exercises sub-routes.
 * 
 * Final route table (relative to /api/exercises):
 *   GET    /categories          (public)
 *   GET    /favourites          (requireAuth)
 *   GET    /                    (optionalAuth)
 *   GET    /:id                 (optionalAuth)
 *   POST   /:id/favourite       (requireAuth)
 *   DELETE /:id/favourite       (requireAuth)
 */
const exercisesRouter = Router();

// /categories and /favourites must be bound BEFORE /:id to prevent :id swallowing them.
exercisesRouter.use('/categories', categoriesRouter);
exercisesRouter.use('/favourites', listFavouritesRouter);

exercisesRouter.use('/:id/favourite', addFavouriteRouter);
exercisesRouter.use('/:id/favourite', removeFavouriteRouter);
exercisesRouter.use('/:id', getByIdRouter);

exercisesRouter.use('/', listRouter);

export default exercisesRouter;
