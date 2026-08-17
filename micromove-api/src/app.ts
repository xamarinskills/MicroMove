import express, { Request, Response, NextFunction, Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import hpp from 'hpp';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';
import swaggerUi from 'swagger-ui-express';
import { env, envValidationError } from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorHandler } from './middleware/errorHandler';
import { generalLimiter } from './middleware/rateLimiter';
import { success, error, ErrorCodes } from './utils/response';
import { logger } from './utils/logger';

// ─── Route Imports ────────────────────────────────────────────────────────────
// Auth router is imported here; additional route groups (e.g. /api/breaks, /api/settings)
// will be mounted the same way as the project grows.
import authRouter from './routes/auth';
import exercisesRouter from './routes/exercises';
import conditionsRouter from './routes/conditions';
import progressRouter from './routes/progress';
import badgesRouter from './routes/badges';
import challengesRouter from './routes/challenges';
import dashboardRouter from './routes/dashboard';
import teamsRouter from './routes/teams';
import settingsRouter from './routes/settings';
import scheduleRouter from './routes/schedule';
import notificationsRouter from './routes/notifications';
import billingRouter from './routes/billing';
import webhooksRouter from './routes/webhooks';
import integrationsRouter from './routes/integrations';
import hydrationRouter from './routes/hydration';
import xpRouter from './routes/xp';
import missionsRouter from './routes/missions';
import aiRouter from './routes/ai';

/**
 * Creates and configures the Express application.
 *
 * Exported as a factory (not calling app.listen) so that tests can import
 * the app and run supertest against it without binding a port.
 */
export function createApp(): Application {
  const app = express();
  const isDev = env.NODE_ENV === 'development';

  // Trust Vercel / reverse proxy headers for proper IP rate limiting
  app.set('trust proxy', 1);

  // ── 1. Security Headers ─────────────────────────────────────────────────
  app.use(
    helmet({
      // CSP is disabled here because the API returns JSON, not HTML.
      // If you add a server-rendered view later, re-enable and configure CSP.
      contentSecurityPolicy: false,
    }),
  );

  // ── 2. CORS ─────────────────────────────────────────────────────────────────────
  // Supports comma-separated FRONTEND_URL for multiple allowed origins,
  // e.g. "https://micro-move.netlify.app,http://localhost:5174"
  const allowedOrigins = env.FRONTEND_URL.split(',').map((u) => u.trim());
  app.use(
    cors({
      origin: isDev
        ? true
        : (origin, callback) => {
            if (!origin) {
              callback(null, true);
              return;
            }
            const isAllowed =
              allowedOrigins.includes(origin) ||
              // Named environment sites (Netlify)
              origin === 'https://dev-micromove.netlify.app' ||
              origin === 'https://qa-micromove.netlify.app' ||
              origin === 'https://qa-micro-move.netlify.app' ||
              origin === 'https://micro-move.netlify.app' ||
              origin === 'https://micromove-xamarinskills.netlify.app' ||
              // Named environment sites (Vercel)
              origin === 'https://dev-micromove.vercel.app' ||
              origin === 'https://qa-micromove.vercel.app' ||
              origin === 'https://micro-move-rho.vercel.app' ||
              // Broad Vercel preview pattern
              /^https:\/\/dev-micromove[a-z0-9-]*\.vercel\.app$/.test(origin) ||
              /^https:\/\/micromove[a-z0-9-]*\.vercel\.app$/.test(origin) ||
              // Netlify branch-deploy preview URLs for all site patterns
              /^https:\/\/[a-z0-9-]+--micromove-xamarinskills\.netlify\.app$/.test(origin) ||
              /^https:\/\/[a-z0-9-]+--micro-move\.netlify\.app$/.test(origin) ||
              /^https:\/\/[a-z0-9-]+--dev-micromove\.netlify\.app$/.test(origin) ||
              /^https:\/\/[a-z0-9-]+--qa-micromove\.netlify\.app$/.test(origin) ||
              // Vercel deployment preview URLs
              /^https:\/\/[a-z0-9-]+-xamarinskills-projects\.vercel\.app$/.test(origin);

            if (isAllowed) {
              callback(null, true);
            } else {
              callback(new Error(`CORS: origin '${origin}' not allowed`));
            }
          },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  // ── 3. Webhooks (Must come BEFORE global Content-Type / JSON parsing) ─────
  app.use('/webhooks', express.raw({ type: 'application/json' }), webhooksRouter);

  // ── 4. Content-Type Validation & Body Parsing ─────────────────────────────
  app.use((req: Request, res: Response, next: NextFunction) => {
    // Webhooks are already parsed properly cleanly
    if (req.originalUrl.startsWith('/webhooks')) return next();

    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      const contentType = req.headers['content-type'];
      if (!contentType || !contentType.includes('application/json')) {
        error(res, 'Content-Type must be application/json', 415, ErrorCodes.VALIDATION_ERROR);
        return;
      }
    }
    next();
  });
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: true, limit: '10kb' }));

  // ── 4. HTTP Parameter Pollution Protection ──────────────────────────────
  app.use(hpp());

  // ── 5. NoSQL Injection Sanitization ────────────────────────────────────
  // Strips $ and . from user-supplied keys. Harmless for PostgreSQL but
  // a good defence-in-depth habit.
  app.use(mongoSanitize());

  // ── 6. Request Logging ──────────────────────────────────────────────────
  if (isDev) {
    app.use(morgan('dev'));
  } else {
    // In production: structured logging via Winston stream
    app.use(
      morgan('combined', {
        stream: {
          write: (message: string) => logger.http(message.trim()),
        },
        // Skip logging for health checks to reduce noise
        skip: (req) => req.url === '/health',
      }),
    );
  }

  // ── 7. General Rate Limiter ─────────────────────────────────────────────
  // Applied to /api routes. Health check and api-docs are exempt.
  app.use('/api', generalLimiter);

  // ── 8. Health Check ─────────────────────────────────────────────────────
  /**
   * @openapi
   * /health:
   *   get:
   *     summary: API health check
   *     tags: [Health]
   *     responses:
   *       200:
   *         description: API is running
   */
  app.get(['/health', '/api/health', '/'], (_req: Request, res: Response) => {
    if (envValidationError) {
      error(res, `Environment Validation Failed:\n${envValidationError}`, 500, ErrorCodes.INTERNAL_ERROR);
      return;
    }
    success(res, { status: 'ok', version: '1.0.0', timestamp: new Date().toISOString() }, 'MicroMove API is running');
  });

  // ── 9. API Routes ───────────────────────────────────────────────────────
  app.use('/api/auth', authRouter);
  app.use('/api/exercises', exercisesRouter);
  app.use('/api/conditions', conditionsRouter);
  app.use('/api/progress', progressRouter);
  app.use('/api/badges', badgesRouter);
  app.use('/api/challenges', challengesRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/teams', teamsRouter);
  app.use('/api/team', teamsRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/schedule', scheduleRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/billing', billingRouter);
  app.use('/api/integrations', integrationsRouter);
  app.use('/api/hydration', hydrationRouter);
  app.use('/api/xp', xpRouter);
  app.use('/api/missions', missionsRouter);
  app.use('/api/ai', aiRouter);

  // ── 10. Swagger Docs ────────────────────────────────────────────────────
  app.get('/api-docs.json', (_req: Request, res: Response) => res.json(swaggerSpec));

  app.get(['/api-docs', '/api-docs/'], (_req: Request, res: Response) => {
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MicroMove API Docs</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui.min.css" />
  <style>
    html { box-sizing: border-box; overflow-y: scroll; }
    *, *:before, *:after { box-sizing: inherit; }
    body { margin: 0; background: #0f172a; color: #f8fafc; font-family: sans-serif; }
    .swagger-ui .topbar { display: none; }
    .swagger-ui { max-width: 1200px; margin: 0 auto; padding: 20px; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui-bundle.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui-standalone-preset.min.js"></script>
  <script>
    window.onload = function() {
      window.ui = SwaggerUIBundle({
        url: "/api-docs.json",
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset
        ],
        plugins: [
          SwaggerUIBundle.plugins.DownloadUrl
        ],
        layout: "StandaloneLayout"
      });
    };
  </script>
</body>
</html>`;
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  });

  // ── 11. 404 Handler ─────────────────────────────────────────────────────
  app.use((req: Request, res: Response) => {
    error(
      res,
      `Route ${req.method} ${req.originalUrl} not found`,
      404,
      ErrorCodes.NOT_FOUND,
    );
  });

  // ── 12. Global Error Handler ────────────────────────────────────────────
  // Must be registered LAST — Express identifies error handlers by arity (4 args)
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    errorHandler(err, req, res, next);
  });

  return app;
}

export const app = createApp();
export default app;
