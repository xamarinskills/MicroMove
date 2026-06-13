import { Router } from 'express';
import safeExercisesRouter from '../safeExercises';
import userListRouter from '../userList';
import userAddRouter from '../userAdd';
import userUpdateRouter from '../userUpdate';
import userDeleteRouter from '../userDelete';

/**
 * User Conditions router barrel
 * Evaluates everything under /api/conditions/user
 */
const userRouter = Router();

// /safe-exercises MUST map before /:id so it isn't swallowed by variable blocks
userRouter.use('/safe-exercises', safeExercisesRouter);

userRouter.use('/:id', userUpdateRouter);
userRouter.use('/:id', userDeleteRouter);

userRouter.use('/', userListRouter);
userRouter.use('/', userAddRouter);

export default userRouter;
