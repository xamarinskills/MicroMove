/**
 * useTeam.ts — TanStack Query hooks for Team Management
 *
 * All mutations use optimistic updates where appropriate and invalidate
 * the correct query keys on success/error.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';
import type {
  Team,
  TeamWithStats,
  TeamMember,
  TeamInvitation,
  TeamInviteLink,
  CreateTeamPayload,
  UpdateTeamPayload,
  InviteMemberPayload,
  UpdateMemberRolePayload,
  CreateInviteLinkPayload,
  MyTeamsResponse,
  TeamMembersResponse,
  TeamInvitationsResponse,
  TeamInviteLinksResponse,
  InviteResult,
} from '../types/teams';

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const teamKeys = {
  all:         ['teams'] as const,
  my:          ['teams', 'my'] as const,
  detail:      (id: string) => ['teams', 'detail', id] as const,
  members:     (id: string) => ['teams', 'members', id] as const,
  inviteLinks: (id: string) => ['teams', 'invite-links', id] as const,
  invitations: (id: string) => ['teams', 'invitations', id] as const,
};

// ─── Read Hooks ───────────────────────────────────────────────────────────────

/** List all teams the current user belongs to */
export function useMyTeams() {
  return useQuery<MyTeamsResponse>({
    queryKey: teamKeys.my,
    queryFn:  () => api.get<MyTeamsResponse>(ROUTES.TEAM.my),
    staleTime: 30_000,
  });
}

/** Get full details + member count for a single team */
export function useTeam(teamId: string | null | undefined) {
  return useQuery<TeamWithStats>({
    queryKey: teamKeys.detail(teamId!),
    queryFn:  () => api.get<TeamWithStats>(ROUTES.TEAM.detail(teamId!)),
    enabled:  !!teamId,
    staleTime: 30_000,
  });
}

/** List all members of a team (with profile data) */
export function useTeamMembers(teamId: string | null | undefined) {
  return useQuery<TeamMembersResponse>({
    queryKey: teamKeys.members(teamId!),
    queryFn:  () => api.get<TeamMembersResponse>(ROUTES.TEAM.members(teamId!)),
    enabled:  !!teamId,
    staleTime: 20_000,
  });
}

/** List active invite links for a team */
export function useTeamInviteLinks(teamId: string | null | undefined) {
  return useQuery<TeamInviteLinksResponse>({
    queryKey: teamKeys.inviteLinks(teamId!),
    queryFn:  () => api.get<TeamInviteLinksResponse>(ROUTES.TEAM.inviteLinks(teamId!)),
    enabled:  !!teamId,
    staleTime: 15_000,
  });
}

/** List pending email invitations for a team */
export function useTeamInvitations(teamId: string | null | undefined) {
  return useQuery<TeamInvitationsResponse>({
    queryKey: teamKeys.invitations(teamId!),
    queryFn:  () => api.get<TeamInvitationsResponse>(ROUTES.TEAM.invitations(teamId!)),
    enabled:  !!teamId,
    staleTime: 15_000,
  });
}

export interface TeamStats {
  total_members:          number;
  breaks_this_week:       number;
  breaks_this_month:      number;
  avg_pain_score:         number | null;
  participation_rate_pct: number;
  leaderboard:            Array<{ rank: number; user_id: string; total_points: number }>;
  per_member:             Array<{ user_id: string; current_streak: number; breaks_week: number; pain_score: number | null }>;
}

/** Real-time wellness stats for a team (coach/owner only) */
export function useTeamStats(teamId: string | null | undefined) {
  return useQuery<TeamStats>({
    queryKey: [...teamKeys.detail(teamId!), 'stats'] as const,
    queryFn:  () => api.get<TeamStats>(ROUTES.TEAM.stats(teamId!)),
    enabled:  !!teamId,
    staleTime: 60_000,
    retry: 1,
  });
}

// ─── Write Hooks ──────────────────────────────────────────────────────────────

/** Create a new team */
export function useCreateTeam() {
  const qc = useQueryClient();
  return useMutation<Team, Error, CreateTeamPayload>({
    mutationFn: (payload) => api.post<Team>('/api/teams', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamKeys.my });
    },
  });
}

/** Update team name, description, or avatar */
export function useUpdateTeam(teamId: string) {
  const qc = useQueryClient();
  return useMutation<Team, Error, UpdateTeamPayload>({
    mutationFn: (payload) => api.patch<Team>(ROUTES.TEAM.update(teamId), payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
      qc.invalidateQueries({ queryKey: teamKeys.my });
    },
  });
}

/** Invite/add a member by email (with optional dept/title/role) */
export function useInviteMember(teamId: string) {
  const qc = useQueryClient();
  return useMutation<InviteResult, Error, InviteMemberPayload>({
    mutationFn: (payload) => api.post<InviteResult>(ROUTES.TEAM.invite(teamId), payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamKeys.members(teamId) });
      qc.invalidateQueries({ queryKey: teamKeys.invitations(teamId) });
      qc.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
    },
  });
}

/** Remove a member from the team */
export function useRemoveMember(teamId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (userId) => api.delete(ROUTES.TEAM.removeMember(teamId, userId)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamKeys.members(teamId) });
      qc.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
    },
  });
}

/** Update a member's role (owner only) */
export function useUpdateMemberRole(teamId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, { userId: string; role: string }>({
    mutationFn: ({ userId, role }) =>
      api.patch(ROUTES.TEAM.updateRole(teamId, userId), { role }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamKeys.members(teamId) });
    },
  });
}

/** Create a shareable invite link */
export function useCreateInviteLink(teamId: string) {
  const qc = useQueryClient();
  return useMutation<TeamInviteLink & { invite_url: string }, Error, CreateInviteLinkPayload>({
    mutationFn: (payload) =>
      api.post<TeamInviteLink & { invite_url: string }>(ROUTES.TEAM.inviteLinks(teamId), payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamKeys.inviteLinks(teamId) });
    },
  });
}

/** Revoke an invite link */
export function useRevokeInviteLink(teamId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (linkId) => api.delete(ROUTES.TEAM.revokeLink(teamId, linkId)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamKeys.inviteLinks(teamId) });
    },
  });
}

/** Revoke a pending email invitation */
export function useRevokeInvitation(teamId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (invId) => api.delete(ROUTES.TEAM.revokeInvitation(teamId, invId)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamKeys.invitations(teamId) });
    },
  });
}
