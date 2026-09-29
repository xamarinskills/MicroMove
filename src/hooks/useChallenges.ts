// src/hooks/useChallenges.ts
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';

// ── Types ────────────────────────────────────────────────────────────────────

export type ChallengeScope = 'solo' | 'duel' | 'team' | 'community';
export type ChallengeDifficulty = 'beginner' | 'intermediate' | 'advanced' | 'all_levels';

export interface ChallengeTemplate {
  id: string;
  name: string;
  description: string;
  duration_weeks: number;
  difficulty: ChallengeDifficulty;
  // legacy 'category' — prefer 'scope'
  category?: 'solo' | 'team';
  scope: ChallengeScope;
  emoji: string;
  metric: string;
  target_label: string;
  reward_xp: number;
  featured: boolean;
  is_public: boolean;
  participant_count?: number;
  sessions_per_week?: number;
  points?: number;
  created_by?: string;
  tags?: string[];
}

export interface ChallengeAssignment {
  id: string;
  template_id: string;
  template: ChallengeTemplate;
  progress_pct: number;
  is_active: boolean;
  start_date: string;
  end_date?: string;
  days_left?: number | null;
  sessions_completed?: number;
}

export interface ChallengeInvite {
  id: string;
  template_id: string;
  template: ChallengeTemplate;
  inviter: {
    id: string;
    display_name: string;
    avatar_url?: string;
    initials: string;
  };
  created_at: string;
}

export interface ChallengeHistoryEntry {
  id: string;
  template: ChallengeTemplate;
  result: 'won' | 'completed' | 'abandoned';
  xp_earned: number;
  progress_pct: number;
  start_date: string;
  ended_at: string;
}

export interface BrowseResponse {
  challenges: ChallengeTemplate[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface MyAssignmentsResponse {
  assignments: ChallengeAssignment[];
}

export interface LeaderboardEntry {
  rank: number;
  user: { display_name: string; avatar_url?: string };
  progress_pct: number;
  start_date: string;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
}

export interface InvitesResponse {
  invites: ChallengeInvite[];
}

export interface HistoryResponse {
  history: ChallengeHistoryEntry[];
}

// ── Browse filter state ──────────────────────────────────────────────────────

export interface BrowseFilters {
  challengeScope: string;  // 'all' | 'solo' | 'duel' | 'team' | 'community'
  duration: string;        // 'any' | '7d' | '30d'
  search: string;
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useChallenges() {
  const qc = useQueryClient();

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Browse filters
  const [filters, setFilters] = useState<BrowseFilters>({
    challengeScope: 'all',
    duration: 'any',
    search: '',
  });

  // Lazy-load state
  const [leaderboardTemplateId, setLeaderboardTemplateId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  // ── Queries ────────────────────────────────────────────────────────────────

  // 1. Browse public challenges (with filters)
  const browseParams = new URLSearchParams({ scope: 'public', limit: '30' });
  if (filters.challengeScope !== 'all') browseParams.set('challenge_scope', filters.challengeScope);
  if (filters.duration !== 'any') browseParams.set('duration', filters.duration);
  if (filters.search.trim()) browseParams.set('search', filters.search.trim());

  const browse = useQuery<BrowseResponse>({
    queryKey: ['challenges-browse', filters],
    queryFn: () => api.get(`${ROUTES.CHAL.list}?${browseParams.toString()}`),
    staleTime: 5 * 60 * 1000,
  });

  // 2. My active assignments
  const mine = useQuery<MyAssignmentsResponse>({
    queryKey: ['my-challenges'],
    queryFn: () => api.get(ROUTES.CHAL.myAssignments),
  });

  // 3. Pending invites (poll every 60s)
  const invites = useQuery<InvitesResponse>({
    queryKey: ['challenge-invites'],
    queryFn: () => api.get(ROUTES.CHAL.invites),
    refetchInterval: 60_000,
  });

  // 4. Challenge history
  const history = useQuery<HistoryResponse>({
    queryKey: ['challenge-history'],
    queryFn: () => api.get(ROUTES.CHAL.history),
    staleTime: 5 * 60 * 1000,
  });

  // 5. Leaderboard (lazy — only when template selected)
  const leaderboard = useQuery<LeaderboardResponse>({
    queryKey: ['challenges-leaderboard', leaderboardTemplateId],
    queryFn: () => api.get(ROUTES.CHAL.leaderboard(leaderboardTemplateId!)),
    enabled: !!leaderboardTemplateId,
    staleTime: 2 * 60 * 1000,
  });

  // 6. Challenge detail (lazy — triggered by drawer)
  const detail = useQuery<ChallengeTemplate>({
    queryKey: ['challenge-detail', detailId],
    queryFn: () => api.get(ROUTES.CHAL.detail(detailId!)),
    enabled: !!detailId,
    staleTime: Infinity,
  });

  // ── Mutations ──────────────────────────────────────────────────────────────

  const join = useMutation({
    mutationFn: (templateId: string) => api.post(ROUTES.CHAL.join(templateId), {}),
    onSuccess: (_, templateId) => {
      qc.invalidateQueries({ queryKey: ['my-challenges'] });
      qc.invalidateQueries({ queryKey: ['challenges-browse', filters] });
      showToast('Challenge joined! 🏆');
    },
  });

  const patchProgress = useMutation({
    mutationFn: ({ assignmentId, progress_pct }: { assignmentId: string; progress_pct: number }) =>
      api.patch(ROUTES.CHAL.patchProgress(assignmentId), { progress_pct }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-challenges'] });
      showToast('Progress updated! 💪');
    },
  });

  const createChallenge = useMutation({
    mutationFn: (data: Partial<ChallengeTemplate> & { scope: ChallengeScope }) =>
      api.post(ROUTES.CHAL.list, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['challenges-browse'] });
      qc.invalidateQueries({ queryKey: ['my-challenges'] });
      showToast('Challenge created! 🎯');
    },
  });

  const respondToInvite = useMutation({
    mutationFn: ({ inviteId, status }: { inviteId: string; status: 'accepted' | 'declined' }) =>
      api.patch(ROUTES.CHAL.respondInvite(inviteId), { status }),
    onSuccess: (_, { status }) => {
      qc.invalidateQueries({ queryKey: ['challenge-invites'] });
      qc.invalidateQueries({ queryKey: ['my-challenges'] });
      showToast(status === 'accepted' ? '🎉 Challenge joined!' : 'Invite declined');
    },
  });

  // ── Helpers ────────────────────────────────────────────────────────────────

  const isJoined = (templateId: string): boolean =>
    mine.data?.assignments.some((a) => a.template_id === templateId || a.template?.id === templateId) ?? false;

  const getAssignment = (templateId: string): ChallengeAssignment | undefined =>
    mine.data?.assignments.find((a) => a.template_id === templateId || a.template?.id === templateId);

  const updateFilter = (key: keyof BrowseFilters, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const pendingInviteCount = invites.data?.invites?.length ?? 0;

  const isLoading = browse.isLoading || mine.isLoading;

  return {
    // Queries
    browse,
    mine,
    invites,
    history,
    leaderboard,
    detail,
    // Mutations
    join,
    patchProgress,
    createChallenge,
    respondToInvite,
    // Filters
    filters,
    updateFilter,
    setFilters,
    // Lazy state
    leaderboardTemplateId,
    setLeaderboardTemplateId,
    detailId,
    setDetailId,
    // Toast
    toast,
    showToast,
    // Helpers
    isJoined,
    getAssignment,
    pendingInviteCount,
    isLoading,
  };
}
