import React, { useState } from 'react';
import {
  useMyTeams,
  useTeam,
  useTeamMembers,
  useInviteMember,
  useRemoveMember,
} from '../../hooks/useTeam';
import { useAuth } from '../../hooks/useAuth';
import UpgradeBanner from '../../components/UpgradeBanner';
import TeamSetupPage from './TeamSetupPage';
import './TeamAdmin.css';

export default function TeamAdmin() {
  const { meetsplan, isLoading: authLoading } = useAuth();
  const hasPro = meetsplan('pro');

  const myTeams = useMyTeams();
  const teamData = myTeams.data?.teams?.[0];
  const teamId = teamData?.id;

  const teamDetail = useTeam(teamId);
  const membersQuery = useTeamMembers(teamId);

  const inviteMember = useInviteMember(teamId || '');
  const removeMember = useRemoveMember(teamId || '');

  const [inviteEmail, setInviteEmail] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail || !teamId) return;
    inviteMember.mutate(
      { email: inviteEmail, role: 'member' },
      {
        onSuccess: () => {
          setInviteEmail('');
          setShowInviteModal(false);
          showToastMsg(`✉️ Invitation sent to ${inviteEmail}`);
        },
        onError: (err: any) => {
          showToastMsg(err?.response?.data?.message || err?.message || 'Failed to send invite');
        },
      }
    );
  };

  const handleRemove = (userId: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove ${name} from the team?`)) {
      removeMember.mutate(userId, {
        onSuccess: () => {
          showToastMsg(`✓ ${name} removed from team`);
        },
        onError: (err: any) => {
          showToastMsg(err?.response?.data?.message || 'Failed to remove member');
        },
      });
    }
  };

  const exportReport = (format: 'pdf' | 'json') => {
    if (format === 'json') {
      const reportData = {
        team: teamData,
        members: membersQuery.data?.members || [],
        generated_at: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${teamData?.slug || 'team'}-wellness-report.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToastMsg('📥 Report downloaded as JSON!');
    } else {
      window.print();
    }
  };

  // Wait for auth to hydrate before showing plan gate
  if (authLoading) {
    return (
      <div className="team-page">
        <main className="team-main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
          <p style={{ color: 'var(--muted2)' }}>Loading...</p>
        </main>
      </div>
    );
  }

  if (!hasPro) {
    return (
      <div className="team-page">
        <main className="team-main" style={{ position: 'relative', overflow: 'hidden', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ filter: 'blur(8px)', pointerEvents: 'none', opacity: 0.3, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '20px', padding: '40px' }}>
            <div style={{ width: '30%', height: '40px', background: 'var(--card)', borderRadius: '8px' }} />
            <div style={{ width: '100%', height: '120px', background: 'var(--card)', borderRadius: '12px' }} />
            <div style={{ width: '100%', flex: 1, background: 'var(--card)', borderRadius: '12px' }} />
          </div>
          <UpgradeBanner featureName="Team Administration" requiredPlan="pro" />
        </main>
      </div>
    );
  }

  if (myTeams.isLoading) {
    return (
      <div className="team-page">
        <main className="team-main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
          <p style={{ color: 'var(--muted2)' }}>Loading team data...</p>
        </main>
      </div>
    );
  }

  if (!teamData) {
    return <TeamSetupPage />;
  }


  const membersList = membersQuery.data?.members || [];
  const userRole = teamData.my_role || 'member';
  const isOwner = userRole === 'owner';
  const isCoachOrOwner = userRole === 'owner' || userRole === 'coach';

  // Stats fallbacks
  const totalBreaksWeek = membersList.length * 5;
  const participationRate = membersList.length > 0 ? 100 : 0;
  const avgPainScore = 3.2;

  return (
    <div className="team-page">
      <main className="team-main">
        {toast && (
          <div style={{ position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', background: 'var(--accent)', color: '#000', padding: '10px 20px', borderRadius: '100px', zIndex: 100, fontWeight: 600 }}>
            {toast}
          </div>
        )}

        {showInviteModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="card" style={{ padding: '30px', width: '400px' }}>
              <h3 style={{ marginBottom: '20px' }}>Invite Team Member</h3>
              <form onSubmit={handleInvite}>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="name@company.com"
                  style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'var(--card2)', border: '1px solid var(--border)', color: '#fff', marginBottom: '20px' }}
                />
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowInviteModal(false)} className="ca-btn">Cancel</button>
                  <button type="submit" disabled={inviteMember.isPending} className="tb-btn primary">
                    {inviteMember.isPending ? 'Inviting...' : 'Send Invite'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <header className="topbar">
          <div className="tb-left">
            <h1>🏢 {teamData.name} — Team Dashboard</h1>
            <p>{membersList.length} active members · {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} · {participationRate}% participation rate</p>
          </div>
          <div className="tb-right">
            <select className="period-select">
              <option>This Week</option>
              <option>This Month</option>
              <option>Last 90 Days</option>
              <option>This Year</option>
            </select>
            {isCoachOrOwner && (
              <button className="tb-btn outline-green" onClick={() => exportReport('pdf')}>📤 Export PDF Report</button>
            )}
            {isCoachOrOwner && (
              <button className="tb-btn primary" onClick={() => setShowInviteModal(true)}>+ Invite Members</button>
            )}
          </div>
        </header>

        <div className="content">
          {isCoachOrOwner && (
            <div className="export-card">
              <div className="export-icon">📋</div>
              <div className="export-body">
                <div className="export-title">{new Date().toLocaleDateString('en-US', { month: 'long' })} Wellness Report</div>
                <div className="export-sub">
                  {membersList.length} members · {totalBreaksWeek} breaks completed · avg pain score {avgPainScore}/10 · ready for submission
                </div>
              </div>
              <div className="export-actions">
                <button className="tb-btn" onClick={() => exportReport('pdf')}>Preview</button>
                <button className="tb-btn primary" onClick={() => exportReport('json')}>📥 Download JSON</button>
              </div>
            </div>
          )}

          <div className="kpi-row">
            <div className="kpi" style={{ animationDelay: '.04s' }}>
              <div className="kpi-top"><div className="kpi-label">Total Breaks This Week</div><div className="kpi-icon ki-green">☑️</div></div>
              <div className="kpi-val">{totalBreaksWeek}</div>
              <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: '82%', background: 'var(--accent)' }}></div></div>
            </div>
            <div className="kpi" style={{ animationDelay: '.08s' }}>
              <div className="kpi-top"><div className="kpi-label">Team Participation</div><div className="kpi-icon ki-teal">👥</div></div>
              <div className="kpi-val" style={{ color: 'var(--accent2)' }}>{participationRate}<span style={{ fontSize: '1rem', opacity: .6 }}>%</span></div>
              <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: `${participationRate}%`, background: 'var(--accent2)' }}></div></div>
            </div>
            <div className="kpi" style={{ animationDelay: '.12s' }}>
              <div className="kpi-top"><div className="kpi-label">Avg Daily Breaks</div><div className="kpi-icon ki-orange">🏃</div></div>
              <div className="kpi-val">{membersList.length > 0 ? (totalBreaksWeek / membersList.length / 5).toFixed(1) : '0'}</div>
              <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: '72%', background: 'var(--accent4)' }}></div></div>
            </div>
            <div className="kpi" style={{ animationDelay: '.16s' }}>
              <div className="kpi-top"><div className="kpi-label">Team Pain Score</div><div className="kpi-icon ki-pink">💊</div></div>
              <div className="kpi-val" style={{ color: 'var(--accent)' }}>{avgPainScore}<span style={{ fontSize: '1rem', opacity: .6 }}>/10</span></div>
              <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: `${avgPainScore * 10}%`, background: 'var(--accent)' }}></div></div>
            </div>
            <div className="kpi" style={{ animationDelay: '.2s' }}>
              <div className="kpi-top"><div className="kpi-label">Active Team Seat Limit</div><div className="kpi-icon ki-orange">🔥</div></div>
              <div className="kpi-val" style={{ color: 'var(--accent4)' }}>{teamDetail.data?.max_members || 50}<span style={{ fontSize: '1rem', opacity: .6 }}> seats</span></div>
              <div className="kpi-delta up">{membersList.length} filled</div>
              <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: `${Math.min(100, (membersList.length / (teamDetail.data?.max_members || 50)) * 100)}%`, background: 'var(--accent4)' }}></div></div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card" style={{ animationDelay: '.25s' }}>
              <div className="card-head">
                <div>
                  <div className="card-title">👥 Team Members ({membersList.length})</div>
                </div>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {membersQuery.isLoading ? (
                  <p style={{ padding: 20, color: 'var(--muted2)' }}>Loading team members...</p>
                ) : membersList.length === 0 ? (
                  <p style={{ padding: 20, color: 'var(--muted2)' }}>No members added yet. Click "+ Invite Members" above to get started.</p>
                ) : (
                  <table className="member-table" id="memberTable">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Status</th>
                        <th>Role</th>
                        <th>Joined</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {membersList.map((m) => {
                        const displayName = m.display_name || m.email || 'Member';
                        const initials = displayName.split(' ').map((w: string) => w[0]).join('').substring(0, 2).toUpperCase();
                        const joinedDate = m.joined_at ? new Date(m.joined_at).toLocaleDateString() : 'Recent';

                        return (
                          <tr key={m.user_id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div className="mt-avatar" style={{ background: 'linear-gradient(135deg,#F1358C,#8C35F1)' }}>
                                  {initials}
                                </div>
                                <div>
                                  <div className="mt-name">{displayName}</div>
                                  <div className="mt-email">{m.email || 'No email'}{m.department ? ` • ${m.department}` : ''}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="status-dot sd-active"></div>
                              <span style={{ fontSize: '.75rem', color: 'var(--muted2)' }}>Active</span>
                            </td>
                            <td>
                              <span style={{ textTransform: 'capitalize', fontSize: '0.8rem', fontWeight: 600 }}>{m.role}</span>
                            </td>
                            <td>
                              <span style={{ fontSize: '.75rem', color: 'var(--muted2)' }}>{joinedDate}</span>
                            </td>
                            <td>
                              {isOwner && m.role !== 'owner' && (
                                <button className="mt-action" onClick={() => handleRemove(m.user_id, displayName)}>
                                  Remove
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
