// src/hooks/useBadges.ts
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';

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
  const unnotified = useQuery<BadgeCatalogueItem[]>({
    queryKey: ['badges', 'unnotified'],
    queryFn: async () => {
      const res = await api.get<{ badges: BadgeCatalogueItem[] }>(ROUTES.BADGE.unnotified);
      return res.badges || [];
    },
  });

  // 4. Leaderboard — lazy loaded when tab is switched
  const leaderboard = useQuery<LeaderboardResponse>({
    queryKey: ['badges', 'leaderboard'],
    queryFn: () => api.get(`${ROUTES.BADGE.leaderboard}?scope=global`),
    enabled: leaderboardEnabled,
    staleTime: 2 * 60 * 1000,
  });

  // Trigger celebration from unnotified data
  useEffect(() => {
    if (unnotified.data && unnotified.data.length > 0 && !showCelebration) {
      setShowCelebration(unnotified.data[0]);
    }
  }, [unnotified.data]);

  // Notify mutation — dismisses celebration
  const notifyBadge = useMutation({
    mutationFn: (badgeId: string) => api.post(ROUTES.BADGE.notify(badgeId), {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user-badges'] });
      qc.invalidateQueries({ queryKey: ['badges', 'unnotified'] });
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
