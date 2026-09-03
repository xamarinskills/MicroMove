import { Router } from 'express';
import myTeamsRouter      from './myTeams';
import createRouter       from './create';
import getTeamRouter      from './getTeam';
import getMembersRouter   from './getMembers';
import inviteRouter       from './invite';
import removeMemberRouter from './removeMember';
import statsRouter        from './stats';
import exportRouter       from './exportReport';
// ── New Team Setup routes ────────────────────────────────────────────────────
import setupStepRouter    from './setupStep';
import addMemberRouter    from './addMember';
import invitationsRouter  from './invitations';
import inviteLinkRouter   from './inviteLink';
import importCsvRouter    from './importCsv';

/**
 * Teams router barrel
 *
 * Final route table (relative to /api/teams):
 *   GET    /my                                    requireAuth
 *   POST   /                                      requireAuth + plan gate
 *   GET    /:teamId                               requireAuth + member role
 *   GET    /:teamId/members                       requireAuth + member role
 *   POST   /:teamId/members/invite                requireAuth + coach role  (existing users)
 *   POST   /:teamId/members/add                   requireAuth + coach role  (any email)
 *   DELETE /:teamId/members/:userId               requireAuth + owner role
 *   GET    /:teamId/stats                         requireAuth + coach + premium
 *   GET    /:teamId/export                        requireAuth + coach + premium + strictLimiter
 *   PATCH  /:teamId/setup-step                    requireAuth + owner role
 *   GET    /:teamId/invitations                   requireAuth + coach role
 *   POST   /:teamId/invitations                   requireAuth + coach role
 *   DELETE /:teamId/invitations/:invitationId     requireAuth + coach role
 *   GET    /:teamId/invite-link                   requireAuth + coach role
 *   POST   /:teamId/invite-link                   requireAuth + coach role
 *   POST   /:teamId/invite-link/regenerate        requireAuth + coach role
 *   POST   /:teamId/import/csv                    requireAuth + coach role
 *
 * Static segments (/my) are mounted before parameterised (:teamId) routes.
 * Deep static sub-paths are mounted before dynamic ones.
 */
const teamsRouter = Router();

// Static root paths (must come before /:teamId param)
teamsRouter.use('/my', myTeamsRouter);
teamsRouter.use('/', createRouter); // POST only

// /:teamId sub-routes — use mergeParams on child routers to access :teamId
const teamRouter = Router({ mergeParams: true });

// Deep static routes first (before dynamic :userId, :invitationId)
teamRouter.use('/members/invite',           inviteRouter);         // existing invite (existing users)
teamRouter.use('/members/add',              addMemberRouter);      // new: any email
teamRouter.use('/members/:userId',          removeMemberRouter);
teamRouter.use('/members',                  getMembersRouter);
teamRouter.use('/invitations',              invitationsRouter);
teamRouter.use('/invite-link/regenerate',   inviteLinkRouter);     // must come before /invite-link
teamRouter.use('/invite-link',              inviteLinkRouter);
teamRouter.use('/import/csv',               importCsvRouter);
teamRouter.use('/setup-step',               setupStepRouter);
teamRouter.use('/stats',                    statsRouter);
teamRouter.use('/export',                   exportRouter);
teamRouter.use('/',                         getTeamRouter);

teamsRouter.use('/:teamId', teamRouter);

export default teamsRouter;
