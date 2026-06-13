import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';

const router = Router();

/**
 * @swagger
 * /api/billing/validate-coupon:
 *   get:
 *     summary: Validate a discount coupon
 *     description: Validates a coupon code dynamically checking expiration and redemption limits.
 *     tags:
 *       - Billing
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Validation result.
 *       400:
 *         description: Missing coupon code.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const code = req.query.code as string;
      if (!code) {
        return error(res, 'Coupon code is required', 400, ErrorCodes.BAD_REQUEST);
      }

      const { data, error: dbErr } = await supabaseAnon
        .from('coupons')
        .select('*')
        .eq('code', code.toUpperCase())
        .eq('is_active', true)
        .maybeSingle();

      if (dbErr) {
        return error(res, 'Failed to validate coupon', 500, ErrorCodes.INTERNAL_ERROR);
      }

      if (!data) {
        return success(res, { valid: false, reason: 'Invalid or inactive coupon code' }, 'Validation complete');
      }

      if (data.valid_until && new Date(data.valid_until) < new Date()) {
        return success(res, { valid: false, reason: 'Coupon has expired' }, 'Validation complete');
      }

      if (data.max_redemptions !== null && data.redemptions >= data.max_redemptions) {
        return success(res, { valid: false, reason: 'Coupon redemption limit reached' }, 'Validation complete');
      }

      return success(res, {
        valid: true,
        discount_pct: data.discount_pct,
        discount_cents: data.discount_cents
      }, 'Coupon is valid');

    } catch (err) {
      return next(err);
    }
  }
);

export default router;
