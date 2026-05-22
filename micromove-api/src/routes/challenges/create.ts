import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /api/challenges:
 *   post:
 *     summary: Create a new program template (challenge)
 *     description: Creates a new challenge template assigned to the caller.
 *     tags:
 *       - Challenges
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               duration_weeks:
 *                 type: integer
 *               difficulty:
 *                 type: string
 *                 enum: [beginner, intermediate, advanced, all_levels]
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               is_public:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Template created successfully.
 *       400:
 *         description: Validation schema errors.
 *       401:
 *         description: Unauthenticated.
 *       500:
 *         description: Internal server error.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('description').optional().trim(),
    body('duration_weeks').optional().isInt({ min: 1 }).withMessage('Duration must be at least 1 week'),
    body('difficulty').optional().isIn(['beginner', 'intermediate', 'advanced', 'all_levels']),
    body('tags').optional().isArray(),
    body('is_public').optional().isBoolean()
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, description, duration_weeks, difficulty, tags, is_public } = req.body;
      const userId = req.user!.id;

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      const payload = {
        name,
        description: description || null,
        duration_weeks: duration_weeks || 4,
        difficulty: difficulty || 'all_levels',
        tags: tags || [],
        is_public: is_public ?? false,
        created_by: userId
      };

      const { data, error: dbError } = await userClient
        .from('program_templates')
        .insert(payload)
        .select()
        .single();

      if (dbError) {
        logger.error('Failed to create challenge template', { error: dbError, userId });
        return error(res, 'Failed to create challenge', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, data, 'Challenge created successfully', 201);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
