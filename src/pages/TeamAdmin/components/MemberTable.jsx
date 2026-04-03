import React from 'react';

const statusInfo = {
  active: { dot: 'sd-active', label: 'Active' },
  away: { dot: 'sd-away', label: 'Away' },
  inactive: { dot: 'sd-inactive', label: 'Inactive' }
};

export default function MemberTable({ members }) {
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">👤 All Members</div>
          <div className="card-sub">48 members · sorted by weekly breaks</div>
        </div>
        <div className="card-actions">
          <button className="ca-btn">Filter</button>
          <button className="ca-btn">Export CSV</button>
          <button className="tb-btn primary" style={{ fontSize: '.73rem', padding: '6px 14px' }}>
            + Add Member
          </button>
        </div>
      </div>
      <div className="card-body" style={{ padding: 0 }}>
        <table className="member-table">
          <thead>
            <tr>
              <th style={{ paddingLeft: '22px' }}>Member</th>
              <th>Department</th>
              <th>Status</th>
              <th>Streak 🔥</th>
              <th>Breaks</th>
              <th>Pain Score</th>
              <th>Health Score</th>
              <th style={{ paddingRight: '22px' }}></th>
            </tr>
          </thead>
          <tbody>
            {members.map(m => (
              <tr key={m.id}>
                <td style={{ paddingLeft: '22px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className="mt-avatar" style={{ background: `linear-gradient(${m.grad})` }}>{m.initials}</div>
                    <div>
                      <div className="mt-name">{m.name}</div>
                      <div className="mt-email">{m.email}</div>
                    </div>
                  </div>
                </td>
                <td><span className="mt-dept-badge">{m.dept}</span></td>
                <td>
                  <span className={`status-dot ${statusInfo[m.status].dot}`}></span>
                  <span style={{ fontSize: '.78rem', color: 'var(--muted)' }}>{statusInfo[m.status].label}</span>
                </td>
                <td>
                  <span style={{ color: 'var(--accent4)', fontWeight: 600, fontSize: '.82rem' }}>
                    {m.streak > 0 ? `🔥 ${m.streak}d` : '—'}
                  </span>
                </td>
                <td>
                  <span className="table-score" style={{ color: m.breaks >= 45 ? 'var(--accent)' : m.breaks >= 25 ? 'var(--accent4)' : 'var(--accent3)' }}>
                    {m.breaks}
                  </span>
                  <span className="mini-bar">
                    <span 
                      className="mini-bar-fill" 
                      style={{ 
                        width: `${Math.min(100, (m.breaks / 62) * 100)}%`, 
                        backgroundColor: m.breaks >= 45 ? 'var(--accent)' : m.breaks >= 25 ? 'var(--accent4)' : 'var(--accent3)' 
                      }}
                    ></span>
                  </span>
                </td>
                <td>
                  <span style={{ fontSize: '.85rem', fontWeight: 600, color: m.pain <= 3 ? 'var(--accent)' : m.pain <= 5 ? 'var(--accent4)' : 'var(--accent3)' }}>
                    {m.pain}<span style={{ fontSize: '.67rem', color: 'var(--muted)', fontWeight: 400 }}>/10</span>
                  </span>
                </td>
                <td>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '.9rem', fontWeight: 700, color: m.health >= 80 ? 'var(--accent)' : m.health >= 60 ? 'var(--accent4)' : 'var(--accent3)' }}>
                    {m.health}
                  </span>
                  <span style={{ fontSize: '.65rem', color: 'var(--muted)' }}>/100</span>
                </td>
                <td style={{ paddingRight: '22px' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button className="mt-action">👁 View</button>
                    <button className="mt-action">✉️ Nudge</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ padding: '12px 22px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: '.72rem', color: 'var(--muted)' }}>Showing 10 of 48 members</div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button className="ca-btn">← Prev</button>
            <button className="ca-btn active">1</button>
            <button className="ca-btn">2</button>
            <button className="ca-btn">3</button>
            <button className="ca-btn">Next →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
