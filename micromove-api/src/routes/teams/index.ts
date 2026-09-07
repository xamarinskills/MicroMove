import { Router } from 'express';
import myTeamsRouter        from './myTeams';
import createRouter         from './create';
import updateTeamRouter     from './updateTeam';
import getTeamRouter        from './getTeam';
import getMembersRouter     from './getMembers';
import inviteRouter         from './invite';
import removeMemberRouter   from './removeMember';
import updateRoleRouter     from './updateMemberRole';
import inviteLinksRouter    from './inviteLinks';
import invitationsRouter    from './invitations';
import statsRouter          from './stats';
import exportRouter         from './exportReport';

/**
 * Teams router barrel — /api/teams
 *
 *   GET    /my
 *   POST   /                                (create)
 *   PATCH  /:teamId                         (update team)
 *   GET    /:teamId
 *   POST   /:teamId/members/invite
 *   PATCH  /:teamId/members/:userId/role
 *   DELETE /:teamId/members/:userId
 *   GET    /:teamId/members
 *   GET    /:teamId/invite-links
 *   POST   /:teamId/invite-links
 *   DELETE /:teamId/invite-links/:linkId
 *   GET    /:teamId/invitations
 *   DELETE /:teamId/invitations/:invId
 *   GET    /:teamId/stats
 *   GET    /:teamId/export
 */
const teamsRouter = Router();

teamsRouter.use('/my', myTeamsRouter);
teamsRouter.use('/', createRouter);

const teamRouter = Router({ mergeParams: true });

teamRouter.use('/members/invite',       inviteRouter);
teamRouter.use('/members/:userId/role', updateRoleRouter);
teamRouter.use('/members/:userId',      removeMemberRouter);
teamRouter.use('/members',              getMembersRouter);
teamRouter.use('/invite-links',         inviteLinksRouter);
teamRouter.use('/invitations',          invitationsRouter);
teamRouter.use('/stats',                statsRouter);
teamRouter.use('/export',               exportRouter);
teamRouter.use('/',                     updateTeamRouter);
teamRouter.use('/',                     getTeamRouter);

teamsRouter.use('/:teamId', teamRouter);

export default teamsRouter;
