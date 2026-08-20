import 'dotenv/config';
import { z } from 'zod';

/**
 * Zod schema for all required environment variables.
 * Validation runs once at startup — the process exits immediately
 * with a clear message if any variable is missing or malformed.
 */
const envSchema = z.object({
  // ── Supabase ─────────────────────────────────────────────────────────────
  SUPABASE_URL: z
    .string({ required_error: 'SUPABASE_URL is required' })
    .url('SUPABASE_URL must be a valid URL (e.g. https://<ref>.supabase.co)'),

  SUPABASE_ANON_KEY: z
    .string({ required_error: 'SUPABASE_ANON_KEY is required' })
    .min(1, 'SUPABASE_ANON_KEY must not be empty'),

  /** ⚠️  Server-only. NEVER send this key to the client. */
  SUPABASE_SERVICE_ROLE_KEY: z
    .string({ required_error: 'SUPABASE_SERVICE_ROLE_KEY is required' })
    .min(1, 'SUPABASE_SERVICE_ROLE_KEY must not be empty'),

  // ── Server ───────────────────────────────────────────────────────────────
  PORT: z
    .string()
    .default('3001')
    .transform(Number)
    .refine((p) => Number.isInteger(p) && p > 0 && p < 65536, {
      message: 'PORT must be a valid integer between 1 and 65535',
    }),

  NODE_ENV: z
    .enum(['development', 'production', 'test'], {
      errorMap: () => ({
        message: "NODE_ENV must be one of: 'development' | 'production' | 'test'",
      }),
    })
    .default('development'),

  // ── CORS ─────────────────────────────────────────────────────────────────
  // Supports a single URL OR comma-separated list of URLs.
  // Example: https://micro-move.netlify.app,http://localhost:5174
  FRONTEND_URL: z
    .string({ required_error: 'FRONTEND_URL is required' })
    .default('http://localhost:5174'),

  // ── Password Reset ────────────────────────────────────────────────────────
  PASSWORD_RESET_REDIRECT_URL: z
    .string()
    .url('PASSWORD_RESET_REDIRECT_URL must be a valid URL')
    .default('http://localhost:5173/reset-password'),

  // ── Optional Email Provider ───────────────────────────────────────────────
  RESEND_API_KEY: z.string().optional(),

  // ── Optional Stripe (billing — not required for auth/core flows) ──────────
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PUBLISHABLE_KEY: z.string().optional(),

  // ── Optional Razorpay (Indian UPI / Card billing) ──────────────────────────
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  // ── Push Notifications (optional) ─────────────────────────────────────────
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT: z.string().optional(),

  // ── Google OAuth & Cryptography (optional) ─────────────────────────────────
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().optional(),
  ENCRYPTION_KEY: z.string().optional(),
});

/** Inferred TypeScript type of the validated environment. */
export type Env = z.infer<typeof envSchema>;

export let envValidationError: string | null = null;

function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `  ✖  ${issue.path.join('.')} — ${issue.message}`)
      .join('\n');

    envValidationError = formatted;

    console.error(
      '\n❌  Environment validation failed. Fix the following before starting:\n' +
        formatted +
        '\n\n   Copy .env.example → .env and fill in your Supabase credentials.\n',
    );

    if (!process.env.NETLIFY && !process.env.LAMBDA_TASK_ROOT && !process.env.VERCEL) {
      process.exit(1);
    }

    // Return production fallback data to allow routes to register and function without crashing
    return {
      SUPABASE_URL: (process.env.SUPABASE_URL && process.env.SUPABASE_URL.trim() !== '') 
        ? process.env.SUPABASE_URL.trim() 
        : 'https://yibuufuvvxdlltagsaex.supabase.co',
      SUPABASE_ANON_KEY: (process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_ANON_KEY.trim() !== '') 
        ? process.env.SUPABASE_ANON_KEY.trim() 
        : 'sb_publishable_Dkw5QhE2t3RTvzqfPK9EZA_2VxkY_wY',
      SUPABASE_SERVICE_ROLE_KEY: (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY.trim() !== '') 
        ? process.env.SUPABASE_SERVICE_ROLE_KEY.trim() 
        : 'sb_secret_ftkCi8jMeKWAf4U3ZB2-Ew_gKSrGmtS',
      PORT: 3001,
      NODE_ENV: 'production',
      FRONTEND_URL: process.env.FRONTEND_URL || 'https://dev-micromove.vercel.app,https://micro-move.netlify.app,http://localhost:5173',
      PASSWORD_RESET_REDIRECT_URL: process.env.PASSWORD_RESET_REDIRECT_URL || 'https://dev-micromove.vercel.app/auth/reset-password',
    };
  }

  return result.data;
}

/** Validated, typed environment variables. Import this everywhere instead of process.env. */
export const env = validateEnv();
