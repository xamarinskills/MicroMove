import { Router } from 'express';
import googleAuthRouter from './googleAuth';

/**
 * Integrations router barrel
 * Mounted under /api/integrations
 */
const integrationsRouter = Router();

integrationsRouter.use('/google', googleAuthRouter);

export default integrationsRouter;
