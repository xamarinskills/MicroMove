import { createClient } from '@supabase/supabase-js';
import { logger } from '@/utils/logger';

// In-memory cache map (5-minute TTL)
const cache = new Map<string, { data: any[]; expiresAt: number }>();

export class InsightEngine {
  static async generateInsights(userId: string, reqToken: string): Promise<any[]> {
    const cached = cache.get(userId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    try {
      const userClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${reqToken}` } } }
      );

      // Concurrent queries to gather user profiles & histories
      const [
        streaksRes,
        metricsRes,
        conditionsRes,
        sessionsRes,
        badgesRes,
        userBadgesRes
      ] = await Promise.all([
        userClient.from('user_streaks').select('*').eq('user_id', userId).maybeSingle(),
        userClient.from('user_metrics').select('metric, value').eq('user_id', userId),
        userClient.from('user_conditions').select('*, conditions(*)').eq('user_id', userId).eq('is_active', true),
        userClient.from('scheduled_sessions').select('*').eq('user_id', userId).eq('status', 'completed'),
        userClient.from('badges').select('*').eq('is_secret', false),
        userClient.from('user_badges').select('badge_id').eq('user_id', userId)
      ]);

      const streaks = streaksRes.data || { current_streak: 0, longest_streak: 0, total_sessions: 0 };
      const metrics = metricsRes.data || [];
      const userConditions = conditionsRes.data || [];
      const completedSessions = sessionsRes.data || [];
      const badges = badgesRes.data || [];
      const earnedBadgeIds = new Set((userBadgesRes.data || []).map((ub: any) => ub.badge_id));

      const insights: any[] = [];

      // ── Rule 1: Streak Personal Best ──
      if (streaks.current_streak > 0 && streaks.current_streak >= streaks.longest_streak) {
        insights.push({
          type: 'win',
          icon: '🔥',
          title: `You're on your longest streak ever!`,
          desc: `A current streak of ${streaks.current_streak} days is your all-time record. Keep the momentum going!`
        });
      }

      // ── Rule 2: Pain Drop Significant ──
      const painMetric = metrics.find((m: any) => m.metric === 'pain_score');
      const painScoreCurrent = painMetric ? Number(painMetric.value) : null;
      if (painScoreCurrent !== null) {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const { data: trailingPain } = await userClient
          .from('progress_logs')
          .select('value')
          .eq('user_id', userId)
          .eq('metric', 'pain_score')
          .lte('recorded_at', thirtyDaysAgo.toISOString())
          .order('recorded_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const painScoreBefore = trailingPain ? Number(trailingPain.value) : null;
        if (painScoreBefore !== null && painScoreBefore > painScoreCurrent) {
          const drop = painScoreBefore - painScoreCurrent;
          const dropPct = Math.round((drop / painScoreBefore) * 100);
          if (drop >= 2.0 || dropPct >= 25) {
            insights.push({
              type: 'win',
              icon: '🎉',
              title: `Your pain score dropped ${dropPct}% — excellent progress!`,
              desc: `Your overall pain level decreased from ${painScoreBefore} to ${painScoreCurrent} over the last 30 days. Your consistency is paying off.`
            });
          }
        }
      }

      // ── Rule 3: Power Day ──
      if (completedSessions.length >= 5) {
        const weekdayCounts: Record<string, number> = {};
        const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        completedSessions.forEach((s: any) => {
          const date = new Date(s.completed_at || s.scheduled_at);
          const dayName = weekdays[date.getDay()];
          weekdayCounts[dayName] = (weekdayCounts[dayName] || 0) + 1;
        });

        let powerDay = '';
        let maxCount = 0;
        Object.entries(weekdayCounts).forEach(([dayName, count]) => {
          if (count > maxCount) {
            maxCount = count;
            powerDay = dayName;
          }
        });

        if (powerDay) {
          const pct = Math.round((maxCount / completedSessions.length) * 100);
          insights.push({
            type: 'tip',
            icon: '💡',
            title: `${powerDay} is your power day — ${pct}% completion rate`,
            desc: `You complete the highest percentage of your breaks on ${powerDay}s. Consider scheduling your key focus breaks on this day.`
          });
        }
      }

      // ── Rule 4: Morning Momentum ──
      if (completedSessions.length >= 5) {
        let morningCount = 0;
        completedSessions.forEach((s: any) => {
          const date = new Date(s.completed_at || s.scheduled_at);
          const hour = date.getHours();
          if (hour < 12) {
            morningCount++;
          }
        });

        const morningPct = Math.round((morningCount / completedSessions.length) * 100);
        if (morningPct >= 60) {
          insights.push({
            type: 'tip',
            icon: '⚡',
            title: `Morning Momentum: you complete ${morningPct}% of breaks before noon`,
            desc: `You're highly active in the morning hours. Starting strong is an excellent strategy to keep fatigue at bay throughout the work day.`
          });
        }
      }

      // ── Rule 5: Badge Close ──
      const totalSessions = streaks.total_sessions || 0;
      const longestStreak = streaks.longest_streak || 0;

      for (const badge of badges) {
        if (earnedBadgeIds.has(badge.id)) continue;
        
        let progressPct = 0;
        if (badge.condition_type === 'session_count' && badge.condition_value) {
          progressPct = Math.round((totalSessions / badge.condition_value) * 100);
        } else if (badge.condition_type === 'streak_days' && badge.condition_value) {
          progressPct = Math.round((longestStreak / badge.condition_value) * 100);
        }

        if (progressPct >= 75 && progressPct < 100) {
          insights.push({
            type: 'tip',
            icon: '🎯',
            title: `You're close to unlocking the ${badge.name} badge`,
            desc: `You've completed ${progressPct}% of the requirement. Keep going to earn it soon!`
          });
          break; // Show at most one badge progress warning
        }
      }

      // ── Rule 6: Lagging Area ──
      if (userConditions.length > 0 && completedSessions.length > 0) {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const recentSessionIds = completedSessions
          .filter((s: any) => new Date(s.completed_at || s.scheduled_at) >= sevenDaysAgo)
          .map((s: any) => s.id);

        let completedPainAreas = new Set<string>();
        if (recentSessionIds.length > 0) {
          const { data: recentExs } = await userClient
            .from('session_exercises')
            .select('exercises(pain_areas)')
            .in('session_id', recentSessionIds);

          (recentExs || []).forEach((re: any) => {
            const ex = Array.isArray(re.exercises) ? re.exercises[0] : re.exercises;
            if (ex && ex.pain_areas) {
              ex.pain_areas.forEach((area: string) => completedPainAreas.add(area.toLowerCase()));
            }
          });
        }

        for (const uc of userConditions) {
          const cond = Array.isArray(uc.conditions) ? uc.conditions[0] : uc.conditions;
          if (!cond) continue;

          const region = (cond.body_region || '').toLowerCase();
          const condName = (cond.name || '').toLowerCase();

          const completedRecent = Array.from(completedPainAreas).some(area => 
            area.includes(region) || area.includes(condName) || condName.includes(area)
          );

          if (!completedRecent) {
            insights.push({
              type: 'info',
              icon: '📊',
              title: `${cond.name} relief is lagging — needs attention`,
              desc: `You haven't completed any targeted exercises for your ${cond.name} in the last 7 days. Try scheduling a quick neck or shoulder break today.`
            });
            break; // Show at most one lagging area advice
          }
        }
      }

      // ── Empty State Default Insights ──
      if (insights.length === 0) {
        insights.push({
          type: 'info',
          icon: '🌱',
          title: 'Welcome to your Progress Insights!',
          desc: 'Complete your scheduled breaks and log your pain levels to unlock personalized consistency tips and achievements.'
        });
      }

      // Cache results
      cache.set(userId, {
        data: insights,
        expiresAt: Date.now() + 1000 * 60 * 5
      });

      return insights;
    } catch (err) {
      logger.error('Insight generation failed', { error: (err as Error).message, userId });
      return [
        {
          type: 'info',
          icon: '🌱',
          title: 'Welcome to your Progress Insights!',
          desc: 'Complete your scheduled breaks and log your pain levels to unlock personalized consistency tips and achievements.'
        }
      ];
    }
  }
}
