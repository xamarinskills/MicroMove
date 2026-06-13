import { Router } from 'express';
import signupRouter              from './signup';
import signinRouter              from './signin';
import signoutRouter             from './signout';
import meRouter                  from './me';
import forgotPasswordRouter      from './forgotPassword';
import resetPasswordRouter       from './resetPassword';
import verifyEmailRouter         from './verifyEmail';
import resendVerificationRouter  from './resendVerification';

/**
 * Auth router barrel — mounts all auth sub-routes.
 *
 * Final route table (relative to /api/auth):
 *   POST   /signup              ✅ live
 *   POST   /signin              ✅ live
 *   POST   /signout             ✅ live
 *   GET    /me                  ✅ live
 *   PATCH  /me                  ✅ live
 *   POST   /forgot-password     ✅ live
 *   PATCH  /reset-password      ✅ live
 *   POST   /verify-email        ✅ live
 *   POST   /resend-verification ✅ live
 */
const authRouter = Router();

authRouter.use('/signup',               signupRouter);
authRouter.use('/signin',               signinRouter);
authRouter.use('/signout',              signoutRouter);
authRouter.use('/me',                   meRouter);
authRouter.use('/forgot-password',      forgotPasswordRouter);
authRouter.use('/reset-password',       resetPasswordRouter);
authRouter.use('/verify-email',         verifyEmailRouter);
authRouter.use('/resend-verification',  resendVerificationRouter);

export default authRouter;
