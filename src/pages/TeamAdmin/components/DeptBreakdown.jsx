import React from 'react';

export default function DeptBreakdown({ depts }) {
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">🏛️ By Department</div>
          <div className="card-sub">Avg breaks per person this week</div>
        </div>
      </div>
      <div className="card-body">
        <div className="dept-list">
          {depts.map(d => (
            <div key={d.name} className="dept-item">
              <div className="dept-row">
                <div className="dept-name">
                  <div className="dept-dot" style={{ background: d.color }}></div>
                  {d.name}
                </div>
                <div className="dept-stats">
                  <span className="dept-pct" style={{ color: d.color }}>{d.val}</span>
                  <span className="dept-count">/ 9 target · {d.count} members</span>
                </div>
              </div>
              <div className="dept-prog-bg">
                <div className="dept-prog-fill" style={{ width: `${d.pct}%`, backgroundColor: d.color }}></div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: '16px', padding: '10px 12px', background: 'rgba(241, 53, 140, 0.05)', border: '1px solid rgba(241, 53, 140, 0.13)', borderRadius: '10px', fontSize: '.74rem', color: 'var(--muted)', lineHeight: '1.5' }}>
          ⚠️ <strong style={{ color: 'var(--accent3)' }}>Sales team</strong> is 53% below target. Consider a dept-level challenge.
        </div>
      </div>
    </div>
  );
}
