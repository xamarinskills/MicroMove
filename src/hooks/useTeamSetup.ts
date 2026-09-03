// src/hooks/useTeamSetup.ts
// Extended team hook for the Team Setup flow.
// Handles: setup step persistence, manual add, invitations, invite links, CSV import.

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';
import { useTeam } from './useTeam';
import { toast } from '../components/ToastProvider';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TeamInvitation {
  id: string;
  email: string;
  role: string;
  status: string;
  invited_by: string;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
}

export interface TeamInviteLink {
  id: string;
  url: string;
  token_preview: string;
  domain_restriction: string | null;
  max_uses: number | null;
  use_count: number;
  expires_at: string | null;
  created_at: string;
}

export interface AddMemberPayload {
  email: string;
  display_name?: string;
  department?: string;
  job_title?: string;
  role?: 'member' | 'coach';
}

export interface CsvImportResult {
  summary: {
    total: number;
    imported: number;
    duplicates: number;
    invalid: number;
    seat_limited: number;
  };
  results: Array<{
    row: number;
    email: string;
    name: string;
    status: 'imported' | 'duplicate' | 'invalid' | 'seat_limit';
    reason?: string;
  }>;
  field_mapping: Record<string, string>;
}

export type SetupStep = 1 | 2 | 3;

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useTeamSetup() {
  const qc = useQueryClient();
  const teamBase = useTeam();
  const teamId = teamBase.teamId;

  // ── Invitations ────────────────────────────────────────────────────────────
  const invitations = useQuery<{ invitations: TeamInvitation[] }>({
    queryKey: ['team-invitations', teamId],
    queryFn: () => api.get(ROUTES.TEAM.invitations(teamId!)),
    enabled: !!teamId && teamBase.isCoachOrOwner,
    staleTime: 30_000,
  });

  // ── Invite Link ────────────────────────────────────────────────────────────
  const inviteLink = useQuery<{ link: TeamInviteLink | null }>({
    queryKey: ['team-invite-link', teamId],
    queryFn: () => api.get(ROUTES.TEAM.inviteLink(teamId!)),
    enabled: !!teamId && teamBase.isCoachOrOwner,
    staleTime: 60_000,
  });

  // ── Mutations ──────────────────────────────────────────────────────────────

  const persistSetupStep = useMutation({
    mutationFn: ({ step, status }: { step: SetupStep; status?: string }) =>
      api.patch(ROUTES.TEAM.setupStep(teamId!), { step, status }),
    onError: () => toast.error('Could not save setup progress'),
  });

  const addMember = useMutation({
    mutationFn: (payload: AddMemberPayload) =>
      api.post(ROUTES.TEAM.addMember(teamId!), payload),
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ['team-members', teamId] });
      qc.invalidateQueries({ queryKey: ['team-invitations', teamId] });
      qc.invalidateQueries({ queryKey: ['my-teams'] });
      if (data?.type === 'added') {
        toast.success('Member added successfully');
      } else {
        toast.info('Invitation sent — user will need to create a MicroMove account to join');
      }
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Could not add member');
    },
  });

  const sendInvitations = useMutation({
    mutationFn: ({ emails, role }: { emails: string[]; role?: string }) =>
      api.post(ROUTES.TEAM.invitations(teamId!), { emails, role }),
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ['team-invitations', teamId] });
      const s = data?.summary;
      if (s) {
        toast.success(`${s.invited} invitation(s) sent${s.skipped > 0 ? `, ${s.skipped} skipped` : ''}`);
      } else {
        toast.success('Invitations sent');
      }
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Could not send invitations');
    },
  });

  const revokeInvitation = useMutation({
    mutationFn: (invitationId: string) =>
      api.delete(ROUTES.TEAM.revokeInvitation(teamId!, invitationId)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team-invitations', teamId] });
      toast.success('Invitation revoked');
    },
    onError: () => toast.error('Could not revoke invitation'),
  });

  const generateInviteLink = useMutation({
    mutationFn: (opts?: { domain_restriction?: string; expires_in_days?: number }) =>
      api.post(ROUTES.TEAM.inviteLink(teamId!), opts || {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team-invite-link', teamId] });
      toast.success('Invite link generated');
    },
    onError: () => toast.error('Could not generate invite link'),
  });

  const regenerateInviteLink = useMutation({
    mutationFn: () => api.post(ROUTES.TEAM.inviteLinkRegenerate(teamId!), {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team-invite-link', teamId] });
      toast.success('Invite link regenerated');
    },
    onError: () => toast.error('Could not regenerate invite link'),
  });

  const importCsv = useMutation({
    mutationFn: ({ csv_base64, field_mapping }: { csv_base64: string; field_mapping?: Record<string, string> }) =>
      api.post(ROUTES.TEAM.importCsv(teamId!), { csv_base64, field_mapping }),
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ['team-members', teamId] });
      qc.invalidateQueries({ queryKey: ['team-invitations', teamId] });
      const s = data?.summary;
      if (s) {
        toast.success(`Import complete: ${s.imported} added, ${s.duplicates} duplicates, ${s.invalid} invalid`);
      }
    },
    onError: (err: any) => {
      toast.error(err?.message || 'CSV import failed');
    },
  });

  return {
    // Base team data
    ...teamBase,

    // Setup-specific queries
    invitations,
    inviteLink,

    // Mutations
    persistSetupStep,
    addMember,
    sendInvitations,
    revokeInvitation,
    generateInviteLink,
    regenerateInviteLink,
    importCsv,
  };
}
