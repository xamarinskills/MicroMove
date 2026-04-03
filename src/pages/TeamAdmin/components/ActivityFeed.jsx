import React from 'react';

export default function ActivityFeed({ activities }) {
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">⚡ Live Activity Feed</div>
          <div className="card-sub">Team milestones & achievements</div>
        </div>
        <div style={{ fontSize: '.65rem', color: 'var(--muted)' }}>Today</div>
      </div>
      <div className="card-body">
        <div className="feed-list">
          {activities.map(a => (
            <div key={a.id} className="feed-item">
              <div 
                className="feed-avatar" 
                style={{ background: `linear-gradient(${a.grad})` }}
              >
                {a.initials}
              </div>
              <div className="feed-body">
                <div className="feed-text">
                  <strong>{a.user}</strong> {a.action}
                </div>
                {a.type !== 'join' && (
                  <div style={{ marginTop: '0.25rem' }}>
                    <span className={`feed-badge ${
                      a.type === 'streak' ? 'fb-streak' : 
                      a.type === 'challenge' ? 'fb-challenge' : 
                      'fb-milestone'
                    }`}>
                      {a.type === 'streak' ? 'New Record' : 
                       a.type === 'challenge' ? 'Challenge Won' : 
                       'Pain Milestone'}
                    </span>
                  </div>
                )}
                <div className="feed-time">{a.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
