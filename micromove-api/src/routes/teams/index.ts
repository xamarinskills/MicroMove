import { Router } from 'express';
import myTeamsRouter     from './myTeams';
import createRouter      from './create';
import getTeamRouter     from './getTeam';
import getMembersRouter  from './getMembers';
import inviteRouter      from './invite';
import removeMemberRouter from './removeMember';
import statsRouter       from './stats';
import exportRouter      from './exportReport';

/**
 * Teams router barrel
 *
 * Final route table (relative to /api/teams):
 *   GET    /my                                requireAuth
 *   POST   /                                  requireAuth + plan gate
 *   GET    /:teamId                            requireAuth + member role
 *   GET    /:teamId/members                    requireAuth + member role
 *   POST   /:teamId/members/invite            requireAuth + coach role
 *   DELETE /:teamId/members/:userId            requireAuth + owner role
 *   GET    /:teamId/stats                      requireAuth + coach + premium
 *   GET    /:teamId/export                     requireAuth + coach + premium + strictLimiter
 *
 * Static segments (/my) are mounted before parameterised (:teamId) routes.
 * Deep static sub-paths (/members/invite) are mounted before dynamic (:userId) sub-paths.
 */
const teamsRouter = Router();

// Static root paths (must come before /:teamId param)
teamsRouter.use('/my', myTeamsRouter);
teamsRouter.use('/', createRouter);        // POST only

// /:teamId sub-routes — use mergeParams on child routers to access :teamId
const teamRouter = Router({ mergeParams: true });

teamRouter.use('/members/invite',    inviteRouter);        // static path before /:userId
teamRouter.use('/members/:userId',   removeMemberRouter);
teamRouter.use('/members',           getMembersRouter);
teamRouter.use('/stats',             statsRouter);
teamRouter.use('/export',            exportRouter);
teamRouter.use('/',                  getTeamRouter);

teamsRouter.use('/:teamId', teamRouter);

export default teamsRouter;
