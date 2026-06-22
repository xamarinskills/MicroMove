import { Router } from 'express';
import getSettingsRouter              from './getSettings';
import updateProfileRouter            from './updateProfile';
import updateNotificationsRouter      from './updateNotifications';
import deviceTokensRouter            from './deviceTokens';
import updateScheduleRouter           from './updateSchedule';
import updateExercisePreferencesRouter from './updateExercisePreferences';
import updateAppearanceRouter         from './updateAppearance';
import updateAccessibilityRouter      from './updateAccessibility';
import updatePrivacyRouter            from './updatePrivacy';
import deleteAccountRouter            from './deleteAccount';
import updateIntegrationsRouter       from './updateIntegrations';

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
 */
const settingsRouter = Router();

settingsRouter.use('/profile',              updateProfileRouter);
settingsRouter.use('/notifications',        updateNotificationsRouter);
settingsRouter.use('/notifications',        deviceTokensRouter);
settingsRouter.use('/schedule',             updateScheduleRouter);
settingsRouter.use('/exercise-preferences', updateExercisePreferencesRouter);
settingsRouter.use('/appearance',           updateAppearanceRouter);
settingsRouter.use('/accessibility',        updateAccessibilityRouter);
settingsRouter.use('/privacy',              updatePrivacyRouter);
settingsRouter.use('/account',              deleteAccountRouter);
settingsRouter.use('/integrations',         updateIntegrationsRouter);

// Base route last
settingsRouter.use('/',                     getSettingsRouter);

export default settingsRouter;
