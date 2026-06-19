// src/hooks/useChallenges.ts
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';

// ── Types ────────────────────────────────────────────────────────────────

export interface ChallengeTemplate {
  id: string;
  name: string;
  description: string;
  duration_weeks: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  category: 'solo' | 'team';
  is_public: boolean;
  participant_count?: number;
  emoji?: string;
  sessions_per_week?: number;
  points?: number;
  created_by?: string;
}

export interface ChallengeAssignment {
  id: string;
  template: ChallengeTemplate;
  progress_pct: number;
  is_active: boolean;
  start_date: string;
  end_date?: string;
  days_active?: number;
  sessions_completed?: number;
}

export interface BrowseResponse {
  challenges: ChallengeTemplate[];
  total: number;
}

export interface MyAssignmentsResponse {
  assignments: ChallengeAssignment[];
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  display_name: string;
  avatar_url?: string;
  progress_pct: number;
  days_active: number;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  template_id: string;
}

// ── Hook ─────────────────────────────────────────────────────────────────

export function useChallenges() {
  const qc = useQueryClient();
  const [leaderboardTemplateId, setLeaderboardTemplateId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // 1. Browse public challenges
  const browse = useQuery<BrowseResponse>({
    queryKey: ['challenges-browse'],
    queryFn: () => api.get(`${ROUTES.CHAL.list}?scope=public&limit=20`),
    staleTime: 5 * 60 * 1000,
  });

  // 2. My assignments
  const mine = useQuery<MyAssignmentsResponse>({
    queryKey: ['my-challenges'],
    queryFn: () => api.get(ROUTES.CHAL.myAssignments),
  });

  // 3. Leaderboard (lazy — only when template is selected)
  const leaderboard = useQuery<LeaderboardResponse>({
    queryKey: ['challenges-leaderboard', leaderboardTemplateId],
    queryFn: () => api.get(ROUTES.CHAL.leaderboard(leaderboardTemplateId!)),
    enabled: !!leaderboardTemplateId,
    staleTime: 2 * 60 * 1000,
  });

  // 4. Challenge detail (lazy — triggered by drawer open)
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = useQuery<ChallengeTemplate>({
    queryKey: ['challenge-detail', detailId],
    queryFn: () => api.get(ROUTES.CHAL.detail(detailId!)),
    enabled: !!detailId,
    staleTime: Infinity,
  });

  // ── Mutations ────────────────────────────────────────────────────────

  const join = useMutation({
    mutationFn: (templateId: string) => api.post(ROUTES.CHAL.join(templateId), {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-challenges'] });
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
    mutationFn: (data: Partial<ChallengeTemplate>) => api.post(ROUTES.CHAL.list, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['challenges-browse'] });
      showToast('Challenge created! 🎯');
    },
  });

  // ── Helpers ──────────────────────────────────────────────────────────

  const isJoined = (templateId: string): boolean =>
    mine.data?.assignments.some((a) => a.template.id === templateId) ?? false;

  const getAssignment = (templateId: string): ChallengeAssignment | undefined =>
    mine.data?.assignments.find((a) => a.template.id === templateId);

  const isLoading = browse.isLoading || mine.isLoading;

  return {
    // Queries
    browse,
    mine,
    leaderboard,
    detail,
    // Mutations
    join,
    patchProgress,
    createChallenge,
    // State
    leaderboardTemplateId,
    setLeaderboardTemplateId,
    detailId,
    setDetailId,
    toast,
    // Helpers
    isJoined,
    getAssignment,
    isLoading,
  };
}
