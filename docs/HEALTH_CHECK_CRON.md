# MicroMove — Automated Hourly API Health Check Cron Job

Documentation for the automated hourly health check cron job running in Supabase PostgreSQL via `pg_cron` and `pg_net`.

---

## Overview

- **Target Endpoint**: `https://micromove-api.vercel.app/health`
- **Schedule**: Every hour on the hour (`0 * * * *`)
- **Engine**: Supabase `pg_cron` + `pg_net` PostgreSQL extensions
- **Purpose**: Keeps Vercel serverless functions warm, monitors uptime, and verifies API health automatically.

---

## Database Architecture

### Extensions Used

1. **`pg_cron`**: Runs scheduled SQL commands inside the PostgreSQL instance.
2. **`pg_net`**: Performs non-blocking asynchronous HTTP GET requests directly from PostgreSQL.

### Scheduled Command

```sql
SELECT net.http_get(
  url := 'https://micromove-api.vercel.app/health'
);
```

---

## How to Test & Audit

### 1. Check Job Registration

Verify that the cron job exists and is set to `active = true`:

```sql
SELECT jobid, jobname, schedule, active, command
FROM cron.job
WHERE jobname = 'health-check-hourly';
```

### 2. Immediate On-Demand Test (Trigger Manually)

Trigger an immediate outbound HTTP GET request to verify `pg_net` connectivity:

```sql
SELECT net.http_get('https://micromove-api.vercel.app/health');
```

### 3. Inspect HTTP Responses (`pg_net` Logs)

Inspect the status codes and response bodies of HTTP requests made by `pg_net`:

```sql
SELECT id, status_code, content, created
FROM net._http_response
ORDER BY created DESC
LIMIT 10;
```

**Expected Result**:
- `status_code`: `200`
- `content`: `{"success":true,"data":{"status":"ok","version":"1.0.0",...},"message":"Healthy"}`

### 4. Inspect Cron Run Details (`pg_cron` Audit Trail)

Inspect execution history, duration, and status for the `health-check-hourly` job:

```sql
SELECT runid, jobid, status, return_message, start_time, end_time
FROM cron.job_run_details
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'health-check-hourly')
ORDER BY start_time DESC
LIMIT 10;
```

---

## Management Commands

### Change Schedule (e.g., Every 30 Minutes)

```sql
SELECT cron.schedule('health-check-hourly', '*/30 * * * *', $$
  SELECT net.http_get(url := 'https://micromove-api.vercel.app/health');
$$);
```

### Unschedule / Disable Cron Job

```sql
SELECT cron.unschedule('health-check-hourly');
```

---

## Migration History

- Migration File: `supabase/migrations/20260802214544_cron_hourly_health_check.sql`
