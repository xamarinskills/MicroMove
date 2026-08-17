// src/hooks/useBadges.ts
import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';

// Session-scoped guard: badge IDs that have already been shown this browser session.
// Survives component remounts (navigate away / back) but clears on tab close.
// Falls back gracefully if sessionStorage is unavailable.
const SHOWN_KEY = 'mm_badge_shown';

function getShownIds(): Set<string> {
  try {
    const raw = sessionStorage.getItem(SHOWN_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function markBadgeShown(badgeId: string): void {
  try {
    const ids = getShownIds();
    ids.add(badgeId);
    sessionStorage.setItem(SHOWN_KEY, JSON.stringify([...ids]));
  } catch {
    // sessionStorage unavailable (private browsing) — safe to ignore
  }
}

export interface BadgeCatalogueItem {
  id: string;
  name: string;
  description: string;
  icon_url?: string;
  emoji?: string;
  category: string;
  points: number;
  is_secret?: boolean;
  difficulty?: string;
  tooltip?: string;
  visual_theme?: string;
  accent_color?: string;
  progress_color?: string;
  card_border_color?: string;
  status_type?: string;
  display_order?: number;
  is_featured?: boolean;
  gradient_start?: string;
  gradient_end?: string;
  category_label?: string;
  condition_type?: string;
  condition_value?: number;
}

export interface UserBadgeEarned {
  id: string;
  badge_id: string;
  name?: string;
  earned_at: string;
  points?: number;
}

export interface UserBadgeInProgress {
  id: string;
  badge_id: string;
  progress_pct: number;
}

export interface UserBadgesResponse {
  earned: UserBadgeEarned[];
  in_progress: UserBadgeInProgress[];
  total_earned: number;
  total_points: number;
  unnotified_count: number;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  display_name: string;
  avatar_url?: string;
  total_points: number;
  badge_count: number;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
}

export function useBadges() {
  const qc = useQueryClient();
  const [showCelebration, setShowCelebration] = useState<BadgeCatalogueItem | null>(null);
  const [leaderboardEnabled, setLeaderboardEnabled] = useState(false);

  // 1. Public catalogue — never changes
  const catalogue = useQuery<BadgeCatalogueItem[]>({
    queryKey: ['badges', 'catalogue'],
    queryFn: async () => {
      const res = await api.get<{ badges: BadgeCatalogueItem[] }>(`${ROUTES.BADGE.catalogue}?v=2`);
      return res.badges || [];
    },
    staleTime: Infinity,
  });

  // 2. User badges
  const userBadges = useQuery<UserBadgesResponse>({
    queryKey: ['user-badges'],
    queryFn: () => api.get(ROUTES.BADGE.user),
  });

  // 3. Unnotified — triggers celebration modal
  // staleTime of 5 minutes prevents a fresh DB fetch on every page remount.
  // The modal will still fire immediately when a badge is *just* earned because
  // the notifyBadge mutation invalidates this query on success.
  const unnotified = useQuery<BadgeCatalogueItem[]>({
    queryKey: ['badges', 'unnotified'],
    queryFn: async () => {
      const res = await api.get<{ badges: BadgeCatalogueItem[] }>(ROUTES.BADGE.unnotified);
      return res.badges || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes — prevents refetch on every Badges page mount
  });

  // 4. Leaderboard — lazy loaded when tab is switched
  const leaderboard = useQuery<LeaderboardResponse>({
    queryKey: ['badges', 'leaderboard'],
    queryFn: () => api.get(`${ROUTES.BADGE.leaderboard}?scope=global`),
    enabled: leaderboardEnabled,
    staleTime: 2 * 60 * 1000,
  });

  // 5. My Rank — lazy loaded when tab is switched
  const myRank = useQuery<{
    rank: number;
    user: { display_name: string; avatar_url: string | null };
    points: number;
    badge_count: number;
    percentile: number;
  }>({
    queryKey: ['badges', 'leaderboard', 'me'],
    queryFn: () => api.get(ROUTES.BADGE.leaderboardMe),
    enabled: leaderboardEnabled,
    staleTime: 2 * 60 * 1000,
  });

  // Track whether we are currently showing or have already queued a badge this session.
  // useRef survives re-renders without causing them.
  const celebrationQueuedRef = useRef(false);

  // Trigger celebration from unnotified data.
  // Guards:
  //   1. showCelebration is already open → don't stack a second modal
  //   2. celebrationQueuedRef → prevents the effect firing twice in React 18 StrictMode
  //   3. sessionStorage guard → prevents re-showing a badge the user already dismissed
  //      even if the notify API call failed (e.g. network blip on dismissal)
  useEffect(() => {
    if (!unnotified.data || unnotified.data.length === 0) return;
    if (showCelebration) return;
    if (celebrationQueuedRef.current) return;

    const shownIds = getShownIds();
    // Find the first badge that hasn't been shown in this browser session
    const nextBadge = unnotified.data.find((b) => !shownIds.has(b.id));
    if (!nextBadge) return;

    celebrationQueuedRef.current = true;
    markBadgeShown(nextBadge.id); // Immediately record it as shown — fire-and-forget guard
    setShowCelebration(nextBadge);
  }, [unnotified.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset the queued flag when the celebration is dismissed so the next badge
  // (if any remain in the unnotified list) can be shown after re-query.
  useEffect(() => {
    if (!showCelebration) {
      celebrationQueuedRef.current = false;
    }
  }, [showCelebration]);

  // Notify mutation — persists notified=true in the DB.
  // onSuccess: invalidate queries so the count badge and unnotified list update.
  // onError: badge ID is already in sessionStorage guard so it won't re-appear
  //          this session, but it will try again on next login (fresh sessionStorage).
  const notifyBadge = useMutation({
    mutationFn: (badgeId: string) => api.post(ROUTES.BADGE.notify(badgeId), {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user-badges'] });
      qc.invalidateQueries({ queryKey: ['badges', 'unnotified'] });
    },
    onError: (_err, badgeId) => {
      // The notify POST failed. The sessionStorage guard already prevents the modal
      // from re-appearing this session. On the user's next login (fresh session),
      // the badge will attempt to show once more and retry the notify call.
      // This is the correct UX: the user doesn't see a repeated modal today,
      // and the DB will be updated on the next successful dismissal.
      console.warn('[useBadges] Failed to mark badge as notified. Will retry on next session.', badgeId);
    },
  });

  const isEarned = (badgeId: string): boolean =>
    userBadges.data?.earned?.some((b) => b.badge_id === badgeId || b.id === badgeId) ?? false;

  const getProgress = (badgeId: string): number =>
    userBadges.data?.in_progress?.find((b) => b.badge_id === badgeId || b.id === badgeId)?.progress_pct ?? 0;

  const getEarnedDate = (badgeId: string): string | null =>
    userBadges.data?.earned?.find((b) => b.badge_id === badgeId || b.id === badgeId)?.earned_at ?? null;

  const totalPoints = userBadges.data?.total_points ?? 0;
  const totalEarned = userBadges.data?.total_earned ?? 0;

  return {
    // Queries
    catalogue,
    userBadges,
    unnotified,
    leaderboard,
    myRank,
    // State
    showCelebration,
    setShowCelebration,
    leaderboardEnabled,
    setLeaderboardEnabled,
    // Mutations
    notifyBadge,
    // Helpers
    isEarned,
    getProgress,
    getEarnedDate,
    totalPoints,
    totalEarned,
  };
}
