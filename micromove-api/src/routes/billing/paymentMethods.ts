import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';

const router = Router();

/**
 * @swagger
 * /api/billing/payment-methods:
 *   get:
 *     summary: Get user payment methods
 *     description: Returns a list of active payment methods. Never returns raw card numbers.
 *     tags:
 *       - Billing
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of payment methods.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      const { data, error: dbErr } = await supabaseAnon
        .from('payment_methods')
        .select('id, type, card_brand, card_last4, card_exp_month, card_exp_year, is_default')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('is_default', { ascending: false });

      if (dbErr) {
        return error(res, 'Failed to fetch payment methods', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { payment_methods: data || [] }, 'Payment methods retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
