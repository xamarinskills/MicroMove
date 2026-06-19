import { useState, useEffect } from 'react';

const breakdownItems = [
  { label: 'Consistency', value: '94%', color: 'var(--accent)' },
  { label: 'Pain Score', value: '3.2', color: 'var(--accent2)' },
  { label: 'Avg Breaks/Day', value: '7.4', color: '#F1A935' },
  { label: 'Day Streak', value: '🔥14', color: 'var(--accent3)' },
];

export default function HealthScoreRing() {
  const [score, setScore] = useState(0);

  useEffect(() => {
    let val = 0;
    const timer = setInterval(() => {
      val += 2;
      if (val >= 85) {
        val = 85;
        clearInterval(timer);
      }
      setScore(val);
    }, 25);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="streak-card">
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="card-title">Health Score</div>
          <div className="card-sub">Based on consistency &amp; pain</div>
        </div>
        <div className="score-week-badge">+12 this week</div>
      </div>

      <div className="score-ring-wrap">
        <svg className="score-svg" viewBox="0 0 160 160">
          <circle className="score-bg" cx="80" cy="80" r="65" />
          <circle className="score-fill-2" cx="80" cy="80" r="65" />
          <circle className="score-fill" cx="80" cy="80" r="65" />
        </svg>
        <div className="score-center">
          <div className="score-num">{score}</div>
          <div className="score-label">out of 100</div>
        </div>
      </div>

      <div className="score-breakdown">
        {breakdownItems.map((item) => (
          <div className="score-item" key={item.label}>
            <div className="score-item-val" style={{ color: item.color }}>
              {item.value}
            </div>
            <div className="score-item-label">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
