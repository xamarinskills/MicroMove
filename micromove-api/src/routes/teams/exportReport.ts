import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAnon } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { requireTeamRole } from '@/middleware/teamRole';
import { strictLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';
import PDFDocument from 'pdfkit';

const router = Router({ mergeParams: true });

const PREMIUM_PLANS = ['pro', 'team'];
const REPORT_PERIOD_DAYS = 30;

/**
 * @swagger
 * /api/teams/{teamId}/export:
 *   get:
 *     summary: Export a wellness report for the team (coach+, premium only)
 *     description: >
 *       Generates a comprehensive JSON wellness report for the last 30 days.
 *       Strictly rate-limited to 5 requests/hour to prevent abuse.
 *       Requires coach role and premium (pro/team) plan.
 *     tags:
 *       - Teams
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: teamId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Report generated successfully.
 *       403:
 *         description: Insufficient role or plan.
 *       429:
 *         description: Export rate limit exceeded.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  strictLimiter,
  requireAuth,
  requireTeamRole('coach'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const teamId   = req.params.teamId;
      const userPlan = req.user!.plan || 'free';
      const generatedAt = new Date();

      // Plan gate
      if (!PREMIUM_PLANS.includes(userPlan)) {
        return error(
          res,
          'Team export reports require a Pro or Team plan.',
          403,
          ErrorCodes.FORBIDDEN
        );
      }

      const periodEnd   = new Date(generatedAt);
      const periodStart = new Date(generatedAt);
      periodStart.setDate(periodStart.getDate() - REPORT_PERIOD_DAYS);
      periodStart.setHours(0, 0, 0, 0);

      const { createClient } = await import('@supabase/supabase-js');
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${req.token}` } } }
      );

      // Fetch team info
      const { data: team, error: teamErr } = await userClient
        .from('teams')
        .select('id, name, slug, description')
        .eq('id', teamId)
        .single();

      if (teamErr || !team) {
        return error(res, 'Team not found', 404, ErrorCodes.NOT_FOUND);
      }

      // Fetch all members with profile data
      const { data: members, error: membersErr } = await userClient
        .from('team_members')
        .select(`
          user_id,
          role,
          joined_at,
          profiles!team_members_user_id_fkey (
            display_name,
            avatar_url
          )
        `)
        .eq('team_id', teamId);

      if (membersErr) {
        logger.error('Export: failed to load team members', { error: membersErr, teamId });
        return error(res, 'Failed to generate report', 500, ErrorCodes.INTERNAL_ERROR);
      }

      const memberIds = (members || []).map((m: any) => m.user_id);

      if (memberIds.length === 0) {
        return success(res, {
          report: { team, members: [], stats: null, top_performers: [] },
          generated_at: generatedAt.toISOString(),
          period_start:  periodStart.toISOString(),
          period_end:    periodEnd.toISOString()
        }, 'Report generated (no members)');
      }

      // Parallel data pulls
      const [streaksRes, sessionsRes, painRes] = await Promise.all([
        supabaseAnon
          .from('user_streaks')
          .select('user_id, current_streak, highest_streak, total_points, total_sessions')
          .in('user_id', memberIds),

        supabaseAnon
          .from('scheduled_sessions')
          .select('user_id, status, completed_at')
          .in('user_id', memberIds)
          .gte('completed_at', periodStart.toISOString())
          .lte('completed_at', periodEnd.toISOString()),

        supabaseAnon
          .from('user_metrics')
          .select('user_id, value')
          .in('user_id', memberIds)
          .eq('metric_name', 'pain_score')
      ]);

      // Build maps
      const streakMap: Record<string, any> = {};
      (streaksRes.data || []).forEach((r: any) => { streakMap[r.user_id] = r; });

      const sessionsByUser: Record<string, number> = {};
      (sessionsRes.data || []).forEach((r: any) => {
        if (r.status === 'completed') {
          sessionsByUser[r.user_id] = (sessionsByUser[r.user_id] || 0) + 1;
        }
      });

      const painMap: Record<string, number | null> = {};
      (painRes.data || []).forEach((r: any) => { painMap[r.user_id] = r.value; });

      // Per-member enriched data
      const enrichedMembers = (members || []).map((m: any) => {
        const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
        const streak = streakMap[m.user_id] || {};
        return {
          user_id:         m.user_id,
          role:            m.role,
          joined_at:       m.joined_at,
          display_name:    profile?.display_name ?? null,
          avatar_url:      profile?.avatar_url   ?? null,
          current_streak:  streak.current_streak  ?? 0,
          highest_streak:  streak.highest_streak  ?? 0,
          total_points:    streak.total_points    ?? 0,
          total_sessions:  streak.total_sessions  ?? 0,
          sessions_period: sessionsByUser[m.user_id] ?? 0,
          pain_score:      painMap[m.user_id]     ?? null
        };
      });

      // Aggregate stats
      const totalSessions = Object.values(sessionsByUser).reduce((a, b) => a + b, 0);
      const painValues    = Object.values(painMap).filter((v): v is number => v !== null);
      const avgPainScore  = painValues.length > 0
        ? Math.round((painValues.reduce((a, b) => a + b, 0) / painValues.length) * 10) / 10
        : null;
      const activeMembers = Object.keys(sessionsByUser).length;

      // Top performers by total_points
      const topPerformers = [...enrichedMembers]
        .sort((a, b) => b.total_points - a.total_points)
        .slice(0, 10)
        .map((m, idx) => ({
          rank:         idx + 1,
          user_id:      m.user_id,
          display_name: m.display_name,
          total_points: m.total_points,
          sessions_period: m.sessions_period
        }));

      if (req.query.format === 'pdf') {
        const doc = new PDFDocument({ margin: 50 });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="team-wellness-report-${team.slug}.pdf"`);
        doc.pipe(res);

        // ── Title Header ──
        doc.fontSize(20).fillColor('#0F172A').text('MicroMove Team Wellness Report', { align: 'center' });
        doc.moveDown(0.5);
        doc.fontSize(12).fillColor('#64748B').text(`Team: ${team.name}`, { align: 'center' });
        doc.text(`Generated: ${generatedAt.toLocaleDateString()} | Period: ${periodStart.toLocaleDateString()} to ${periodEnd.toLocaleDateString()}`, { align: 'center' });
        doc.moveDown(1.5);

        // ── Section 1: Overview stats ──
        doc.fontSize(14).fillColor('#0F172A').text('1. Overview Statistics');
        doc.rect(50, doc.y, 500, 1).fill('#E2E8F0');
        doc.moveDown(0.5);
        
        doc.fontSize(10).fillColor('#334155');
        doc.text(`Total Members: ${memberIds.length}`);
        doc.text(`Active Members (this period): ${activeMembers}`);
        doc.text(`Total Completed Breaks (this period): ${totalSessions}`);
        doc.text(`Average Pain Score: ${avgPainScore !== null ? `${avgPainScore} / 10` : 'N/A'}`);
        doc.text(`Participation Rate: ${Math.round((activeMembers / memberIds.length) * 100)}%`);
        doc.moveDown(1.5);

        // ── Section 2: Top Performers ──
        doc.fontSize(14).fillColor('#0F172A').text('2. Top Performers (Leaderboard)');
        doc.rect(50, doc.y, 500, 1).fill('#E2E8F0');
        doc.moveDown(0.5);

        doc.fontSize(10).fillColor('#334155');
        topPerformers.forEach((p: any) => {
          doc.text(`#${p.rank} — ${p.display_name || 'Anonymous User'} (${p.total_points} points, ${p.sessions_period} breaks completed)`);
        });
        doc.moveDown(1.5);

        // ── Section 3: Member Details ──
        doc.fontSize(14).fillColor('#0F172A').text('3. Detailed Member Breakdown');
        doc.rect(50, doc.y, 500, 1).fill('#E2E8F0');
        doc.moveDown(0.5);

        doc.fontSize(10).fillColor('#334155');
        enrichedMembers.forEach((m: any) => {
          const painText = m.pain_score !== null ? `${m.pain_score}/10` : 'N/A';
          doc.text(`• ${m.display_name || 'Anonymous User'} | Streak: ${m.current_streak} days | Sessions: ${m.sessions_period} | Pain: ${painText}`);
        });

        // ── Footer ──
        const pageCount = doc.bufferedPageRange().count;
        for (let i = 0; i < pageCount; i++) {
          doc.switchToPage(i);
          doc.fontSize(8).fillColor('#94A3B8').text(
            'MicroMove Platform Wellness Report — Confidential Coach/Admin View',
            50,
            doc.page.height - 35,
            { align: 'center' }
          );
        }

        doc.end();
        return;
      }

      return success(res, {
        report: {
          team,
          members: enrichedMembers,
          stats: {
            total_members:          memberIds.length,
            active_members_period:  activeMembers,
            total_sessions_period:  totalSessions,
            avg_pain_score:         avgPainScore,
            participation_rate_pct: Math.round((activeMembers / memberIds.length) * 100)
          },
          top_performers: topPerformers
        },
        generated_at:  generatedAt.toISOString(),
        period_start:  periodStart.toISOString(),
        period_end:    periodEnd.toISOString()
      }, 'Wellness report generated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
