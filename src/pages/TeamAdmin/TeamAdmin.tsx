import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  useMyTeams,
  useTeam,
  useTeamMembers,
  useTeamStats,
  useInviteMember,
  useRemoveMember,
} from '../../hooks/useTeam';
import { useAuth } from '../../hooks/useAuth';
import UpgradeBanner from '../../components/UpgradeBanner';
import TeamSetupPage from './TeamSetupPage';
import { ROUTES } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import './TeamAdmin.css';

// ─── Types ────────────────────────────────────────────────────────────────────

type PeriodKey = 'week' | 'month' | '90d' | 'year';
const PERIOD_LABELS: Record<PeriodKey, string> = {
  week: 'This Week',
  month: 'This Month',
  '90d': 'Last 90 Days',
  year: 'This Year',
};

// ─── Sub-components ──────────────────────────────────────────────────────────

function KPISkeleton() {
  return (
    <div className="kpi-grid" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="kpi kpi-skeleton" />
      ))}
    </div>
  );
}

function MemberSkeleton() {
  return (
    <div className="ta-skeleton-rows" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="ta-skeleton-row" />
      ))}
    </div>
  );
}

interface KPICardProps {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon: string;
  iconClass: string;
  barPct?: number;
  barColor?: string;
  delay?: string;
  'data-testid'?: string;
}

function KPICard({ label, value, sub, icon, iconClass, barPct, barColor, delay, 'data-testid': testId }: KPICardProps) {
  return (
    <div className="kpi" style={{ animationDelay: delay }} data-testid={testId}>
      <div className="kpi-top">
        <div className="kpi-label">{label}</div>
        <div className={`kpi-icon ${iconClass}`} aria-hidden="true">{icon}</div>
      </div>
      <div className="kpi-val">{value}</div>
      {sub && <div className="kpi-delta">{sub}</div>}
      {barPct !== undefined && (
        <div className="kpi-bar" role="progressbar" aria-valuenow={barPct} aria-valuemin={0} aria-valuemax={100}>
          <div
            className="kpi-bar-fill"
            style={{ width: `${Math.min(100, Math.max(0, barPct))}%`, background: barColor ?? 'var(--accent)' }}
          />
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function TeamAdmin() {
  const { meetsplan, isLoading: authLoading } = useAuth();
  const hasPro = meetsplan('pro');

  const myTeams    = useMyTeams();
  const teamData   = myTeams.data?.teams?.[0];
  const teamId     = teamData?.id;

  const teamDetail   = useTeam(teamId);
  const membersQuery = useTeamMembers(teamId);
  const statsQuery   = useTeamStats(teamId);

  const inviteMember = useInviteMember(teamId || '');
  const removeMember = useRemoveMember(teamId || '');

  const [period, setPeriod] = useState<PeriodKey>('week');
  const [inviteEmail, setInviteEmail]       = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [toast, setToast]                   = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [removingId, setRemovingId]         = useState<string | null>(null);
  const [exportingPdf, setExportingPdf]     = useState(false);
  const [exportingJson, setExportingJson]   = useState(false);

  const inviteInputRef  = useRef<HTMLInputElement>(null);
  const modalRef        = useRef<HTMLDivElement>(null);
  const firstFocusRef   = useRef<HTMLButtonElement>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Focus trap for modal
  useEffect(() => {
    if (!showInviteModal) return;
    const timer = setTimeout(() => inviteInputRef.current?.focus(), 50);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setShowInviteModal(false); return; }
      if (e.key !== 'Tab' || !modalRef.current) return;
      const focusable = modalRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last  = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { last.focus(); e.preventDefault(); }
      } else {
        if (document.activeElement === last) { first.focus(); e.preventDefault(); }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => { clearTimeout(timer); document.removeEventListener('keydown', handleKey); };
  }, [showInviteModal]);

  // ── Event handlers ──────────────────────────────────────────────────────────

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail || !teamId) return;
    inviteMember.mutate(
      { email: inviteEmail, role: 'member' },
      {
        onSuccess: () => {
          setInviteEmail('');
          setShowInviteModal(false);
          showToast(`✉️ Invitation sent to ${inviteEmail}`);
        },
        onError: (err: any) => {
          showToast(err?.response?.data?.message || err?.message || 'Failed to send invite', 'error');
        },
      }
    );
  };

  const handleRemoveConfirm = (userId: string, name: string) => {
    setRemovingId(userId);
    removeMember.mutate(userId, {
      onSuccess: () => {
        setRemovingId(null);
        showToast(`✓ ${name} removed from team`);
      },
      onError: (err: any) => {
        setRemovingId(null);
        showToast(err?.response?.data?.message || 'Failed to remove member', 'error');
      },
    });
  };

  const handleExportPdf = async () => {
    if (!teamId || exportingPdf) return;
    setExportingPdf(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5001'}/api/teams/${teamId}/export?format=pdf`,
        { headers: { Authorization: `Bearer ${session?.access_token}` } }
      );
      if (!res.ok) throw new Error('Failed to generate PDF');
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `${teamData?.slug || 'team'}-wellness-report.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('📄 PDF report downloaded');
    } catch {
      showToast('PDF export failed. Try JSON instead.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportJson = async () => {
    if (!teamId || exportingJson) return;
    setExportingJson(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5001'}/api/teams/${teamId}/export`,
        { headers: { Authorization: `Bearer ${session?.access_token}` } }
      );
      if (!res.ok) throw new Error('Export failed');
      const json = await res.json();
      const blob = new Blob([JSON.stringify(json.data, null, 2)], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `${teamData?.slug || 'team'}-wellness-report.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('📥 JSON report downloaded');
    } catch {
      showToast('JSON export failed', 'error');
    } finally {
      setExportingJson(false);
    }
  };

  // ── Derived state ──────────────────────────────────────────────────────────

  const membersList    = membersQuery.data?.members || [];
  const userRole       = teamData?.my_role || 'member';
  const isOwner        = userRole === 'owner';
  const isCoachOrOwner = userRole === 'owner' || userRole === 'coach';

  const stats = statsQuery.data;
  const maxSeats = teamDetail.data?.max_members ?? null;
  const seatPct  = maxSeats && maxSeats > 0 ? (membersList.length / maxSeats) * 100 : 0;

  const monthName = new Date().toLocaleDateString('en-US', { month: 'long' });
  const fullDate  = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // ── Early returns ──────────────────────────────────────────────────────────

  if (authLoading) {
    return (
      <div className="team-page">
        <main className="team-main">
          <div className="ta-loading-center" aria-live="polite" aria-busy="true">
            <div className="ta-spinner" aria-hidden="true" />
            <p>Loading…</p>
          </div>
        </main>
      </div>
    );
  }

  if (!hasPro) {
    return (
      <div className="team-page">
        <main className="team-main" style={{ position: 'relative', overflow: 'hidden', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div aria-hidden="true" style={{ filter: 'blur(8px)', pointerEvents: 'none', opacity: 0.3, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '20px', padding: '40px' }}>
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
        <main className="team-main">
          <div className="ta-loading-center" aria-live="polite" aria-busy="true">
            <div className="ta-spinner" aria-hidden="true" />
            <p>Loading team data…</p>
          </div>
        </main>
      </div>
    );
  }

  if (!teamData) {
    return <TeamSetupPage />;
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="team-page">
      <main className="team-main" data-testid="team-admin-page">

        {/* ── Toast ── */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            data-testid="team-toast"
            className={`ta-toast ${toast.type === 'error' ? 'ta-toast--error' : ''}`}
          >
            {toast.msg}
          </div>
        )}

        {/* ── Invite Modal ── */}
        {showInviteModal && (
          <div
            className="ta-modal-backdrop"
            onClick={(e) => { if (e.target === e.currentTarget) setShowInviteModal(false); }}
            aria-modal="true"
            role="dialog"
            aria-labelledby="invite-modal-title"
          >
            <div className="ta-modal" ref={modalRef} data-testid="invite-modal">
              <div className="ta-modal-header">
                <h3 id="invite-modal-title" className="ta-modal-title">Invite Team Member</h3>
                <button
                  ref={firstFocusRef}
                  className="ta-modal-close"
                  onClick={() => setShowInviteModal(false)}
                  aria-label="Close invite dialog"
                  data-testid="invite-modal-close"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleInvite}>
                <label htmlFor="invite-email" className="ta-modal-label">Email address</label>
                <input
                  id="invite-email"
                  ref={inviteInputRef}
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="ta-modal-input"
                  data-testid="invite-email-input"
                  autoComplete="email"
                />
                <div className="ta-modal-footer">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="ta-btn ta-btn--ghost"
                    data-testid="invite-cancel-btn"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={inviteMember.isPending}
                    className="ta-btn ta-btn--primary"
                    data-testid="invite-submit-btn"
                  >
                    {inviteMember.isPending ? (
                      <><span className="ta-btn-spinner" aria-hidden="true" /> Inviting…</>
                    ) : 'Send Invite'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Hero / Page Header ── */}
        <div className="ta-hero" data-testid="team-hero">
          <div className="ta-hero-left">
            <h2 className="ta-hero-title" data-testid="team-name">
              {teamData.name}
            </h2>
            <p className="ta-hero-sub">
              <span data-testid="team-member-count">{membersList.length} member{membersList.length !== 1 ? 's' : ''}</span>
              <span className="ta-hero-dot" aria-hidden="true">·</span>
              <span>{fullDate}</span>
              {stats && (
                <>
                  <span className="ta-hero-dot" aria-hidden="true">·</span>
                  <span data-testid="team-participation">{stats.participation_rate_pct}% participation</span>
                </>
              )}
            </p>
          </div>
          <div className="ta-hero-actions">
            <div className="ta-period-wrap">
              <label htmlFor="team-period-select" className="sr-only">Time period</label>
              <select
                id="team-period-select"
                className="ta-period-select"
                value={period}
                onChange={(e) => setPeriod(e.target.value as PeriodKey)}
                data-testid="period-select"
              >
                {(Object.entries(PERIOD_LABELS) as [PeriodKey, string][]).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            {isCoachOrOwner && (
              <button
                className="ta-btn ta-btn--outline"
                onClick={handleExportPdf}
                disabled={exportingPdf}
                aria-label="Export PDF wellness report"
                data-testid="export-pdf-btn"
              >
                {exportingPdf ? (
                  <><span className="ta-btn-spinner" aria-hidden="true" /> Generating…</>
                ) : (
                  <><span aria-hidden="true">📤</span> Export PDF</>
                )}
              </button>
            )}
            {isCoachOrOwner && (
              <button
                className="ta-btn ta-btn--primary"
                onClick={() => setShowInviteModal(true)}
                aria-label="Invite new team member"
                data-testid="invite-members-btn"
              >
                <span aria-hidden="true">+</span> Invite Members
              </button>
            )}
          </div>
        </div>

        {/* ── Page Content ── */}
        <div className="ta-content">

          {/* ── Report Banner ── */}
          {isCoachOrOwner && (
            <div className="ta-report-card" data-testid="report-banner">
              <div className="ta-report-icon" aria-hidden="true">📋</div>
              <div className="ta-report-body">
                <div className="ta-report-title">{monthName} Wellness Report</div>
                <div className="ta-report-sub">
                  {statsQuery.isLoading ? (
                    <span className="ta-inline-skeleton" aria-hidden="true" />
                  ) : stats ? (
                    <>
                      {stats.total_members} member{stats.total_members !== 1 ? 's' : ''}
                      {' · '}
                      {stats.breaks_this_month} breaks completed
                      {stats.avg_pain_score !== null && ` · avg pain ${stats.avg_pain_score}/10`}
                      {' · ready for submission'}
                    </>
                  ) : (
                    `${membersList.length} member${membersList.length !== 1 ? 's' : ''} · no activity data yet`
                  )}
                </div>
              </div>
              <div className="ta-report-actions">
                <button
                  className="ta-btn ta-btn--sm ta-btn--ghost"
                  onClick={handleExportPdf}
                  disabled={exportingPdf}
                  data-testid="report-preview-btn"
                >
                  Preview
                </button>
                <button
                  className="ta-btn ta-btn--sm ta-btn--primary"
                  onClick={handleExportJson}
                  disabled={exportingJson}
                  data-testid="report-download-btn"
                >
                  {exportingJson ? (
                    <><span className="ta-btn-spinner" aria-hidden="true" /> Downloading…</>
                  ) : (
                    <><span aria-hidden="true">📥</span> Download JSON</>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ── KPI Cards ── */}
          <section aria-label="Team wellness metrics">
            {statsQuery.isLoading || membersQuery.isLoading ? (
              <KPISkeleton />
            ) : (
              <div className="kpi-grid" data-testid="kpi-grid">
                <KPICard
                  label="Total Breaks This Week"
                  value={stats?.breaks_this_week ?? '—'}
                  icon="✅"
                  iconClass="ki-green"
                  barPct={stats ? Math.min(100, (stats.breaks_this_week / Math.max(stats.total_members * 5, 1)) * 100) : 0}
                  barColor="var(--accent)"
                  delay=".04s"
                  data-testid="kpi-breaks-week"
                />
                <KPICard
                  label="Team Participation"
                  value={
                    stats ? (
                      <>{stats.participation_rate_pct}<span className="kpi-unit">%</span></>
                    ) : '—'
                  }
                  icon="👥"
                  iconClass="ki-teal"
                  barPct={stats?.participation_rate_pct}
                  barColor="var(--accent2)"
                  delay=".08s"
                  data-testid="kpi-participation"
                />
                <KPICard
                  label="Avg Daily Breaks"
                  value={
                    stats && stats.total_members > 0
                      ? (stats.breaks_this_week / stats.total_members / 5).toFixed(1)
                      : '—'
                  }
                  sub="per member per day"
                  icon="🏃"
                  iconClass="ki-orange"
                  barPct={
                    stats && stats.total_members > 0
                      ? Math.min(100, (stats.breaks_this_week / stats.total_members / 5) * 50)
                      : 0
                  }
                  barColor="var(--accent4, #F1A935)"
                  delay=".12s"
                  data-testid="kpi-avg-breaks"
                />
                <KPICard
                  label="Team Pain Score"
                  value={
                    stats?.avg_pain_score !== null && stats?.avg_pain_score !== undefined
                      ? <>{stats.avg_pain_score}<span className="kpi-unit">/10</span></>
                      : '—'
                  }
                  sub={stats?.avg_pain_score !== null && stats?.avg_pain_score !== undefined ? 'lower is better' : 'insufficient data'}
                  icon="💊"
                  iconClass="ki-pink"
                  barPct={stats?.avg_pain_score !== null && stats?.avg_pain_score !== undefined ? stats.avg_pain_score * 10 : 0}
                  barColor="var(--accent3)"
                  delay=".16s"
                  data-testid="kpi-pain-score"
                />
                <KPICard
                  label="Active Seat Limit"
                  value={
                    maxSeats !== null
                      ? <>{membersList.length}<span className="kpi-unit"> / {maxSeats}</span></>
                      : <>{membersList.length}<span className="kpi-unit"> used</span></>
                  }
                  sub={
                    maxSeats
                      ? `${maxSeats - membersList.length} seat${maxSeats - membersList.length !== 1 ? 's' : ''} remaining`
                      : undefined
                  }
                  icon="🔥"
                  iconClass="ki-orange"
                  barPct={maxSeats ? seatPct : undefined}
                  barColor="var(--accent4, #F1A935)"
                  delay=".20s"
                  data-testid="kpi-seat-limit"
                />
              </div>
            )}
          </section>

          {/* ── Team Members ── */}
          <section className="ta-members-section" aria-label="Team members" data-testid="members-section">
            <div className="ta-members-header">
              <div>
                <h3 className="ta-section-title">Team Members</h3>
                <p className="ta-section-sub">{membersList.length} member{membersList.length !== 1 ? 's' : ''} · {teamData.name}</p>
              </div>
              {isCoachOrOwner && (
                <button
                  className="ta-btn ta-btn--sm ta-btn--ghost"
                  onClick={() => setShowInviteModal(true)}
                  data-testid="members-invite-btn"
                >
                  + Add Member
                </button>
              )}
            </div>

            <div className="ta-members-body">
              {membersQuery.isLoading ? (
                <MemberSkeleton />
              ) : membersQuery.isError ? (
                <div className="ta-empty-state" role="alert" data-testid="members-error">
                  <span aria-hidden="true">⚠️</span>
                  <p>Failed to load team members. <button className="ta-link-btn" onClick={() => membersQuery.refetch()}>Retry</button></p>
                </div>
              ) : membersList.length === 0 ? (
                <div className="ta-empty-state" data-testid="members-empty">
                  <span aria-hidden="true" style={{ fontSize: '2rem' }}>👥</span>
                  <p>No members yet.</p>
                  {isCoachOrOwner && (
                    <button className="ta-btn ta-btn--primary ta-btn--sm" onClick={() => setShowInviteModal(true)}>
                      + Invite Members
                    </button>
                  )}
                </div>
              ) : (
                <div className="ta-table-wrap">
                  <table className="member-table" aria-label="Team members list" data-testid="member-table">
                    <thead>
                      <tr>
                        <th scope="col">Member</th>
                        <th scope="col">Status</th>
                        <th scope="col">Role</th>
                        <th scope="col">Joined</th>
                        {isOwner && <th scope="col"><span className="sr-only">Actions</span></th>}
                      </tr>
                    </thead>
                    <tbody>
                      {membersList.map((m) => {
                        const displayName = m.display_name || m.email || 'Member';
                        const initials    = displayName.split(' ').map((w: string) => w[0]).join('').substring(0, 2).toUpperCase();
                        const joinedDate  = m.joined_at ? new Date(m.joined_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent';
                        const status      = m.status || 'active';
                        const isRemoving  = removingId === m.user_id;

                        return (
                          <tr key={m.user_id} data-testid={`member-row-${m.user_id}`} className={isRemoving ? 'member-row--removing' : ''}>
                            <td>
                              <div className="mt-member-cell">
                                <div
                                  className="mt-avatar"
                                  aria-hidden="true"
                                  style={{ background: 'linear-gradient(135deg, #F1358C, #8C35F1)' }}
                                >
                                  {initials}
                                </div>
                                <div className="mt-info">
                                  <div className="mt-name">{displayName}</div>
                                  <div className="mt-email">
                                    {m.email || 'No email'}
                                    {m.department ? ` · ${m.department}` : ''}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className={`ta-status-badge ta-status--${status}`}>
                                <span className={`status-dot sd-${status}`} aria-hidden="true" />
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                              </span>
                            </td>
                            <td>
                              <span className="ta-role-badge">{m.role}</span>
                            </td>
                            <td>
                              <span className="ta-date-cell">{joinedDate}</span>
                            </td>
                            {isOwner && (
                              <td>
                                {m.role !== 'owner' && (
                                  isRemoving ? (
                                    <div className="ta-confirm-inline">
                                      <span className="ta-confirm-text">Remove {displayName.split(' ')[0]}?</span>
                                      <button
                                        className="ta-btn ta-btn--xs ta-btn--danger"
                                        onClick={() => handleRemoveConfirm(m.user_id, displayName)}
                                        data-testid={`remove-confirm-${m.user_id}`}
                                      >
                                        Confirm
                                      </button>
                                      <button
                                        className="ta-btn ta-btn--xs ta-btn--ghost"
                                        onClick={() => setRemovingId(null)}
                                        data-testid={`remove-cancel-${m.user_id}`}
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      className="mt-action"
                                      onClick={() => setRemovingId(m.user_id)}
                                      aria-label={`Remove ${displayName} from team`}
                                      data-testid={`remove-btn-${m.user_id}`}
                                    >
                                      Remove
                                    </button>
                                  )
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

        </div>
      </main>
    </div>
  );
}
