import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { error, ErrorCodes } from '@/utils/response';
import { logger } from '@/utils/logger';

// ─── Custom Application Error ─────────────────────────────────────────────────

export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
    // Restore prototype chain for instanceof checks
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

// ─── Global Error Handler ─────────────────────────────────────────────────────

/**
 * Centralised Express error handler.
 *
 * Must be the LAST middleware registered in app.ts.
 * Handles:
 *   - AppError      → structured application errors
 *   - ZodError      → env/schema validation failures (shouldn't reach here in prod)
 *   - SyntaxError   → malformed JSON request body
 *   - Error         → uncaught generic errors → 500
 *
 * Security: stack traces are NEVER included in production responses.
 */
export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void => {
  const isDev = process.env.NODE_ENV === 'development';

  // ── 1. Known application error ───────────────────────────────────────────
  if (err instanceof AppError) {
    logger.warn('Application error', {
      code: err.code,
      statusCode: err.statusCode,
      message: err.message,
      path: req.path,
      method: req.method,
    });

    error(res, err.message, err.statusCode, err.code as never, err.details);
    return;
  }

  // ── 2. Zod validation error (rare: env schema or manual zod parse) ────────
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));

    logger.warn('Zod validation error', { path: req.path, issues: details });

    error(
      res,
      'Validation failed',
      422,
      ErrorCodes.VALIDATION_ERROR,
      details,
    );
    return;
  }

  // ── 3. Malformed JSON body ────────────────────────────────────────────────
  if (err instanceof SyntaxError && 'body' in err) {
    logger.warn('Malformed JSON body', { path: req.path });
    error(res, 'Invalid JSON in request body', 400, ErrorCodes.BAD_REQUEST);
    return;
  }

  // ── 4. Generic / unexpected error → 500 ──────────────────────────────────
  const genericError = err instanceof Error ? err : new Error(String(err));

  logger.error('Unhandled server error', {
    message: genericError.message,
    stack: genericError.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  error(
    res,
    isDev ? genericError.message : 'An unexpected error occurred',
    500,
    ErrorCodes.INTERNAL_ERROR,
    // Only include stack in development — never in production
    isDev ? { stack: genericError.stack } : undefined,
  );
};
