import React from 'react';

export default function TeamChallenges({ challenges }) {
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">🎯 Team Challenges</div>
          <div className="card-sub">Motivate through friendly competition</div>
        </div>
        <button className="tb-btn primary" style={{ fontSize: '.75rem', padding: '7px 14px' }}>
          + New Challenge
        </button>
      </div>
      <div className="card-body">
        <div className="challenge-list">
          {challenges.map(c => (
            <div key={c.id} className="challenge-card">
              <div className="challenge-head">
                <div className="challenge-name">
                  <span className="challenge-icon">{c.icon}</span> {c.name}
                </div>
                <div className={`challenge-status ${
                  c.status === 'active' ? 'cs-active' : 
                  c.status === 'upcoming' ? 'cs-upcoming' : 
                  'cs-ended'
                }`}>
                  {c.status === 'active' ? '🟢 Active' : 
                   c.status === 'upcoming' ? '🔵 Starts Monday' : 
                   'Ended'}
                </div>
              </div>
              <div className="challenge-desc">{c.desc}</div>
              <div className="challenge-prog-bg">
                <div 
                  className="challenge-prog-fill" 
                  style={{ 
                    width: `${c.pct}%`, 
                    backgroundColor: c.color || 'var(--accent)'
                  }}
                ></div>
              </div>
              <div className="challenge-footer">
                <span>{c.footer}</span>
                <span className="challenge-prize">{c.prize}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
