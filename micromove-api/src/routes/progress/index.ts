import { Router } from 'express';
import { success } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import overviewRouter from './overview';
import sessionsRouter from './sessions';
import aiInsightsRouter from './aiInsights';
import getMetricsRouter from './getMetrics';
import addMetricRouter from './addMetric';
import getGoalsRouter from './getGoals';
import addGoalRouter from './addGoal';
import updateGoalRouter from './updateGoal';
import getOnboardingRouter from './getOnboarding';
import updateOnboardingRouter from './updateOnboarding';
import bodyRecoveryRouter from './bodyRecovery';

/**
 * Progress router barrel — mounts all progress sub-routes.
 * 
 * Final route table (relative to /api/progress):
 *   GET    /overview         (requireAuth)
 *   GET    /body-recovery    (requireAuth)
 *   GET    /sessions         (requireAuth)
 *   GET    /metrics          (requireAuth)
 *   POST   /metrics          (requireAuth)
 *   GET    /goals            (requireAuth)
 *   POST   /goals            (requireAuth)
 *   PATCH  /goals/:id        (requireAuth)
 *   GET    /onboarding       (requireAuth)
 *   PATCH  /onboarding       (requireAuth)
 */
const progressRouter = Router();

progressRouter.use('/overview', overviewRouter);
progressRouter.use('/body-recovery', bodyRecoveryRouter);
progressRouter.use('/sessions', sessionsRouter);
progressRouter.use('/ai-insights', aiInsightsRouter);

progressRouter.use('/metrics', addMetricRouter);
progressRouter.use('/metrics', getMetricsRouter);

progressRouter.use('/goals/:id', updateGoalRouter);
progressRouter.use('/goals', addGoalRouter);
progressRouter.use('/goals', getGoalsRouter);

progressRouter.use('/onboarding', updateOnboardingRouter);
progressRouter.use('/onboarding', getOnboardingRouter);

progressRouter.get('/', requireAuth, (_req, res) => {
  return success(res, { status: 'ok' }, 'Progress API root');
});

export default progressRouter;
