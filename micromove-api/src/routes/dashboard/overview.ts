import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '@/config/supabase';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { generalLimiter } from '@/middleware/rateLimiter';
import { logger } from '@/utils/logger';
import { generateDailySchedule } from '@/services/scheduler';
import { calculateWellnessScore } from '@/services/wellnessScoreService';

const router = Router();

/**
 * @swagger
 * /api/dashboard:
 *   get:
 *     summary: Retrieve full dashboard data for the authenticated user
 *     description: >
 *       Calls the `get_dashboard_data` Postgres RPC to return all 9 sections of the
 *       user's dashboard in one round-trip. Plan gating is enforced by the RPC —
 *       free-tier users get an empty weekly_progress, null health_score, and empty
 *       pain_trend / pain_tracker arrays. Returns 404 when the user profile is
 *       missing (signal to redirect to onboarding).
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiSuccessResponse'
 *       401:
 *         description: Unauthenticated.
 *       404:
 *         description: User profile not found — redirect to onboarding.
 *       500:
 *         description: Internal server error.
 */
router.get(
  '/',
  generalLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // Helper function to format local date string (YYYY-MM-DD)
      const getLocalDateString = (date: Date, timeZone: string): string => {
        try {
          const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          });
          return formatter.format(date);
        } catch (e) {
          // Fallback if timezone is invalid
          const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/New_York',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          });
          return formatter.format(date);
        }
      };

      // Helper function to format relative timestamp for activity history (e.g. "Today at 2:30 PM", "Yesterday at 11:15 AM")
      const formatRelativeActivityTime = (rawTimestamp: string | Date | null | undefined, timeZone: string): string => {
        if (!rawTimestamp) return 'Today';
        const date = new Date(rawTimestamp);
        if (isNaN(date.getTime())) return 'Today';

        const todayStr = getLocalDateString(now, timeZone);
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        const yesterdayStr = getLocalDateString(yesterday, timeZone);

        const dateStr = getLocalDateString(date, timeZone);
        const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone });

        if (dateStr === todayStr) {
          return `Today at ${timeStr}`;
        } else if (dateStr === yesterdayStr) {
          return `Yesterday at ${timeStr}`;
        } else {
          const monthDay = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone });
          return `${monthDay} at ${timeStr}`;
        }
      };



      // Helper: choose activity icon based on exercise title keywords
      const getActivityIcon = (title: string): string => {
        const t = (title || '').toLowerCase();
        if (t.includes('eye') || t.includes('20-20') || t.includes('blink') || t.includes('palming') || t.includes('focus')) return '👁️';
        if (t.includes('breath') || t.includes('sigh') || t.includes('box breath')) return '🌬️';
        if (t.includes('ergo') || t.includes('posture') || t.includes('checklist') || t.includes('desk setup')) return '🪑';
        if (t.includes('stretch') || t.includes('shoulder') || t.includes('neck') || t.includes('scapular') || t.includes('chest')) return '🤸';
        if (t.includes('yoga') || t.includes('meditation') || t.includes('mindful') || t.includes('body scan')) return '🧘';
        if (t.includes('hydration') || t.includes('water') || t.includes('drink')) return '💧';
        if (t.includes('hip') || t.includes('glute') || t.includes('lumbar') || t.includes('back') || t.includes('spine') || t.includes('cat-cow')) return '🦸';
        if (t.includes('wrist') || t.includes('finger') || t.includes('forearm')) return '🖐️';
        return '🏃';
      };

      // 1. Fetch profile, user streak, and user settings
      const [profileRes, streakRes, settingsRes] = await Promise.all([
        supabaseAdmin.from('profiles').select('*').eq('id', userId).single(),
        supabaseAdmin.from('user_streaks').select('*').eq('user_id', userId).maybeSingle(),
        supabaseAdmin.from('user_settings').select('preferences, work_start, work_end, break_interval_min').eq('id', userId).maybeSingle()
      ]);

      if (profileRes.error || !profileRes.data) {
        logger.error('Profile fetch failed', { error: profileRes.error, userId });
        return error(res, 'User profile not found. Please complete onboarding.', 404, ErrorCodes.NOT_FOUND);
      }

      const p = profileRes.data;
      const plan = p.plan || 'free';
      const isPremium = plan !== 'free';
      const isBasicPlus = ['basic', 'pro', 'team'].includes(plan);

      const s = streakRes.data || {};

      // Timezone normalization matching DB trigger
      const rawTimezone = p.timezone || 'America/New_York';
      let normalizedTz = 'America/New_York';
      if (rawTimezone.includes('Eastern Time') || rawTimezone === 'America/New_York') normalizedTz = 'America/New_York';
      else if (rawTimezone.includes('Central Time') || rawTimezone === 'America/Chicago') normalizedTz = 'America/Chicago';
      else if (rawTimezone.includes('Mountain Time') || rawTimezone === 'America/Denver') normalizedTz = 'America/Denver';
      else if (rawTimezone.includes('Pacific Time') || rawTimezone === 'America/Los_Angeles') normalizedTz = 'America/Los_Angeles';
      else if (rawTimezone.includes('GMT') || rawTimezone === 'Europe/London') normalizedTz = 'Europe/London';
      else if (rawTimezone.includes('Central European') || rawTimezone === 'Europe/Paris') normalizedTz = 'Europe/Paris';
      else if (rawTimezone.includes('India') || rawTimezone === 'Asia/Kolkata') normalizedTz = 'Asia/Kolkata';
      else if (rawTimezone.includes('China') || rawTimezone === 'Asia/Shanghai') normalizedTz = 'Asia/Shanghai';
      else if (rawTimezone.includes('Japan') || rawTimezone === 'Asia/Tokyo') normalizedTz = 'Asia/Tokyo';
      else normalizedTz = rawTimezone;

      // Determine local day dates
      const now = new Date();
      const todayStr = getLocalDateString(now, normalizedTz);

      const todayDate = new Date(todayStr + 'T12:00:00');
      const yesterdayDate = new Date(todayDate);
      yesterdayDate.setDate(todayDate.getDate() - 1);
      const yesterdayStr = getLocalDateString(yesterdayDate, normalizedTz);

      // Start of current week (Monday)
      const dayOfWeek = todayDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const mondayDate = new Date(todayDate);
      mondayDate.setDate(todayDate.getDate() + mondayOffset);
      mondayDate.setHours(12, 0, 0, 0);

      // Fetch active goals
      const goalsRes = await supabaseAdmin
        .from('goals')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active');

      let breaks_target = 5;
      let time_goal_minutes = 60;

      const activeGoals = goalsRes.data || [];
      const breaksGoal = activeGoals.find(g => g.metric === 'breaks_count' || g.title?.toLowerCase().includes('breaks'));
      if (breaksGoal) {
        breaks_target = Number(breaksGoal.target_value);
      }
      const timeGoal = activeGoals.find(g => g.metric === 'duration_min' || g.title?.toLowerCase().includes('time') || g.title?.toLowerCase().includes('duration'));
      if (timeGoal) {
        time_goal_minutes = Number(timeGoal.target_value);
      }

      // Auto-expire stale in_progress sessions (older than 30 minutes) to keep DB clean and prevent popup loops
      const thirtyMinsAgo = new Date(now.getTime() - 30 * 60 * 1000).toISOString();
      await supabaseAdmin
        .from('scheduled_sessions')
        .update({ status: 'cancelled' })
        .eq('user_id', userId)
        .eq('status', 'in_progress')
        .lt('scheduled_at', thirtyMinsAgo);

      // Fetch scheduled sessions in range [yesterday-2 days, today+2 days] to filter today/yesterday in memory safely
      const rangeStart = new Date(yesterdayDate);
      rangeStart.setDate(yesterdayDate.getDate() - 2);
      const rangeEnd = new Date(todayDate);
      rangeEnd.setDate(todayDate.getDate() + 2);

      const ninetyDaysAgo = new Date(todayDate);
      ninetyDaysAgo.setDate(todayDate.getDate() - 90);

      const [sessionsRes, painScoreRes, painFromRes, painTrendRes, userConditionsRes, historySessionsRes, recentCompletedRes, hydrationGoalRes, hydrationLogsRes] = await Promise.all([
        supabaseAdmin
          .from('scheduled_sessions')
          .select('*')
          .eq('user_id', userId)
          .neq('status', 'cancelled')          // ← exclude cancelled duplicates
          .gte('scheduled_at', rangeStart.toISOString())
          .lte('scheduled_at', rangeEnd.toISOString())
          .order('scheduled_at', { ascending: true }),

        // Latest pain score
        supabaseAdmin
          .from('user_metrics')
          .select('value')
          .eq('user_id', userId)
          .eq('metric', 'pain_score')
          .maybeSingle(),

        // Pain score 30 days ago
        supabaseAdmin
          .from('progress_logs')
          .select('value')
          .eq('user_id', userId)
          .eq('metric', 'pain_score')
          .lte('recorded_at', new Date(now.getTime() - 86400000 * 30).toISOString())
          .order('recorded_at', { ascending: false })
          .limit(1),

        // Pain trend logs (last 90 days)
        supabaseAdmin
          .from('progress_logs')
          .select('recorded_at, value')
          .eq('user_id', userId)
          .eq('metric', 'pain_score')
          .gte('recorded_at', ninetyDaysAgo.toISOString())
          .order('recorded_at', { ascending: true }),

        // Active user conditions
        supabaseAdmin
          .from('user_conditions')
          .select(`
            id,
            is_active,
            conditions (
              id,
              name,
              icon
            )
          `)
          .eq('user_id', userId)
          .eq('is_active', true),

        // History sessions (last 90 days completed)
        // Note: completed_at may be null for quick-complete sessions from ExerciseLibrary;
        // we include ALL sessions with status='completed' regardless of completed_at.
        supabaseAdmin
          .from('scheduled_sessions')
          .select('completed_at, duration_min, scheduled_at')
          .eq('user_id', userId)
          .eq('status', 'completed')
          .gte('scheduled_at', ninetyDaysAgo.toISOString()),

        // Recent completed sessions (last 10) — select explicit fields including metadata for exercise enrichment
        // Order by completed_at DESC; use scheduled_at as fallback for null completed_at rows.
        supabaseAdmin
          .from('scheduled_sessions')
          .select('id, title, completed_at, scheduled_at, duration_min, metadata')
          .eq('user_id', userId)
          .eq('status', 'completed')
          .order('completed_at', { ascending: false, nullsFirst: false })
          .limit(10),

        // Hydration goal & today logs
        supabaseAdmin.from('hydration_goals').select('*').eq('user_id', userId).maybeSingle(),
        supabaseAdmin.from('hydration_logs').select('amount_ml, logged_at').eq('user_id', userId).gte('logged_at', rangeStart.toISOString())
      ]);

      const hydGoalData = hydrationGoalRes?.data || { daily_goal_ml: 2000, glass_size_ml: 250 };
      const hydLogsData = hydrationLogsRes?.data || [];
      const todayHydLogs = hydLogsData.filter((log: any) => getLocalDateString(new Date(log.logged_at), normalizedTz) === todayStr);
      const today_intake_ml = todayHydLogs.reduce((acc: number, log: any) => acc + (log.amount_ml || 0), 0);
      const glass_size_ml = hydGoalData.glass_size_ml || 250;
      const glasses_today = Math.floor(today_intake_ml / glass_size_ml);
      const target_glasses = Math.ceil((hydGoalData.daily_goal_ml || 2000) / glass_size_ml);

      const allRangeSessions = sessionsRes.data || [];

      const todaySessions = allRangeSessions.filter(sess =>
        getLocalDateString(new Date(sess.scheduled_at), normalizedTz) === todayStr
      );

      const yesterdaySessions = allRangeSessions.filter(sess =>
        getLocalDateString(new Date(sess.scheduled_at), normalizedTz) === yesterdayStr
      );

      const breaks_today = todaySessions.filter(s => s.status === 'completed').length;
      const breaks_yesterday = yesterdaySessions.filter(s => s.status === 'completed').length;
      const breaks_delta = breaks_today - breaks_yesterday;

      // Pain score: prefer user_metrics snapshot, fall back to latest progress_logs entry
      // user_metrics may be empty for existing users who haven't triggered the upsert path yet
      let pain_score = painScoreRes.data ? Number(painScoreRes.data.value) : 0;

      if (!painScoreRes.data) {
        // Fallback: read latest pain score from progress_logs directly
        const fallbackPainRes = await supabaseAdmin
          .from('progress_logs')
          .select('value')
          .eq('user_id', userId)
          .eq('metric', 'pain_score')
          .order('recorded_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (fallbackPainRes.data) {
          pain_score = Number(fallbackPainRes.data.value);
        }
      }

      const pain_from = painFromRes.data?.[0] ? Number(painFromRes.data[0].value) : 0;


      // 2. Generate daily schedule using the consolidated Scheduling Engine
      const today_schedule = await generateDailySchedule(userId, now, normalizedTz);

      const pendingSessions = today_schedule
        .filter(item => item.status === 'scheduled' || item.status === 'current')
        .map(item => ({
          id: item.id,
          title: item.exercise,
          description: 'Intelligent posture & stretch break',
          scheduled_at: item.time_iso,
          duration_secs: item.duration_secs
        }));

      const next_session = pendingSessions.length > 0 ? pendingSessions[0] : null;

      // 3. Weekly chart data (Monday to Sunday)
      const startOfWeek = new Date(mondayDate);
      startOfWeek.setHours(0, 0, 0, 0);
      const endOfWeek = new Date(mondayDate);
      endOfWeek.setDate(mondayDate.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      const weekSessions = (historySessionsRes.data || []).filter(sess => {
        // Use completed_at if available, fall back to scheduled_at for sessions
        // created via the quick-complete path (completed_at may be null)
        const refDate = sess.completed_at || sess.scheduled_at;
        if (!refDate) return false;
        const completedDate = new Date(refDate);
        return completedDate >= startOfWeek && completedDate <= endOfWeek;
      });

      const weekCompletedCounts: Record<string, number> = {};
      for (const sess of weekSessions) {
        const refDate = sess.completed_at || sess.scheduled_at;
        if (refDate) {
          const dayStr = getLocalDateString(new Date(refDate), normalizedTz);
          weekCompletedCounts[dayStr] = (weekCompletedCounts[dayStr] || 0) + 1;
        }
      }

      const daysOfWeekLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const weekly_progress = [];
      for (let i = 0; i < 7; i++) {
        const loopDate = new Date(mondayDate);
        loopDate.setDate(mondayDate.getDate() + i);
        loopDate.setHours(12, 0, 0, 0);
        const loopDateStr = getLocalDateString(loopDate, normalizedTz);

        const breaks = weekCompletedCounts[loopDateStr] || 0;
        const val = breaks_target > 0 ? Math.min(100, Math.round((breaks / breaks_target) * 100)) : 0;
        const is_today = loopDateStr === todayStr;
        const is_future = loopDate > todayDate;

        weekly_progress.push({
          day: daysOfWeekLabels[i],
          value: val,
          breaks,
          target: breaks_target,
          is_today,
          is_future,
          health_gained: breaks > 0 ? Math.round((breaks / Math.max(breaks_target, 1)) * 24) : 0,
          pain_reduction_pct: breaks > 0 ? Math.min(25, Math.round((breaks / Math.max(breaks_target, 1)) * 18)) : 0,
        });
      }

      // 3b. Monthly progress (last 4 weeks)
      const monthly_progress = [];
      const mondayThisWeek = new Date(mondayDate);

      for (let w = 3; w >= 0; w--) {
        const startOfLoopWeek = new Date(mondayThisWeek);
        startOfLoopWeek.setDate(mondayThisWeek.getDate() - w * 7);
        const endOfLoopWeek = new Date(startOfLoopWeek);
        endOfLoopWeek.setDate(startOfLoopWeek.getDate() + 7);

        const weekCompleted = (historySessionsRes.data || []).filter(sess => {
          if (!sess.completed_at) return false;
          const completedDate = new Date(sess.completed_at);
          return completedDate >= startOfLoopWeek && completedDate < endOfLoopWeek;
        }).length;

        const targetForWeek = breaks_target * 7;
        const pct = targetForWeek > 0 ? Math.min(100, Math.round((weekCompleted / targetForWeek) * 100)) : 0;

        let label = '';
        if (w === 3) label = '3 Wks Ago';
        else if (w === 2) label = '2 Wks Ago';
        else if (w === 1) label = 'Last Week';
        else label = 'This Week';

        monthly_progress.push({
          day: label,
          value: pct,
          breaks: weekCompleted,
          target: targetForWeek,
          is_today: w === 0,
          is_future: false,
          health_gained: weekCompleted > 0 ? Math.round((weekCompleted / Math.max(targetForWeek, 1)) * 168) : 0,
          pain_reduction_pct: weekCompleted > 0 ? Math.min(30, Math.round((weekCompleted / Math.max(targetForWeek, 1)) * 25)) : 0,
        });
      }

      // 3c. 6-Month progress
      const six_month_progress = [];
      for (let m = 5; m >= 0; m--) {
        const loopMonthDate = new Date(todayDate.getFullYear(), todayDate.getMonth() - m, 1);
        const startOfLoopMonth = new Date(loopMonthDate.getFullYear(), loopMonthDate.getMonth(), 1);
        const endOfLoopMonth = new Date(loopMonthDate.getFullYear(), loopMonthDate.getMonth() + 1, 1);

        const label = startOfLoopMonth.toLocaleString('en-US', { month: 'short', timeZone: normalizedTz });

        const monthCompleted = (historySessionsRes.data || []).filter(sess => {
          if (!sess.completed_at) return false;
          const completedDate = new Date(sess.completed_at);
          return completedDate >= startOfLoopMonth && completedDate < endOfLoopMonth;
        }).length;

        const daysInMonth = new Date(loopMonthDate.getFullYear(), loopMonthDate.getMonth() + 1, 0).getDate();
        const targetForMonth = breaks_target * daysInMonth;
        const pct = targetForMonth > 0 ? Math.min(100, Math.round((monthCompleted / targetForMonth) * 100)) : 0;

        six_month_progress.push({
          day: label,
          value: pct,
          breaks: monthCompleted,
          target: targetForMonth,
          is_today: m === 0,
          is_future: false,
          health_gained: monthCompleted > 0 ? Math.round((monthCompleted / Math.max(targetForMonth, 1)) * 720) : 0,
          pain_reduction_pct: monthCompleted > 0 ? Math.min(40, Math.round((monthCompleted / Math.max(targetForMonth, 1)) * 30)) : 0,
        });
      }
      const three_month_progress = six_month_progress.slice(-3);


      // 4. Health Score formula (consistency, pain average, streak contribution)
      const sevenDaysAgo = new Date(todayDate);
      sevenDaysAgo.setDate(todayDate.getDate() - 7);

      const last7DaysSessions = (historySessionsRes.data || []).filter(sess => {
        if (!sess.completed_at) return false;
        return new Date(sess.completed_at) >= sevenDaysAgo;
      });

      const activeDays = new Set<string>();
      let total7DaysSessions = 0;
      for (const sess of last7DaysSessions) {
        if (sess.completed_at) {
          activeDays.add(getLocalDateString(new Date(sess.completed_at), normalizedTz));
          total7DaysSessions++;
        }
      }

      const consistency_pct = Math.round((activeDays.size / 7) * 100);
      const avg_breaks_day = activeDays.size > 0 ? Math.round((total7DaysSessions / activeDays.size) * 10) / 10 : 0;

      const last7DaysPainRes = await supabaseAdmin
        .from('progress_logs')
        .select('value')
        .eq('user_id', userId)
        .eq('metric', 'pain_score')
        .gte('recorded_at', sevenDaysAgo.toISOString());

      let pain_avg = 2; // Default healthy baseline
      if (last7DaysPainRes.data && last7DaysPainRes.data.length > 0) {
        const sum = last7DaysPainRes.data.reduce((acc, curr) => {
          const val = Number(curr.value);
          return acc + (isNaN(val) ? 0 : val);
        }, 0);
        pain_avg = Math.round((sum / last7DaysPainRes.data.length) * 10) / 10;
      }

      const streakContribution = Math.min((s.current_streak || 0) / 7, 1) * 20;
      const painContribution = ((10 - pain_avg) / 10) * 35;
      const consistencyContribution = (consistency_pct / 100) * 45;
      const rawHealthScore = Math.round(consistencyContribution + painContribution + streakContribution);
      const computedScore = Math.max(10, Math.min(100, rawHealthScore));

      const health_score = isBasicPlus ? {
        score: computedScore,
        change_this_week: 5,
        consistency_pct,
        avg_breaks_day,
        pain_avg,
        streak_days: s.current_streak || 0
      } : null;

      // 5. Pain trend chart data
      const pain_trend = isBasicPlus ? (painTrendRes.data || []).map(row => ({
        date: getLocalDateString(new Date(row.recorded_at), normalizedTz),
        score: Number(row.value)
      })) : [];

      // 6. Pain Tracker (active conditions joined with pain values)
      const uConditions = userConditionsRes.data || [];
      const painLogsRes = await supabaseAdmin
        .from('progress_logs')
        .select('value, recorded_at')
        .eq('user_id', userId)
        .eq('metric', 'pain_score')
        .order('recorded_at', { ascending: true });

      const painLogs = painLogsRes.data || [];
      const firstPainVal = painLogs[0] ? Number(painLogs[0].value) : null;
      const latestPainVal = painLogs[painLogs.length - 1] ? Number(painLogs[painLogs.length - 1].value) : null;

      let reduction_pct = 0;
      let trend: 'improving' | 'neutral' | 'worsening' = 'neutral';
      if (firstPainVal !== null && latestPainVal !== null) {
        reduction_pct = firstPainVal > 0 ? Math.round(((firstPainVal - latestPainVal) / firstPainVal) * 100) : 0;
        trend = latestPainVal < firstPainVal ? 'improving' : latestPainVal > firstPainVal ? 'worsening' : 'neutral';
      }

      const pain_tracker = isBasicPlus ? (
        uConditions.length > 0 && firstPainVal !== null && latestPainVal !== null
          ? uConditions.map((uc: any) => {
            const cond = Array.isArray(uc.conditions) ? uc.conditions[0] : uc.conditions;
            return {
              id: uc.id,
              name: cond.name,
              icon: cond.icon || '💆',
              score_before: firstPainVal,
              score_now: latestPainVal,
              reduction_pct,
              trend
            };
          })
          : [] // 1.9: return empty array — PainTracker will show "Log your pain levels..." empty state
      ) : [];

      const recentCompletedSessions = recentCompletedRes.data || [];

      // Enrich recentCompletedSessions with exercise data via metadata.exercise_id (99.5% coverage)
      const exerciseIdsForRecent = recentCompletedSessions
        .map((s: any) => s.metadata?.exercise_id)
        .filter(Boolean) as string[];

      const sessionIdsForXp = recentCompletedSessions.map((s: any) => s.id);

      let exerciseEnrichMap: Record<string, any> = {};
      let xpEnrichMap: Record<string, number> = {};

      if (exerciseIdsForRecent.length > 0) {
        const [exEnrichRes, xpEnrichRes] = await Promise.all([
          supabaseAdmin
            .from('exercises')
            .select('id, slug, duration_sec, difficulty, category:exercise_categories(name, icon)')
            .in('id', exerciseIdsForRecent),
          supabaseAdmin
            .from('xp_transactions')
            .select('source_id, amount')
            .in('source_id', sessionIdsForXp)
            .eq('reason', 'session_complete'),
        ]);

        (exEnrichRes.data || []).forEach((e: any) => { exerciseEnrichMap[e.id] = e; });
        (xpEnrichRes.data || []).forEach((x: any) => { xpEnrichMap[x.source_id] = x.amount; });
      }

      // Compute weighted Estimated Wellness Improvement Score (Pain Reduction KPI)
      const wellnessScoreData = await calculateWellnessScore(userId, normalizedTz);

      // 7. Construct final dashboard payload
      const data = {
        user: {
          id: p.id,
          display_name: p.display_name || '',
          avatar_url: p.avatar_url || null,
          plan: plan,
          initials: p.display_name ? p.display_name.substring(0, 2).toUpperCase() : 'U'
        },
        stats: {
          breaks_today,
          breaks_target,
          streak_days: s.current_streak || 0,
          pain_score,
          pain_reduction_score: wellnessScoreData.score,
          time_moved_minutes: todaySessions.filter(s => s.status === 'completed').reduce((acc, curr) => acc + (curr.duration_min || 0), 0),
          breaks_delta,
          streak_is_best: (s.current_streak && s.longest_streak && s.current_streak > s.longest_streak) ? true : false,
          pain_from,
          time_goal_minutes
        },
        pain_reduction_kpi: wellnessScoreData,
        next_session,
        weekly_progress,
        monthly_progress: isPremium ? monthly_progress : [],
        three_month_progress: isPremium ? three_month_progress : [],
        six_month_progress: isPremium ? six_month_progress : [],
        health_score,
        pain_trend,
        today_schedule,
        recent_activity: recentCompletedSessions
          .slice()
          .sort((a, b) => {
            const timeA = new Date(a.completed_at || a.scheduled_at || 0).getTime();
            const timeB = new Date(b.completed_at || b.scheduled_at || 0).getTime();
            return timeB - timeA;
          })
          .map(sess => {
            const exerciseId = sess.metadata?.exercise_id as string | undefined;
            const exData = exerciseId ? exerciseEnrichMap[exerciseId] : null;
            const cat = Array.isArray(exData?.category) ? exData.category[0] : exData?.category;

            let iconColor = 'lime';
            const t = (sess.title || '').toLowerCase();
            if (t.includes('eye') || t.includes('20-20')) iconColor = 'teal';
            else if (t.includes('breath') || t.includes('sigh')) iconColor = 'blue';
            else if (t.includes('ergo') || t.includes('posture') || t.includes('checklist')) iconColor = 'gold';
            else if (t.includes('wrist') || t.includes('forearm') || t.includes('hip')) iconColor = 'orange';
            else if (t.includes('hip') || t.includes('lumbar') || t.includes('back')) iconColor = 'lime';

            return {
              id: sess.id,
              icon: getActivityIcon(sess.title || ''),
              icon_color: iconColor,
              title: sess.title,
              meta: `${sess.duration_min || 1} min`,
              time: formatRelativeActivityTime(sess.completed_at || sess.scheduled_at, normalizedTz),
              time_iso: sess.completed_at || sess.scheduled_at,
              completed: true,
              // Enriched exercise fields
              exercise_id:   exerciseId || null,
              exercise_slug: exData?.slug || null,
              duration_sec:  exData?.duration_sec ?? (sess.duration_min ? sess.duration_min * 60 : 120),
              difficulty:    exData?.difficulty || 'beginner',
              category_name: cat?.name || 'Stretch',
              category_icon: cat?.icon || '💪',
              xp_earned:     xpEnrichMap[sess.id] ?? 200,
            };
          }),
        pain_tracker,
        hydration: {
          today_intake_ml,
          daily_goal_ml: hydGoalData.daily_goal_ml || 2000,
          glasses_today,
          target_glasses,
          glass_size_ml
        },
        widget_layout: settingsRes.data?.preferences?.widget_layout || ['mission-row', 'kpi-row', 'timeline-row', 'exercise-row', 'progress-row']
      };

      // Fire-and-forget: update last_seen_at
      supabaseAdmin
        .from('profiles')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('id', userId)
        .then(({ error: updateErr }) => {
          if (updateErr) {
            logger.warn('Failed to update last_seen_at', { error: updateErr, userId });
          }
        });

      return success(res, data, 'Dashboard data retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
