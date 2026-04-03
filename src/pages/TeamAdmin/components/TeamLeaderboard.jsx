import React from 'react';

export default function TeamLeaderboard({ members }) {
  const top3 = members.slice(0, 3);
  const rest = members.slice(3, 6);

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">🏆 This Week's Leaderboard</div>
          <div className="card-sub">Ranked by breaks completed</div>
        </div>
        <button className="ca-btn">View All →</button>
      </div>
      <div className="card-body">
        <div className="leaderboard-list">
          {top3.map((m, i) => (
            <div key={m.id} className={`lb-item rank-${i + 1}`}>
              <div className="lb-rank">{i + 1}</div>
              <div className="lb-medal">{['🥇', '🥈', '🥉'][i]}</div>
              <div className="lb-avatar" style={{ background: `linear-gradient(${m.grad})` }}>{m.initials}</div>
              <div className="lb-info">
                <div className="lb-name">{m.name}</div>
                <div className="lb-dept">
                  {m.dept} · <span className="lb-streak">🔥 {m.streak}-day streak</span>
                </div>
              </div>
              <div className="lb-bar-wrap">
                <div className="lb-bar-bg">
                  <div className="lb-bar-fill" style={{ width: `${100 - i * 10}%`, backgroundColor: i === 0 ? 'var(--accent)' : i === 1 ? '#94A3B8' : 'var(--accent4)' }}></div>
                </div>
              </div>
              <div className="lb-score">
                <div className="lb-score-val" style={{ color: i === 0 ? 'var(--accent)' : i === 1 ? '#94A3B8' : 'var(--accent4)' }}>{m.breaks}</div>
                <div className="lb-score-label">breaks</div>
              </div>
            </div>
          ))}

          {rest.map((m, i) => (
            <div key={m.id} className="lb-item">
              <div className="lb-rank" style={{ color: 'var(--muted)' }}>{i + 4}</div>
              <div className="lb-medal" style={{ opacity: 0.3 }}>—</div>
              <div className="lb-avatar" style={{ background: `linear-gradient(${m.grad})` }}>{m.initials}</div>
              <div className="lb-info">
                <div className="lb-name">{m.name}</div>
                <div className="lb-dept">
                  {m.dept} · <span className="lb-streak" style={{ color: 'var(--muted)' }}>{m.streak}-day streak</span>
                </div>
              </div>
              <div className="lb-bar-wrap">
                <div className="lb-bar-bg">
                  <div className="lb-bar-fill" style={{ width: `${74 - i * 8}%`, backgroundColor: 'var(--accent6)' }}></div>
                </div>
              </div>
              <div className="lb-score">
                <div className="lb-score-val" style={{ color: 'var(--accent6)' }}>{m.breaks}</div>
                <div className="lb-score-label">breaks</div>
              </div>
            </div>
          ))}

          <div style={{ textAlign: 'center', padding: '8px 0', fontSize: '.72rem', color: 'var(--muted)' }}>
            + 42 more members · <span style={{ color: 'var(--accent)', cursor: 'pointer' }}>View full leaderboard →</span>
          </div>
        </div>
      </div>
    </div>
  );
}
