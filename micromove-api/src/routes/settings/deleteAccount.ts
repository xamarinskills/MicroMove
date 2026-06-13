import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { supabaseAnon, supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { strictLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

const DELETE_CONFIRMATION_TEXT = 'DELETE MY ACCOUNT';

/**
 * @swagger
 * /api/settings/account:
 *   delete:
 *     summary: Irreversibly delete user account
 *     description: >
 *       Deletes the authenticated user's account and all associated data
 *       (via Postgres ON DELETE CASCADE). Requires explicit confirmation string
 *       and the user's current password.
 *     tags:
 *       - Settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - confirmation
 *               - password
 *             properties:
 *               confirmation:
 *                 type: string
 *                 description: Must exactly equal 'DELETE MY ACCOUNT'
 *               password:
 *                 type: string
 *                 description: Current account password
 *     responses:
 *       200:
 *         description: Account successfully deleted.
 *       400:
 *         description: Confirmation text mismatch.
 *       401:
 *         description: Invalid password.
 *       500:
 *         description: Internal server error.
 */
router.delete(
  '/',
  strictLimiter,
  requireAuth,
  [
    body('confirmation')
      .trim()
      .equals(DELETE_CONFIRMATION_TEXT)
      .withMessage(`Confirmation must exactly match: '${DELETE_CONFIRMATION_TEXT}'`),
    body('password')
      .notEmpty()
      .withMessage('Password must be provided to delete account')
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { password } = req.body;
      const userId = req.user!.id;
      const email = req.user!.email;

      if (!email) {
        return error(res, 'Account email not found in session', 500, ErrorCodes.INTERNAL_ERROR);
      }

      // Step 1: Verify the provided password is correct
      const { error: signInErr } = await supabaseAnon.auth.signInWithPassword({
        email,
        password
      });

      if (signInErr) {
        logger.warn('Account deletion blocked: invalid password', { userId });
        return error(
          res,
          'Incorrect password provided. Account deletion canceled.',
          401,
          ErrorCodes.UNAUTHENTICATED
        );
      }

      // Step 2: Perform the irreversible deletion via the Service Role/Admin API
      const { error: deleteErr } = await supabaseAdmin.auth.admin.deleteUser(userId);

      if (deleteErr) {
        logger.error('Failed to delete user account via admin api', { error: deleteErr, userId });
        return error(res, 'Failed to fully delete account. Please contact support.', 500, ErrorCodes.INTERNAL_ERROR);
      }

      logger.info('User account permanently deleted', { userId });

      return success(res, { account_deleted: true }, 'Your account has been successfully deleted.');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
