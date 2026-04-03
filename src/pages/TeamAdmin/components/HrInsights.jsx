import React from 'react';

export default function HrInsights({ insights }) {
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">🤖 HR Insights</div>
          <div className="card-sub">AI-generated from this week's data</div>
        </div>
        <div style={{ fontSize: '.67rem', color: 'var(--accent)', background: 'rgba(200, 241, 53, 0.08)', border: '1px solid rgba(200, 241, 53, 0.18)', padding: '3px 9px', borderRadius: '100px' }}>
          Live
        </div>
      </div>
      <div className="card-body">
        <div className="insights-list">
          {insights.map(i => (
            <div key={i.id} className={`insight-card ${i.type}`}>
              <div className="insight-icon">{i.icon}</div>
              <div className="insight-body">
                <div className="insight-title">{i.title}</div>
                <div className="insight-desc">{i.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
