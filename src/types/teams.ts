/**
 * teams.ts — TypeScript interfaces for the Team Management module.
 * Mirrors the Supabase schema exactly.
 */

// ─── Enums ────────────────────────────────────────────────────────────────────

export type TeamMemberRole = 'member' | 'coach' | 'owner';
export type TeamPlan       = 'free' | 'pro' | 'team' | 'enterprise';
export type InvitationStatus = 'pending' | 'accepted' | 'rejected' | 'expired';
export type MemberStatus   = 'active' | 'inactive' | 'suspended';
export type MemberSource   = 'manual' | 'csv' | 'hris' | 'invite_link';

// ─── Core Entities ────────────────────────────────────────────────────────────

export interface Team {
  id:          string;
  name:        string;
  slug:        string;
  description: string | null;
  avatar_url:  string | null;
  plan:        TeamPlan;
  owner_id:    string;
  max_members: number;
  metadata:    Record<string, unknown>;
  created_at:  string;
  updated_at:  string;
}

export interface TeamWithStats extends Team {
  owner_profile: {
    display_name: string;
    avatar_url:   string | null;
  } | null;
  member_count: number;
  my_role?:     TeamMemberRole;
  joined_at?:   string;
}

export interface TeamMember {
  user_id:      string;
  team_id:      string;
  role:         TeamMemberRole;
  status:       MemberStatus;
  source:       MemberSource;
  department:   string | null;
  job_title:    string | null;
  joined_at:    string;
  invited_by:   string | null;
  // Joined from profiles
  display_name: string | null;
  avatar_url:   string | null;
  last_seen_at: string | null;
  email?:       string | null;
}

export interface TeamInvitation {
  id:           string;
  team_id:      string;
  email:        string;
  display_name: string | null;
  role:         TeamMemberRole;
  status:       InvitationStatus;
  token_hash:   string;
  invited_by:   string;
  expires_at:   string;
  accepted_at:  string | null;
  created_at:   string;
  updated_at:   string;
}

export interface TeamInviteLink {
  id:                 string;
  team_id:            string;
  token_preview:      string;
  domain_restriction: string | null;
  max_uses:           number | null;
  use_count:          number;
  expires_at:         string | null;
  created_at:         string;
  // Only returned once on creation
  invite_url?:        string;
}

// ─── Request Payloads ─────────────────────────────────────────────────────────

export interface CreateTeamPayload {
  name:        string;
  slug:        string;
  description?: string | null;
}

export interface UpdateTeamPayload {
  name?:        string;
  description?: string | null;
  avatar_url?:  string | null;
}

export interface InviteMemberPayload {
  email:        string;
  display_name?: string | null;
  department?:  string | null;
  job_title?:   string | null;
  role?:        'member' | 'coach';
}

export interface UpdateMemberRolePayload {
  role: TeamMemberRole;
}

export interface CreateInviteLinkPayload {
  domain_restriction?: string | null;
  max_uses?:           number | null;
  expires_hours?:      number | null;
}

// ─── API Response Shapes ──────────────────────────────────────────────────────

export interface MyTeamsResponse {
  teams: TeamWithStats[];
}

export interface TeamMembersResponse {
  members: TeamMember[];
}

export interface TeamInvitationsResponse {
  invitations: TeamInvitation[];
}

export interface TeamInviteLinksResponse {
  links: TeamInviteLink[];
}

export interface InviteResult {
  member_added?: boolean;
  invited?:      boolean;
  user_id?:      string;
  email:         string;
  note?:         string;
}
