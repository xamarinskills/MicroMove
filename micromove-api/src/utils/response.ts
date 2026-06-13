import { Response } from 'express';

// ─── Envelope Types ──────────────────────────────────────────────────────────

interface SuccessEnvelope<T> {
  success: true;
  data: T;
  message: string;
  timestamp: string;
}

interface ErrorDetail {
  code: string;
  details?: unknown;
}

interface ErrorEnvelope {
  success: false;
  data: null;
  message: string;
  error: ErrorDetail;
  timestamp: string;
}

export type ApiResponse<T = unknown> = SuccessEnvelope<T> | ErrorEnvelope;

// ─── Error Codes ─────────────────────────────────────────────────────────────

export const ErrorCodes = {
  VALIDATION_ERROR:    'VALIDATION_ERROR',
  UNAUTHENTICATED:     'UNAUTHENTICATED',     // 401 — missing/invalid credentials
  UNAUTHORIZED:        'UNAUTHORIZED',         // 401 — legacy alias (kept for compat)
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',  // 401 — wrong email or password
  FORBIDDEN:           'FORBIDDEN',            // 403 — authenticated but not allowed
  EMAIL_NOT_VERIFIED:  'EMAIL_NOT_VERIFIED',   // 403 — account exists, email unconfirmed
  ACCOUNT_SUSPENDED:   'ACCOUNT_SUSPENDED',    // 403 — profile.is_active = false
  NOT_FOUND:           'NOT_FOUND',
  CONFLICT:            'CONFLICT',
  SAME_PASSWORD:       'SAME_PASSWORD',        // 400 — new password identical to current
  TOKEN_EXPIRED:       'TOKEN_EXPIRED',        // 400 — OTP / magic link has expired
  INVALID_OTP:         'INVALID_OTP',          // 400 — wrong verification code entered
  USERNAME_TAKEN:      'USERNAME_TAKEN',       // 409 — username already exists
  NO_FIELDS:           'NO_FIELDS',            // 400 — update payload is empty
  RATE_LIMITED:        'RATE_LIMITED',
  INTERNAL_ERROR:      'INTERNAL_ERROR',
  BAD_REQUEST:         'BAD_REQUEST',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ─── Response Helpers ─────────────────────────────────────────────────────────

/**
 * Send a standardised success response.
 *
 * @param res        Express Response object
 * @param data       Payload to include in the `data` field
 * @param message    Human-readable success message
 * @param statusCode HTTP status code (default: 200)
 */
export function success<T>(
  res: Response,
  data: T,
  message = 'OK',
  statusCode = 200,
): Response<SuccessEnvelope<T>> {
  const body: SuccessEnvelope<T> = {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(body);
}

/**
 * Send a standardised error response.
 *
 * @param res        Express Response object
 * @param message    User-safe error description (never leak internals)
 * @param statusCode HTTP status code (default: 400)
 * @param code       Programmatic error code for client handling
 * @param details    Optional structured details (e.g. validation field errors)
 */
export function error(
  res: Response,
  message: string,
  statusCode = 400,
  code: ErrorCode = ErrorCodes.BAD_REQUEST,
  details?: unknown,
): Response<ErrorEnvelope> {
  const body: ErrorEnvelope = {
    success: false,
    data: null,
    message,
    error: {
      code,
      ...(details !== undefined && { details }),
    },
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(body);
}
