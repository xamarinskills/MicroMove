import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';

const router = Router();

/**
 * @swagger
 * /api/billing/invoices:
 *   get:
 *     summary: Get user invoices
 *     description: Returns a list of the user's past invoices.
 *     tags:
 *       - Billing
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *     responses:
 *       200:
 *         description: List of invoices.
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
      const rawLimit = parseInt(req.query.limit as string || '10', 10);
      const limit = Math.min(Math.max(rawLimit, 1), 50);

      const { data, error: dbErr } = await supabaseAnon
        .from('invoices')
        .select('id, number, total_cents, status, paid_at, hosted_invoice_url')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (dbErr) {
        return error(res, 'Failed to fetch invoices', 500, ErrorCodes.INTERNAL_ERROR);
      }

      return success(res, { invoices: data || [] }, 'Invoices retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
