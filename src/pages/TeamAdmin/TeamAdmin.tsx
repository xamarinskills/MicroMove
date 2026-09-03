// src/pages/TeamAdmin/TeamAdmin.tsx
// Smart router: shows TeamSetupPage or TeamAdminFull based on team state.
//
// Logic:
//  - no team → setup (create-team flow placeholder)
//  - team exists but setup_status !== 'launched' → setup page
//  - team launched → full admin dashboard
//
import React, { useState } from 'react';
import { useTeam } from '../../hooks/useTeam';
import { useAuth } from '../../hooks/useAuth';
import UpgradeBanner from '../../components/UpgradeBanner';
import TeamSetupPage from './TeamSetupPage';
import './TeamAdmin.css';

// ─── Plan gate wrapper ────────────────────────────────────────────────────────
export default function TeamAdmin() {
  const { meetsplan } = useAuth();
  const hasPro = meetsplan('pro');

  if (!hasPro) {
    return (
      <div className="team-page">
        <main
          className="team-main"
          style={{ position: 'relative', overflow: 'hidden', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {/* Blurred placeholder so the upgrade modal has something behind it */}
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

  return <TeamAdminRouter />;
}

// ─── Router: decides Setup vs Dashboard ──────────────────────────────────────
function TeamAdminRouter() {
  const { myTeams } = useTeam();

  if (myTeams.isLoading) {
    return (
      <div className="team-page">
        <main className="team-main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
          <p style={{ color: 'var(--muted)' }}>Loading team…</p>
        </main>
      </div>
    );
  }

  const teams = (myTeams.data as any)?.teams ?? (Array.isArray(myTeams.data) ? myTeams.data : []);
  const teamData = teams[0];

  // No team — show setup
  if (!teamData) {
    return <TeamSetupPage />;
  }

  // Check if team has been launched
  const meta = (teamData as any)?.metadata || {};
  const isLaunched = meta?.setup_status === 'launched';

  if (!isLaunched) {
    return <TeamSetupPage />;
  }

  // Team is launched — show full dashboard
  return <TeamAdminFull />;
}

// ─── Full Team Dashboard (shown post-launch) ──────────────────────────────────
function TeamAdminFull() {
  const {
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
  } = useTeam();

  const [inviteEmail, setInviteEmail] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    inviteMember.mutate({ email: inviteEmail }, {
      onSuccess: () => {
        setInviteEmail('');
        setShowInviteModal(false);
      }
    });
  };

  const handleRemove = (userId: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove ${name} from the team?`)) {
      removeMember.mutate(userId);
    }
  };

  const teamData = (myTeams.data as any)?.teams?.[0] ?? (Array.isArray(myTeams.data) ? (myTeams.data as any[])[0] : null);

  if (!teamData) return null;

  const membersList = members.data?.members || [];
  const s = stats.data;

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
            <h1>🏢 {teamData.name} — Team Wellness Dashboard</h1>
            <p>
              {membersList.length} active members ·{' '}
              {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} ·{' '}
              {s?.participation_rate || 0}% participation rate
            </p>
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
          {isCoachOrOwner && s && (
            <div className="export-card">
              <div className="export-icon">📋</div>
              <div className="export-body">
                <div className="export-title">{new Date().toLocaleDateString('en-US', { month: 'long' })} Wellness Report</div>
                <div className="export-sub">
                  {membersList.length} members · {s.total_breaks_week} breaks completed · avg pain score {s.avg_pain_score}/10 · ready for submission
                </div>
              </div>
              <div className="export-actions">
                <button className="tb-btn">Preview</button>
                <button className="tb-btn primary" onClick={() => exportReport('json')}>📥 Download JSON</button>
              </div>
            </div>
          )}

          {s && (
            <div className="kpi-row">
              <div className="kpi" style={{ animationDelay: '.04s' }}>
                <div className="kpi-top"><div className="kpi-label">Total Breaks This Week</div><div className="kpi-icon ki-green">☑️</div></div>
                <div className="kpi-val">{s.total_breaks_week}</div>
                <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: '82%', background: 'var(--accent)' }} /></div>
              </div>
              <div className="kpi" style={{ animationDelay: '.08s' }}>
                <div className="kpi-top"><div className="kpi-label">Team Participation</div><div className="kpi-icon ki-teal">👥</div></div>
                <div className="kpi-val" style={{ color: 'var(--accent2)' }}>{s.participation_rate}<span style={{ fontSize: '1rem', opacity: .6 }}>%</span></div>
                <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: `${s.participation_rate}%`, background: 'var(--accent2)' }} /></div>
              </div>
              <div className="kpi" style={{ animationDelay: '.12s' }}>
                <div className="kpi-top"><div className="kpi-label">Avg Daily Breaks</div><div className="kpi-icon ki-orange">🏃</div></div>
                <div className="kpi-val">{(s.total_breaks_week / membersList.length / 5).toFixed(1)}</div>
                <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: '72%', background: 'var(--accent4)' }} /></div>
              </div>
              <div className="kpi" style={{ animationDelay: '.16s' }}>
                <div className="kpi-top"><div className="kpi-label">Team Pain Score</div><div className="kpi-icon ki-pink">💊</div></div>
                <div className="kpi-val" style={{ color: 'var(--accent)' }}>{s.avg_pain_score}<span style={{ fontSize: '1rem', opacity: .6 }}>/10</span></div>
                <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: `${s.avg_pain_score * 10}%`, background: 'var(--accent)' }} /></div>
              </div>
              <div className="kpi" style={{ animationDelay: '.2s' }}>
                <div className="kpi-top"><div className="kpi-label">Longest Active Streak</div><div className="kpi-icon ki-orange">🔥</div></div>
                <div className="kpi-val" style={{ color: 'var(--accent4)' }}>{s.top_streak?.days || 0}<span style={{ fontSize: '1rem', opacity: .6 }}>d</span></div>
                <div className="kpi-delta up">{s.top_streak?.user_name} · {s.top_streak?.department}</div>
                <div className="kpi-bar"><div className="kpi-bar-fill" style={{ width: '88%', background: 'var(--accent4)' }} /></div>
              </div>
            </div>
          )}

          <div className="grid-2-1">
            <div className="card" style={{ animationDelay: '.08s' }}>
              <div className="card-head">
                <div>
                  <div className="card-title">📅 Team Activity Heatmap</div>
                  <div className="card-sub">13-week participation intensity · darker = more breaks</div>
                </div>
              </div>
              <div className="card-body">
                <div className="heatmap-wrap">
                  <div className="heatmap-grid" style={{ minWidth: '500px', display: 'grid', gridTemplateColumns: 'repeat(13, 1fr)', gap: '4px' }}>
                    {s?.heatmap?.map((val, i) => (
                      <div key={i} className={`heatmap-cell hm-${Math.min(val, 4)}`} />
                    ))}
                  </div>
                </div>
                <div className="heatmap-legend">
                  <span>Less</span>
                  <div className="hm-leg hm-0" /><div className="hm-leg hm-1" />
                  <div className="hm-leg hm-2" /><div className="hm-leg hm-3" />
                  <div className="hm-leg hm-4" />
                  <span>More</span>
                </div>
              </div>
            </div>

            <div className="card" style={{ animationDelay: '.12s' }}>
              <div className="card-head">
                <div>
                  <div className="card-title">🏆 This Week's Leaderboard</div>
                  <div className="card-sub">Ranked by points</div>
                </div>
              </div>
              <div className="card-body">
                <div className="leaderboard-list">
                  {s?.leaderboard?.slice(0, 10).map((row) => (
                    <div key={row.user_id} className={`lb-item rank-${row.rank <= 3 ? row.rank : 'other'}`}>
                      <div className="lb-rank" style={row.rank > 3 ? { color: 'var(--muted2)' } : {}}>{row.rank}</div>
                      <div className="lb-medal" style={row.rank > 3 ? { opacity: .3 } : {}}>
                        {row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : '—'}
                      </div>
                      <div className="lb-avatar" style={{ background: 'linear-gradient(135deg,#C8F135,#35F1C8)' }}>
                        {row.display_name.split(' ').map((w: string) => w[0]).join('')}
                      </div>
                      <div className="lb-info">
                        <div className="lb-name">{row.display_name}</div>
                        <div className="lb-dept">{row.department}</div>
                      </div>
                      <div className="lb-score">
                        <div className="lb-score-val">{row.points}</div>
                        <div className="lb-score-label">pts</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card" style={{ animationDelay: '.2s' }}>
              <div className="card-head">
                <div>
                  <div className="card-title">⚡ Live Activity Feed</div>
                  <div className="card-sub">Recent member sessions</div>
                </div>
              </div>
              <div className="card-body">
                <div className="feed-list">
                  {s?.feed?.map((item) => (
                    <div key={item.id} className="feed-item">
                      <div className="feed-avatar" style={{ background: 'linear-gradient(135deg,#358CF1,#8C35F1)' }}>
                        {item.user_name.split(' ').map((w: string) => w[0]).join('')}
                      </div>
                      <div className="feed-body">
                        <div className="feed-text"><strong>{item.user_name}</strong> {item.action}</div>
                        <div className="feed-time">{item.time}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card" style={{ animationDelay: '.25s' }}>
              <div className="card-head">
                <div><div className="card-title">👥 Team Members</div></div>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                <table className="member-table" id="memberTable">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Status</th>
                      <th>Streak</th>
                      <th>Score</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {membersList.map((m) => {
                      const mStats = s?.per_member?.[m.user_id] || { streak: 0, pain_score: 0, breaks: 0 };
                      const lastSeen = new Date(m.last_seen_at || Date.now());
                      const hoursDiff = (Date.now() - lastSeen.getTime()) / (1000 * 60 * 60);
                      const isOnline = hoursDiff < 1;
                      const isAway = hoursDiff >= 1 && hoursDiff < 24;

                      return (
                        <tr key={m.user_id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div className="mt-avatar" style={{ background: 'linear-gradient(135deg,#F1358C,#8C35F1)' }}>
                                {m.display_name.split(' ').map((w: string) => w[0]).join('').substring(0, 2)}
                              </div>
                              <div>
                                <div className="mt-name">{m.display_name}</div>
                                <div className="mt-email">{m.role}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className={`status-dot ${isOnline ? 'sd-active' : isAway ? 'sd-away' : 'sd-inactive'}`} />
                            <span style={{ fontSize: '.75rem', color: 'var(--muted2)' }}>{isOnline ? 'Active' : isAway ? 'Away' : 'Offline'}</span>
                          </td>
                          <td>{mStats.streak}d</td>
                          <td>
                            <div className="table-score">{mStats.breaks}</div>
                            <div style={{ fontSize: '.65rem', color: 'var(--muted2)' }}>breaks</div>
                          </td>
                          <td>
                            {isOwner && m.role !== 'owner' && (
                              <button className="mt-action" onClick={() => handleRemove(m.user_id, m.display_name)}>
                                Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
