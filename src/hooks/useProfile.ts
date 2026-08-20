// src/hooks/useProfile.ts
// Composite hook for the My Profile page.
// Orchestrates existing hooks + a direct XP query — no backend changes needed.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/auth.store';
import { useSettings } from './useSettings';
import { useDashboard } from './useDashboard';
import { api, ROUTES } from '../lib/api';

// ── XP shape from GET /api/xp/total ─────────────────────────────────────────
interface XpTotal {
  total_points?: number;
  total_xp?: number;
  today_points?: number;
  week_points?: number;
}

// ── Body focus area (derived client-side) ────────────────────────────────────
export interface BodyFocusArea {
  name: string;
  emoji: string;
  count: number;
  pct: number;        // 0-100, relative to the top category
  fillClass: string;  // CSS colour class
}

// ── Weekly bar item ──────────────────────────────────────────────────────────
export interface WeeklyBar {
  day: string;    // "Mon", "Tue" …
  breaks: number;
  isToday: boolean;
  isFuture: boolean;
  heightPct: number; // 0-100 for bar height
}

// ── Streak day-dot ───────────────────────────────────────────────────────────
export type DotState = 'done' | 'today' | 'empty';

// ── Hook return type ─────────────────────────────────────────────────────────
export interface ProfileData {
  // Identity
  displayName: string;
  initials: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  email: string;
  bio: string | null;
  jobTitle: string | null;
  department: string | null;
  memberSince: string | null;
  plan: string;
  isPro: boolean;

  // KPIs
  kpis: {
    streak: number;
    bestStreak: number;
    breaksThisWeek: number;
    breaksWeekDelta: number;
    totalXp: number;
    xpThisWeek: number;
    healthScore: number;
    healthScoreChange: number;
  };

  // Weekly activity chart
  weeklyBars: WeeklyBar[];

  // Body focus areas (top 5 by session count)
  bodyFocus: BodyFocusArea[];

  // Earned + in-progress badges (from dashboard badges data)
  earnedBadges: Array<{
    id: string;
    name: string;
    emoji: string;
    description: string;
    category?: string;
    points?: number;
    accentColor: string;
    bgColor: string;
    isNew?: boolean;
    earnedAt?: string | null;
  }>;
  inProgressBadges: Array<{
    id: string;
    name: string;
    emoji: string;
    description: string;
    category?: string;
    points?: number;
    progressPct: number;
    remaining: string;
  }>;

  // Recent activity (from dashboard)
  recentActivity: Array<{
    id: string;
    icon: string;
    iconBg: string;
    title: string;
    category?: string;
    meta: string;
    time: string;
    timeIso?: string;
    isToday?: boolean;
    dotColor: string;
    xpEarned?: number;
  }>;

  // Streak ring + day dots (right column)
  streakInfo: {
    currentStreak: number;
    bestStreak: number;
    label: string;
    dots: DotState[];          // 20 dots representing recent days
    ringPct: number;           // 0-100 for SVG stroke offset
    milestoneTarget: number;
    daysToMilestone: number;
  };

  // Daily goals (right column)
  dailyGoals: Array<{
    label: string;
    emoji: string;
    current: number;
    target: number;
    pct: number;
    fillClass: string;
  }>;

  // Pain status (right column)
  painStatus: Array<{
    area: string;
    score: number;
    pct: number;
    fillClass: string;
    color: string;
  }>;

  // Quick settings snapshot (right column)
  quickSettings: {
    workSchedule: string;
    breakFrequency: string;
    notificationsEnabled: boolean;
    voiceGuidanceEnabled: boolean;
    quietHoursEnabled: boolean;
    quietHours: string;
  };

  // Plan info
  planInfo: {
    name: string;
    badge: string;
    features: string[];
    renewsAt: string | null;
  };

  // Loading / error
  isLoading: boolean;
  isError: boolean;
}

// ── Category metadata for body focus section ─────────────────────────────────
const CATEGORY_META: Record<string, { emoji: string; fillClass: string; label: string }> = {
  neck:         { emoji: '🦒', fillClass: 'pp-fill-lime',   label: 'Neck & Upper Back' },
  back:         { emoji: '🦸', fillClass: 'pp-fill-teal',   label: 'Back & Core'       },
  wrists:       { emoji: '💻', fillClass: 'pp-fill-blue',   label: 'Wrists & Forearms' },
  eyes:         { emoji: '👁',  fillClass: 'pp-fill-gold',   label: 'Eye Care'          },
  hips:         { emoji: '🦵', fillClass: 'pp-fill-orange', label: 'Hips & Legs'       },
  shoulders:    { emoji: '💪', fillClass: 'pp-fill-pink',   label: 'Shoulders'         },
  general:      { emoji: '🧘', fillClass: 'pp-fill-lime',   label: 'General Wellness'  },
  stretching:   { emoji: '🤸', fillClass: 'pp-fill-teal',   label: 'Stretching'        },
  breathing:    { emoji: '🌬️', fillClass: 'pp-fill-blue',   label: 'Breathing'         },
  mindfulness:  { emoji: '🧠', fillClass: 'pp-fill-gold',   label: 'Mindfulness'       },
};

// badge accent colours — cycle through these
const BADGE_ACCENTS = [
  { bg: 'rgba(200,241,53,.1)',  color: '#C8F135', dotClass: 'pp-dot-lime'   },
  { bg: 'rgba(241,169,53,.1)', color: '#F1A935', dotClass: 'pp-dot-orange' },
  { bg: 'rgba(53,241,200,.1)', color: '#35F1C8', dotClass: 'pp-dot-teal'   },
  { bg: 'rgba(53,140,241,.1)', color: '#358CF1', dotClass: 'pp-dot-blue'   },
  { bg: 'rgba(241,53,140,.1)', color: '#F1358C', dotClass: 'pp-dot-pink'   },
  { bg: 'rgba(245,197,66,.1)', color: '#F5C542', dotClass: 'pp-dot-gold'   },
];

const PAIN_FILL: Record<number, { fillClass: string; color: string }> = {
  0: { fillClass: 'pp-fill-lime',   color: 'var(--accent)'           },
  1: { fillClass: 'pp-fill-teal',   color: 'var(--dv2-accent-teal)'  },
  2: { fillClass: 'pp-fill-gold',   color: '#F5C542'                 },
  3: { fillClass: 'pp-fill-orange', color: 'var(--dv2-accent-amber)' },
  4: { fillClass: 'pp-fill-pink',   color: 'var(--dv2-accent-pink)'  },
};

// dot-color mapping for feed items
const FEED_DOT: Record<string, string> = {
  lime:   'pp-dot-lime',
  teal:   'pp-dot-teal',
  blue:   'pp-dot-blue',
  gold:   'pp-dot-gold',
  pink:   'pp-dot-pink',
  green:  'pp-dot-lime',
  amber:  'pp-dot-gold',
  orange: 'pp-dot-orange',
};

function getActivityMeta(title: string, categoryName?: string): {
  icon: string;
  dotClass: string;
  bgClass: string;
  color: string;
  label: string;
} {
  const t = (title || '').toLowerCase();
  const c = (categoryName || '').toLowerCase();

  if (t.includes('eye') || t.includes('20-20') || c.includes('eye')) {
    return { icon: '👁️', dotClass: 'pp-dot-teal', bgClass: 'rgba(53,241,200,.12)', color: '#35F1C8', label: 'Eyes & Focus' };
  }
  if (t.includes('breath') || t.includes('sigh') || c.includes('breath')) {
    return { icon: '🌬️', dotClass: 'pp-dot-blue', bgClass: 'rgba(53,140,241,.12)', color: '#358CF1', label: 'Breathing & Mindset' };
  }
  if (t.includes('ergo') || t.includes('posture') || t.includes('checklist') || c.includes('posture')) {
    return { icon: '🪑', dotClass: 'pp-dot-gold', bgClass: 'rgba(245,197,66,.12)', color: '#F5C542', label: 'Posture Reset' };
  }
  if (t.includes('wrist') || t.includes('finger') || t.includes('forearm') || c.includes('wrist')) {
    return { icon: '🖐️', dotClass: 'pp-dot-orange', bgClass: 'rgba(241,169,53,.12)', color: '#F1A935', label: 'Wrists & Forearms' };
  }
  if (t.includes('lumbar') || t.includes('spine') || t.includes('cat-cow') || t.includes('core') || c.includes('back') || c.includes('core')) {
    return { icon: '🦸', dotClass: 'pp-dot-lime', bgClass: 'rgba(200,241,53,.12)', color: '#C8F135', label: 'Lower Back & Core' };
  }
  if (t.includes('hip') || t.includes('figure-4') || t.includes('piriformis') || c.includes('hip')) {
    return { icon: '🦵', dotClass: 'pp-dot-orange', bgClass: 'rgba(241,169,53,.12)', color: '#F1A935', label: 'Hips & Legs' };
  }
  if (t.includes('flow') || t.includes('movement') || c.includes('flow')) {
    return { icon: '🏃', dotClass: 'pp-dot-teal', bgClass: 'rgba(53,241,200,.12)', color: '#35F1C8', label: 'Full Body Flow' };
  }
  if (t.includes('water') || t.includes('hydration')) {
    return { icon: '💧', dotClass: 'pp-dot-blue', bgClass: 'rgba(53,140,241,.12)', color: '#358CF1', label: 'Hydration' };
  }
  return { icon: '🤸', dotClass: 'pp-dot-lime', bgClass: 'rgba(200,241,53,.12)', color: '#C8F135', label: categoryName || 'Movement Break' };
}

function planDisplayName(plan: string): string {
  const map: Record<string, string> = {
    free: 'Free',
    basic: 'Basic',
    basic_plus: 'Basic+',
    pro: 'Pro',
    pro_plus: 'Pro+',
    team: 'Team',
  };
  return map[plan] ?? 'Free';
}

function planFeatures(plan: string): string[] {
  if (plan === 'free' || plan === 'basic') {
    return ['5 exercises per day', 'Basic streak tracking', 'Community challenges'];
  }
  return [
    'Unlimited exercise library',
    'AI health insights',
    'Advanced pain tracking',
    'Priority support',
  ];
}

function planEmoji(plan: string): string {
  if (plan === 'team') return '🏢';
  if (plan === 'pro' || plan === 'pro_plus') return '⚡';
  return '✨';
}

function buildMilestone(streak: number): { target: number; daysLeft: number } {
  const milestones = [7, 14, 21, 30, 60, 90, 180, 365];
  const target = milestones.find((m) => m > streak) ?? 365;
  return { target, daysLeft: target - streak };
}

function buildStreakDots(streak: number): DotState[] {
  const total = 20;
  const dots: DotState[] = [];
  for (let i = 0; i < total; i++) {
    if (i < streak)     dots.push('done');
    else if (i === streak) dots.push('today');
    else                dots.push('empty');
  }
  return dots;
}

// ── Main hook ─────────────────────────────────────────────────────────────────
export function useProfile(): ProfileData {
  const { user } = useAuthStore();
  const { local: settingsLocal, isLoading: settingsLoading } = useSettings();
  const { data: dashData, isLoading: dashLoading, isError: dashIsError } = useDashboard();

  // XP total (separate endpoint)
  const xpQuery = useQuery<XpTotal>({
    queryKey: ['xp', 'total'],
    queryFn: () => api.get(ROUTES.XP.total),
    staleTime: 30_000,
  });

  // Sessions for body focus derivation (last 90 days, all completed)
  const sessionsQuery = useQuery<{ sessions?: Array<{ category_slug: string; category_name: string; exercise_name: string }> }>({
    queryKey: ['profile', 'sessions-body-focus'],
    queryFn: () => api.get(`${ROUTES.PROG.sessions}?status=completed&limit=200&from=90d`),
    staleTime: 5 * 60 * 1000,
  });

  // Badges user data
  const badgesQuery = useQuery<{
    earned: Array<{ id: string; badge_id: string; name?: string; earned_at: string; points?: number }>;
    in_progress: Array<{ id: string; badge_id: string; progress_pct: number }>;
    total_earned: number;
    total_points: number;
  }>({
    queryKey: ['user-badges'],
    queryFn: () => api.get(ROUTES.BADGE.user),
    staleTime: 5 * 60 * 1000,
  });

  // Badge catalogue for emoji/description lookups
  const catalogueQuery = useQuery<Array<{
    id: string; name: string; description: string; emoji?: string;
    condition_value?: number; condition_type?: string;
  }>>({
    queryKey: ['badges', 'catalogue'],
    queryFn: async () => {
      const res = await api.get<{ badges: any[] }>(`${ROUTES.BADGE.catalogue}?v=2`);
      return res.badges || [];
    },
    staleTime: Infinity,
  });

  // ── Derived values ──────────────────────────────────────────────────────────
  const profile = settingsLocal;

  const displayName = profile?.profile?.display_name || user?.display_name || 'You';
  const initials = displayName
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const avatarUrl = profile?.profile?.avatar_url || (user as any)?.avatar_url || null;
  const coverUrl = profile?.profile?.cover_url || profile?.profile?.banner_url || null;
  const email = profile?.email || profile?.profile?.email || user?.email || '';
  const bio = profile?.profile?.bio || null;
  const jobTitle = profile?.profile?.job_title || null;
  const department = profile?.profile?.department || null;
  const plan = user?.plan || 'free';

  // Member since — from settings or auth store (created_at not directly exposed,
  // but we can display plan info instead for now)
  const memberSince = null; // Backend doesn't expose created_at in settings response

  // ── KPIs ────────────────────────────────────────────────────────────────────
  const streak = dashData?.stats?.streak_days ?? 0;
  const bestStreak = dashData?.health_score?.streak_days ?? streak;
  const healthScore = dashData?.health_score?.score ?? 0;
  const healthScoreChange = dashData?.health_score?.change_this_week ?? 0;
  const totalXp = xpQuery.data?.total_points ?? xpQuery.data?.total_xp ?? badgesQuery.data?.total_points ?? 0;

  const weeklyProgress = dashData?.weekly_progress ?? [];
  const breaksThisWeek = useMemo(
    () => weeklyProgress.reduce((sum: number, d: any) => sum + (d.breaks ?? 0), 0),
    [weeklyProgress]
  );
  // Approximate prior week breaks via weekly_progress (no delta endpoint exposed)
  const breaksWeekDelta = 0;
  const xpThisWeek = xpQuery.data?.week_points ?? 0;

  // ── Weekly chart bars ────────────────────────────────────────────────────────
  const weeklyBars: WeeklyBar[] = useMemo(() => {
    if (!weeklyProgress.length) return [];
    const maxBreaks = Math.max(...weeklyProgress.map((d: any) => d.breaks ?? 0), 1);
    return weeklyProgress.map((d: any) => ({
      day: d.day,
      breaks: d.breaks ?? 0,
      isToday: d.is_today ?? false,
      isFuture: d.is_future ?? false,
      heightPct: Math.max(4, Math.round(((d.breaks ?? 0) / maxBreaks) * 100)),
    }));
  }, [weeklyProgress]);

  // ── Body focus areas ─────────────────────────────────────────────────────────
  const bodyFocus: BodyFocusArea[] = useMemo(() => {
    const sessions = sessionsQuery.data?.sessions ?? [];
    const counts: Record<string, { count: number; name: string }> = {};
    for (const s of sessions) {
      const slug = s.category_slug || 'general';
      if (!counts[slug]) counts[slug] = { count: 0, name: s.category_name || slug };
      counts[slug].count += 1;
    }
    const sorted = Object.entries(counts)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5);
    const topCount = sorted[0]?.[1]?.count || 1;
    return sorted.map(([slug, { count, name }]) => {
      const meta = CATEGORY_META[slug] ?? { emoji: '💪', fillClass: 'pp-fill-lime', label: name };
      return {
        name: meta.label,
        emoji: meta.emoji,
        count,
        pct: Math.round((count / topCount) * 100),
        fillClass: meta.fillClass,
      };
    });
  }, [sessionsQuery.data]);

  // ── Badges ───────────────────────────────────────────────────────────────────
  const catalogue = catalogueQuery.data ?? [];

  const earnedBadges = useMemo(() => {
    const earned = badgesQuery.data?.earned ?? [];
    // Sort by earned_at descending (most recent first)
    const sorted = [...earned].sort((a: any, b: any) => {
      const timeA = a.earned_at ? new Date(a.earned_at).getTime() : 0;
      const timeB = b.earned_at ? new Date(b.earned_at).getTime() : 0;
      return timeB - timeA;
    });

    return sorted.map((b: any, i: number) => {
      const cat = catalogue.find((c) => c.id === b.id || c.id === b.badge_id);
      const accent = BADGE_ACCENTS[i % BADGE_ACCENTS.length];
      const accentColor = b.accent_color || cat?.accent_color || accent.color;
      return {
        id: b.id || b.badge_id,
        name: b.name || cat?.name || 'Badge',
        emoji: b.emoji || cat?.emoji || '🏆',
        description: b.description || cat?.description || '',
        category: b.category || cat?.category || 'milestone',
        points: b.points || cat?.points || 100,
        accentColor,
        bgColor: b.accent_color ? `${b.accent_color}18` : accent.bg,
        isNew: i === 0, // newest earned = first
        earnedAt: b.earned_at || null,
      };
    });
  }, [badgesQuery.data, catalogue]);

  const inProgressBadges = useMemo(() => {
    const inProgress = badgesQuery.data?.in_progress ?? [];
    const earnedIds = new Set((badgesQuery.data?.earned ?? []).map((b: any) => b.id || b.badge_id));

    return inProgress
      .filter((b: any) => !earnedIds.has(b.id || b.badge_id))
      .map((b: any) => {
        const cat = catalogue.find((c) => c.id === b.id || c.id === b.badge_id);
        const pct = Math.round(b.progress_pct ?? 0);
        const condVal = cat?.condition_value ?? 0;
        const remaining = condVal
          ? `${Math.ceil(condVal - (pct / 100) * condVal)} left`
          : `${pct}%`;
        return {
          id: b.id || b.badge_id,
          name: cat?.name || b.name || 'Badge',
          emoji: cat?.emoji || b.emoji || '🎯',
          description: cat?.description || b.description || '',
          category: cat?.category || 'milestone',
          points: cat?.points || 0,
          progressPct: pct,
          remaining,
        };
      });
  }, [badgesQuery.data, catalogue]);

  // ── Recent activity ──────────────────────────────────────────────────────────
  const recentActivity = useMemo(() => {
    const dashItems = dashData?.recent_activity ?? [];
    
    // Sort all by timestamp descending
    const sorted = [...dashItems].sort((a: any, b: any) => {
      const timeA = new Date(a.time_iso || a.completed_at || 0).getTime();
      const timeB = new Date(b.time_iso || b.completed_at || 0).getTime();
      return timeB - timeA;
    });

    return sorted.slice(0, 8).map((a: any) => {
      const meta = getActivityMeta(a.title, a.category_name);
      const isToday = a.time?.toLowerCase().includes('today') || false;
      return {
        id: a.id,
        icon: a.icon && a.icon !== '🏃' && !a.icon.includes('\uFFFD') ? a.icon : meta.icon,
        iconBg: meta.bgClass,
        title: a.title,
        category: a.category_name || meta.label,
        meta: a.meta || (a.duration_sec ? `${Math.round(a.duration_sec / 60)} min` : '1 min'),
        time: a.time || 'Today',
        timeIso: a.time_iso,
        isToday,
        dotColor: meta.dotClass,
        xpEarned: a.xp_earned || 200,
      };
    });
  }, [dashData]);

  // ── Streak ring ──────────────────────────────────────────────────────────────
  const { target: milestoneTarget, daysLeft: daysToMilestone } = buildMilestone(streak);
  const ringCircumference = 213; // 2πr for r=34
  const ringPct = Math.min(100, Math.round((streak / milestoneTarget) * 100));

  const streakInfo = {
    currentStreak: streak,
    bestStreak,
    label: streak >= 7 ? '🔥 On Fire!' : streak >= 3 ? '💪 Building!' : '🌱 Just Started',
    dots: buildStreakDots(streak),
    ringPct,
    milestoneTarget,
    daysToMilestone,
  };

  // ── Daily goals ──────────────────────────────────────────────────────────────
  const dailyGoals = useMemo(() => {
    const breaksTarget = dashData?.stats?.breaks_target ?? 8;
    const breaksToday = dashData?.stats?.breaks_today ?? 0;
    const hydration = dashData?.hydration;
    const glassesToday = hydration?.glasses_today ?? 0;
    const glassesTarget = hydration?.target_glasses ?? 5;

    return [
      {
        label: 'Daily Breaks',
        emoji: '💪',
        current: breaksToday,
        target: breaksTarget,
        pct: breaksTarget ? Math.min(100, Math.round((breaksToday / breaksTarget) * 100)) : 0,
        fillClass: 'pp-fill-lime',
      },
      {
        label: 'Hydration',
        emoji: '💧',
        current: glassesToday,
        target: glassesTarget,
        pct: glassesTarget ? Math.min(100, Math.round((glassesToday / glassesTarget) * 100)) : 0,
        fillClass: 'pp-fill-teal',
      },
    ];
  }, [dashData]);

  // ── Pain status ──────────────────────────────────────────────────────────────
  const painStatus = useMemo(() => {
    const tracker = dashData?.pain_tracker ?? [];
    return tracker.slice(0, 5).map((p: any, i: number) => {
      const accent = PAIN_FILL[i % 5];
      const score = p.score_now ?? 0;
      return {
        area: p.name,
        score,
        pct: Math.min(100, Math.round((score / 10) * 100)),
        fillClass: accent.fillClass,
        color: accent.color,
      };
    });
  }, [dashData]);

  // ── Quick settings ──────────────────────────────────────────────────────────
  const sch = profile?.schedule ?? {};
  const notifPrefs = profile?.notifications ?? {};
  const workStart = sch.work_start ?? '09:00';
  const workEnd   = sch.work_end   ?? '18:00';
  const workDays  = sch.work_days_count ?? 5;
  const freqMins  = sch.break_interval_minutes ?? 45;

  const quickSettings = {
    workSchedule: `${workStart} – ${workEnd} · ${workDays === 5 ? 'Mon–Fri' : 'Custom'}`,
    breakFrequency: `Every ${freqMins} minutes`,
    notificationsEnabled: notifPrefs.break_alerts ?? true,
    voiceGuidanceEnabled: profile?.preferences?.voice_guidance ?? true,
    quietHoursEnabled: sch.quiet_hours_enabled ?? false,
    quietHours: `${sch.quiet_start ?? '22:00'} – ${sch.quiet_end ?? '08:00'}`,
  };

  // ── Plan info ────────────────────────────────────────────────────────────────
  const planInfo = {
    name: planDisplayName(plan),
    badge: planEmoji(plan),
    features: planFeatures(plan),
    renewsAt: null,
  };

  const isLoading =
    settingsLoading || dashLoading || xpQuery.isLoading;

  const isError = dashIsError || xpQuery.isError || false;

  return {
    displayName,
    initials,
    avatarUrl,
    coverUrl,
    email,
    bio,
    jobTitle,
    department,
    memberSince,
    plan,
    isPro: plan !== 'free' && plan !== 'basic',
    kpis: {
      streak,
      bestStreak,
      breaksThisWeek,
      breaksWeekDelta,
      totalXp,
      xpThisWeek,
      healthScore,
      healthScoreChange,
    },
    weeklyBars,
    bodyFocus,
    earnedBadges,
    inProgressBadges,
    recentActivity,
    streakInfo,
    dailyGoals,
    painStatus,
    quickSettings,
    planInfo,
    isLoading,
    isError,
  };
}
