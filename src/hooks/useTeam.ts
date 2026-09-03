import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../lib/api';
import { useAuthStore } from '../store/auth.store';
import { supabase } from '../lib/supabase';

export interface TeamMember {
  user_id: string;
  display_name: string;
  email: string;
  role: 'owner' | 'coach' | 'member';
  department?: string;
  last_seen_at?: string;
}

export interface TeamStats {
  total_breaks_week: number;
  participation_rate: number;
  avg_pain_score: number;
  top_streak: { days: number; user_name: string; department: string };
  per_member: Record<string, { streak: number; breaks: number; pain_score: number }>;
  leaderboard: { rank: number; user_id: string; display_name: string; department: string; points: number; avatar_url?: string }[];
  heatmap: number[]; // 91 elements (13 weeks * 7 days) level 0-4
  feed: { id: string; user_name: string; action: string; time: string; type: string }[];
  departments: { name: string; avg_breaks: number; target: number; members: number; pct: number; color: string }[];
  insights: { id: string; type: 'win' | 'alert' | 'tip' | 'info'; title: string; desc: string; icon: string }[];
}

export function useTeam() {
  const qc = useQueryClient();
  const authUser = useAuthStore(s => s.user);

  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const myTeams = useQuery({
    queryKey: ['my-teams'],
    queryFn: () => api.get(ROUTES.TEAM.my) as Promise<any>,
  });

  // API returns either { teams: [...] } or legacy [...]  
  const _teams = (myTeams.data as any)?.teams ?? (Array.isArray(myTeams.data) ? myTeams.data : []);
  const teamId = _teams[0]?.id;

  const members = useQuery<{ members: TeamMember[] }>({
    queryKey: ['team-members', teamId],
    queryFn: () => api.get(ROUTES.TEAM.members(teamId!)),
    enabled: !!teamId,
  });

  const stats = useQuery<TeamStats>({
    queryKey: ['team-stats', teamId],
    queryFn: () => api.get(ROUTES.TEAM.stats(teamId!)),
    enabled: !!teamId,
    staleTime: 60_000,
  });

  const userRole = members.data?.members.find(m => m.user_id === authUser?.id)?.role;
  const isCoachOrOwner = userRole === 'owner' || userRole === 'coach';
  const isOwner = userRole === 'owner';

  const inviteMember = useMutation({
    mutationFn: ({ email }: { email: string }) => api.post(ROUTES.TEAM.invite(teamId!), { email }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team-members'] });
      showToast('Member invited!');
    }
  });

  const removeMember = useMutation({
    mutationFn: (userId: string) => api.delete(ROUTES.TEAM.removeMember(teamId!, userId)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team-members'] });
      showToast('Member removed');
    }
  });

  const exportReport = async (format: 'pdf' | 'json' = 'pdf') => {
    if (!teamId) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = {};
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }

      const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5001';
      const response = await fetch(`${BASE}${ROUTES.TEAM.export(teamId)}?format=${format}`, {
        headers
      });

      if (!response.ok) throw new Error('Download failed');

      if (format === 'pdf') {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `team-wellness-report-${new Date().toISOString().split('T')[0]}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const data = await response.json();
        const blob = new Blob([JSON.stringify(data.data || data)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `team-wellness-report-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      showToast('Export failed');
    }
  };

  return {
    teamId,
    myTeams,
    members,
    stats,
    userRole,
    isCoachOrOwner,
    isOwner,
    inviteMember,
    removeMember,
    exportReport,
    toast
  };
}
