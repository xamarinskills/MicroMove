import winston from 'winston';
import { env } from '@/config/env';

// ─── Sensitive Field Redaction ────────────────────────────────────────────────

/** Fields that must NEVER appear in logs. */
const REDACTED_FIELDS = new Set([
  'password',
  'token',
  'access_token',
  'refresh_token',
  'Authorization',
  'authorization',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_ANON_KEY',
  'apiKey',
  'api_key',
  'secret',
]);

/**
 * Recursively redact sensitive keys from a loggable object.
 * Works on arbitrarily nested objects and arrays.
 */
function redact(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map(redact);
  }

  if (obj !== null && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>).map(([key, value]) => [
        key,
        REDACTED_FIELDS.has(key) ? '[REDACTED]' : redact(value),
      ]),
    );
  }

  return obj;
}

// ─── Custom Format ────────────────────────────────────────────────────────────

const developmentFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length
      ? '\n' + JSON.stringify(redact(meta), null, 2)
      : '';
    return `${timestamp} [${level}] ${message}${metaStr}`;
  }),
);

const productionFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format((info) => {
    // Redact sensitive fields from every log line in production
    const { message, level, timestamp, stack, ...meta } = info;
    return { message, level, timestamp, stack, ...(redact(meta) as Record<string, unknown>) };
  })(),
  winston.format.json(),
);

// ─── Logger Instance ──────────────────────────────────────────────────────────

const transports: winston.transport[] = [
  new winston.transports.Console(),
];

// File transports only work on a writable filesystem.
// Netlify Functions and Lambda have read-only filesystems — skip file logging there.
// In production on a real server (non-serverless), also write to files.
const isServerless = !!(
  process.env.NETLIFY ||
  process.env.VERCEL ||
  process.env.LAMBDA_TASK_ROOT ||
  process.env.AWS_LAMBDA_FUNCTION_NAME
);

if (env.NODE_ENV === 'production' && !isServerless) {
  transports.push(
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5_242_880, // 5 MB
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5_242_880, // 5 MB
      maxFiles: 10,
    }),
  );
}

export const logger = winston.createLogger({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: env.NODE_ENV === 'production' ? productionFormat : developmentFormat,
  transports,
  // Prevent Winston from crashing the process on uncaught exceptions
  exitOnError: false,
});
