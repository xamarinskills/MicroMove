import { useState, useEffect } from 'react';

export default function LiveBreakBanner() {
  const [seconds, setSeconds] = useState(12 * 60 + 34);

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds((prev) => (prev <= 0 ? 45 * 60 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const display = `${mins}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="live-card">
      <div className="live-icon">🧘</div>
      <div className="live-body">
        <div className="live-badge">
          <div className="live-dot" />
          Next Break In
        </div>
        <div className="live-title">Seated Cat-Cow + Shoulder Rolls</div>
        <div className="live-desc">Back &amp; Core · Neck &amp; Shoulders · 90 seconds total</div>
      </div>
      <div className="live-right">
        <div className="live-timer">{display}</div>
        <div className="live-prog">
          <div className="live-prog-fill" />
        </div>
        <button className="live-btn">Start Early →</button>
      </div>
    </div>
  );
}
