-- Migration: cron_hourly_health_check
-- Created at: 2026-08-02T21:45:44Z
-- Description: Enables pg_net & pg_cron extensions and registers an hourly cron job to keep the MicroMove API warm.

CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'health-check-hourly',
  '0 * * * *',
  $$
  SELECT net.http_get(
    url := 'https://micromove-api.vercel.app/health'
  );
  $$
);
