import { Router, Request, Response, NextFunction } from 'express';
import { param } from 'express-validator';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router({ mergeParams: true });

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_ROWS = 500;

interface CsvRow {
  name: string;
  email: string;
  department?: string;
  job_title?: string;
  manager_email?: string;
}

interface ImportResult {
  row: number;
  email: string;
  name: string;
  status: 'imported' | 'duplicate' | 'invalid' | 'seat_limit';
  reason?: string;
}

/**
 * POST /api/teams/:teamId/import/csv
 * Server-side CSV import.
 * Accepts: base64-encoded CSV content as JSON body.
 * Validates, deduplicates, enforces seat limits, bulk-inserts.
 * Requires 'coach' role.
 */
router.post(
  '/',
  writeLimiter,
  requireAuth,
  requireTeamRole('coach'),
  [param('teamId').isUUID()],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { teamId } = req.params;
      const invitedBy = req.user!.id;
      const { csv_base64, field_mapping } = req.body;

      if (!csv_base64 || typeof csv_base64 !== 'string') {
        return error(res, 'csv_base64 is required', 400, ErrorCodes.BAD_REQUEST);
      }

      // ── 1. Decode & size check ─────────────────────────────────────────
      let csvText: string;
      try {
        const buffer = Buffer.from(csv_base64, 'base64');
        if (buffer.length > MAX_FILE_SIZE_BYTES) {
          return error(res, 'CSV file exceeds 5MB limit', 400, ErrorCodes.BAD_REQUEST);
        }
        csvText = buffer.toString('utf-8');
      } catch {
        return error(res, 'Invalid base64 CSV content', 400, ErrorCodes.BAD_REQUEST);
      }

      // ── 2. Parse CSV ───────────────────────────────────────────────────
      const lines = csvText.split(/\r?\n/).filter(l => l.trim());
      if (lines.length < 2) {
        return error(res, 'CSV must have a header row and at least one data row', 400, ErrorCodes.BAD_REQUEST);
      }

      if (lines.length - 1 > MAX_ROWS) {
        return error(res, `CSV exceeds maximum of ${MAX_ROWS} rows`, 400, ErrorCodes.BAD_REQUEST);
      }

      const parseCSVLine = (line: string): string[] => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
            else { inQuotes = !inQuotes; }
          } else if (char === ',' && !inQuotes) {
            result.push(current.trim()); current = '';
          } else {
            current += char;
          }
        }
        result.push(current.trim());
        return result;
      };

      const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9]/g, '_'));

      // ── 3. Apply field mapping ─────────────────────────────────────────
      // field_mapping: { csv_column: micromove_field }
      // Default: try to auto-detect common column names
      const mapping: Record<string, string> = field_mapping || {};
      const autoMap: Record<string, string[]> = {
        name: ['name', 'full_name', 'employee_name', 'first_name', 'display_name'],
        email: ['email', 'email_address', 'work_email', 'corporate_email'],
        department: ['department', 'dept', 'team', 'division'],
        job_title: ['job_title', 'title', 'position', 'role', 'designation'],
      };

      const resolvedMapping: Record<string, string> = {};
      for (const [field, candidates] of Object.entries(autoMap)) {
        if (mapping[field]) {
          resolvedMapping[field] = mapping[field];
        } else {
          const found = candidates.find(c => headers.includes(c));
          if (found) resolvedMapping[field] = found;
        }
      }

      if (!resolvedMapping.name || !resolvedMapping.email) {
        return error(
          res,
          'CSV must include Name and Email columns. Use field mapping to specify which columns to use.',
          400,
          ErrorCodes.BAD_REQUEST
        );
      }

      const nameIdx = headers.indexOf(resolvedMapping.name);
      const emailIdx = headers.indexOf(resolvedMapping.email);
      const deptIdx = resolvedMapping.department ? headers.indexOf(resolvedMapping.department) : -1;
      const titleIdx = resolvedMapping.job_title ? headers.indexOf(resolvedMapping.job_title) : -1;

      // ── 4. Load team & check seats ─────────────────────────────────────
      const { data: team } = await supabaseAdmin
        .from('teams')
        .select('max_members, name')
        .eq('id', teamId)
        .single();

      const { count: currentCount } = await supabaseAdmin
        .from('team_members')
        .select('id', { count: 'exact', head: true })
        .eq('team_id', teamId)
        .eq('status', 'active');

      const seatLimit = team?.max_members ?? 50;
      const seated = currentCount ?? 0;
      let remainingSeats = seatLimit - seated;

      // ── 5. Load existing members & pending invites ─────────────────────
      const { data: currentMembers } = await supabaseAdmin
        .from('team_members')
        .select('user_id')
        .eq('team_id', teamId);

      const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
      const emailToUserId = new Map(
        (authUsers?.users || []).map(u => [u.email?.toLowerCase() ?? '', u.id])
      );
      const memberUserIds = new Set((currentMembers || []).map(m => m.user_id));

      const { data: pendingInvites } = await supabaseAdmin
        .from('team_invitations')
        .select('email')
        .eq('team_id', teamId)
        .eq('status', 'pending');
      const pendingEmails = new Set((pendingInvites || []).map(i => i.email.toLowerCase()));

      // ── 6. Parse rows & validate ───────────────────────────────────────
      const rows: CsvRow[] = [];
      const importResults: ImportResult[] = [];
      const seenEmails = new Set<string>();

      for (let i = 1; i < lines.length; i++) {
        const cells = parseCSVLine(lines[i]);
        const name = cells[nameIdx]?.trim() || '';
        const rawEmail = cells[emailIdx]?.trim() || '';
        const email = rawEmail.toLowerCase();
        const department = deptIdx >= 0 ? cells[deptIdx]?.trim() : undefined;
        const job_title = titleIdx >= 0 ? cells[titleIdx]?.trim() : undefined;

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email || !emailRegex.test(email)) {
          importResults.push({ row: i, email: rawEmail, name, status: 'invalid', reason: 'Invalid email format' });
          continue;
        }

        if (!name) {
          importResults.push({ row: i, email, name: '(empty)', status: 'invalid', reason: 'Name is required' });
          continue;
        }

        // Check CSV-level duplicates
        if (seenEmails.has(email)) {
          importResults.push({ row: i, email, name, status: 'duplicate', reason: 'Duplicate in CSV' });
          continue;
        }
        seenEmails.add(email);

        // Check existing members
        const userId = emailToUserId.get(email);
        if (userId && memberUserIds.has(userId)) {
          importResults.push({ row: i, email, name, status: 'duplicate', reason: 'Already a team member' });
          continue;
        }

        if (pendingEmails.has(email)) {
          importResults.push({ row: i, email, name, status: 'duplicate', reason: 'Pending invitation exists' });
          continue;
        }

        rows.push({ name, email, department, job_title });
      }

      // ── 7. Enforce seat limit ─────────────────────────────────────────
      const toImport: CsvRow[] = [];
      for (const row of rows) {
        if (remainingSeats <= 0) {
          importResults.push({
            row: 0, email: row.email, name: row.name,
            status: 'seat_limit', reason: 'Seat limit reached'
          });
          continue;
        }
        toImport.push(row);
        remainingSeats--;
      }

      // ── 8. Bulk import ─────────────────────────────────────────────────
      const crypto = await import('crypto');
      const memberInserts: any[] = [];
      const inviteInserts: any[] = [];

      for (const row of toImport) {
        const userId = emailToUserId.get(row.email);
        if (userId) {
          memberInserts.push({
            team_id: teamId,
            user_id: userId,
            role: 'member',
            invited_by: invitedBy,
            status: 'active',
            source: 'csv',
          });
        } else {
          const rawToken = crypto.randomBytes(32).toString('hex');
          const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
          inviteInserts.push({
            team_id: teamId,
            email: row.email,
            role: 'member',
            token_hash: tokenHash,
            status: 'pending',
            invited_by: invitedBy,
            expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          });
        }
        importResults.push({ row: 0, email: row.email, name: row.name, status: 'imported' });
      }

      // Execute inserts
      if (memberInserts.length > 0) {
        const { error: memberErr } = await supabaseAdmin
          .from('team_members')
          .insert(memberInserts);
        if (memberErr) {
          logger.error('CSV member bulk insert failed', { error: memberErr.message, teamId });
          return error(res, 'Import partially failed during member insert', 500, ErrorCodes.INTERNAL_ERROR);
        }
      }

      if (inviteInserts.length > 0) {
        const { error: inviteErr } = await supabaseAdmin
          .from('team_invitations')
          .insert(inviteInserts);
        if (inviteErr) {
          logger.warn('CSV invite bulk insert had conflicts (some may already exist)', { teamId });
          // Non-fatal — unique constraint may have caught some
        }
      }

      const imported = importResults.filter(r => r.status === 'imported').length;
      const duplicates = importResults.filter(r => r.status === 'duplicate').length;
      const invalid = importResults.filter(r => r.status === 'invalid').length;
      const seatLimited = importResults.filter(r => r.status === 'seat_limit').length;

      logger.info('CSV import completed', { teamId, imported, duplicates, invalid, seatLimited });

      return success(res, {
        summary: {
          total: lines.length - 1,
          imported,
          duplicates,
          invalid,
          seat_limited: seatLimited,
        },
        results: importResults,
        field_mapping: resolvedMapping,
      }, `Import complete: ${imported} added, ${duplicates} duplicates, ${invalid} invalid`);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
