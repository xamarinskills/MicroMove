import { Router } from 'express';
import getSettingsRouter              from './getSettings';
import updateProfileRouter            from './updateProfile';
import updateNotificationsRouter      from './updateNotifications';
import deviceTokensRouter            from './deviceTokens';
import updateScheduleRouter           from './updateSchedule';
import updateExercisePreferencesRouter from './updateExercisePreferences';
import updateAppearanceRouter         from './updateAppearance';
import updateAccessibilityRouter      from './updateAccessibility';
import updateLayoutRouter             from './updateLayout';
import updatePrivacyRouter            from './updatePrivacy';
import deleteAccountRouter            from './deleteAccount';
import updateIntegrationsRouter       from './updateIntegrations';
import changePasswordRouter           from './changePassword';
import listSessionsRouter             from './listSessions';
import revokeSessionRouter           from './revokeSession';

/**
 * Settings router barrel
 *
 * Route table (relative to /api/settings):
 *   GET    /                             -> getSettings.ts
 *   PATCH  /profile                      -> updateProfile.ts
 *   PATCH  /notifications                -> updateNotifications.ts
 *   PATCH  /schedule                     -> updateSchedule.ts
 *   PATCH  /exercise-preferences         -> updateExercisePreferences.ts
 *   PATCH  /appearance                   -> updateAppearance.ts
 *   PATCH  /accessibility                -> updateAccessibility.ts
 *   PATCH  /privacy                      -> updatePrivacy.ts
 *   DELETE /account                      -> deleteAccount.ts
 *   PATCH  /security/password            -> changePassword.ts
 *   GET    /security/sessions            -> listSessions.ts
 *   DELETE /security/sessions/:id        -> revokeSession.ts
 */
const settingsRouter = Router();

settingsRouter.use('/profile',              updateProfileRouter);
settingsRouter.use('/notifications',        updateNotificationsRouter);
settingsRouter.use('/notifications',        deviceTokensRouter);
settingsRouter.use('/schedule',             updateScheduleRouter);
settingsRouter.use('/exercise-preferences', updateExercisePreferencesRouter);
settingsRouter.use('/appearance',           updateAppearanceRouter);
settingsRouter.use('/accessibility',        updateAccessibilityRouter);
settingsRouter.use('/layout',               updateLayoutRouter);
settingsRouter.use('/privacy',              updatePrivacyRouter);
settingsRouter.use('/account',              deleteAccountRouter);
settingsRouter.use('/integrations',         updateIntegrationsRouter);
settingsRouter.use('/security/password',    changePasswordRouter);
settingsRouter.use('/security/sessions',    listSessionsRouter);
settingsRouter.use('/security/sessions',    revokeSessionRouter);

// Base route last
settingsRouter.use('/',                     getSettingsRouter);

export default settingsRouter;

