import { env } from '@/config/env';
import { createApp } from './app';
import { logger } from '@/utils/logger';
import { startCalendarSyncScheduler, stopCalendarSyncScheduler } from '@/services/calendarSync';
import { startReminderScheduler, stopReminderScheduler } from '@/services/reminderScheduler';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(
    `🚀  MicroMove API v1.0.0 — ${env.NODE_ENV.toUpperCase()} — listening on port ${env.PORT}`,
  );
  logger.info(`   Health check  →  http://localhost:${env.PORT}/health`);
  logger.info(`   Swagger docs  →  http://localhost:${env.PORT}/api-docs`);
  logger.info(`   Auth routes   →  http://localhost:${env.PORT}/api/auth`);
  logger.info(`   CORS origin   →  ${env.FRONTEND_URL}`);
  
  // Start background Google Calendar synchronization
  startCalendarSyncScheduler();
  // Start background wellness and break reminder scheduler
  startReminderScheduler();
});

// ── Graceful Shutdown ─────────────────────────────────────────────────────────

function shutdown(signal: string): void {
  logger.info(`${signal} received — shutting down gracefully...`);
  stopCalendarSyncScheduler();
  stopReminderScheduler();
  server.close(() => {
    logger.info('HTTP server closed. Exiting process.');
    process.exit(0);
  });

  // Force exit if graceful close takes too long
  setTimeout(() => {
    logger.error('Graceful shutdown timed out — forcing exit.');
    process.exit(1);
  }, 10_000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Log unhandled promise rejections — never swallow them silently
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', { reason });
  // In production: exit so the process manager (e.g. PM2) can restart
  if (env.NODE_ENV === 'production') {
    shutdown('UNHANDLED_REJECTION');
  }
});

export default server;
