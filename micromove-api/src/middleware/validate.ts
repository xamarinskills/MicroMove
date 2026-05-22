import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationError } from 'express-validator';
import { error, ErrorCodes } from '@/utils/response';

// ─── Types ────────────────────────────────────────────────────────────────────

/** Structured validation error returned to the client. */
interface FieldError {
  field: string;
  message: string;
  value?: unknown;
}

// ─── Middleware ───────────────────────────────────────────────────────────────

/**
 * Validation result handler — place AFTER express-validator chains and BEFORE
 * the route handler in every route definition:
 *
 * ```ts
 * router.post(
 *   '/signup',
 *   [
 *     body('email').isEmail().normalizeEmail(),
 *     body('password').isLength({ min: 8 }),
 *   ],
 *   handleValidationErrors,   // ← this middleware
 *   signupController,
 * );
 * ```
 *
 * On validation errors:
 *   - Returns 422 Unprocessable Entity
 *   - Code: VALIDATION_ERROR
 *   - Details: array of { field, message, value? }
 *   - `value` is only included in development to avoid leaking user input
 *     in production error logs or responses
 *
 * On success:
 *   - Calls next() — execution continues to the route handler
 *
 * Security notes:
 *   - Uses onlyFirstError: true in .array() to avoid verbose multi-error
 *     responses that could enumerate valid vs. invalid field values
 *   - Field value is stripped in production (OWASP A09 — logging sensitive data)
 */
export function handleValidationErrors(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const result = validationResult(req);

  if (result.isEmpty()) {
    next();
    return;
  }

  const isDev = process.env.NODE_ENV === 'development';

  const fieldErrors: FieldError[] = result
    .array({ onlyFirstError: true })
    .map((err: ValidationError): FieldError => {
      const field   = err.type === 'field' ? err.path    : 'unknown';
      const message = typeof err.msg === 'string' ? err.msg : 'Invalid value';
      const rawVal  = err.type === 'field' ? err.value : undefined;

      return {
        field,
        message,
        // Only include raw input value in development
        ...(isDev && rawVal !== undefined ? { value: rawVal } : {}),
      };
    });

  error(
    res,
    'Validation failed. Please check the highlighted fields.',
    422,
    ErrorCodes.VALIDATION_ERROR,
    fieldErrors,
  );
}

// ─── Alias ────────────────────────────────────────────────────────────────────

/**
 * Alias exported for backwards compatibility with routes that imported `validate`.
 * Prefer `handleValidationErrors` for new routes.
 */
export { handleValidationErrors as validate };
