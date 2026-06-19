export default function QuickStats() {
  return (
    <div className="quick-stats">
      <div className="qs-item">
        <div className="qs-icon" style={{ background: 'rgba(200,241,53,.1)' }}>✅</div>
        <div>
          <div className="qs-val" style={{ color: 'var(--accent)' }}>6</div>
          <div className="qs-label">Done today</div>
        </div>
      </div>
      <div className="qs-divider"></div>
      <div className="qs-item">
        <div className="qs-icon" style={{ background: 'rgba(241,53,140,.1)' }}>❤️</div>
        <div>
          <div className="qs-val" style={{ color: 'var(--a3)' }}>8</div>
          <div className="qs-label">Favourited</div>
        </div>
      </div>
      <div className="qs-divider"></div>
      <div className="qs-item">
        <div className="qs-icon" style={{ background: 'rgba(53,241,200,.1)' }}>🏆</div>
        <div>
          <div className="qs-val" style={{ color: 'var(--a2)' }}>23</div>
          <div className="qs-label">This week</div>
        </div>
      </div>
      <div className="qs-divider"></div>
      <div className="qs-item">
        <div className="qs-icon" style={{ background: 'rgba(140,53,241,.1)' }}>⏱️</div>
        <div>
          <div className="qs-val" style={{ color: 'var(--a5)' }}>34<span style={{ fontSize: '.7rem', opacity: '.6' }}>m</span></div>
          <div className="qs-label">Total moved</div>
        </div>
      </div>
      <div className="qs-divider"></div>
      <div className="qs-item">
        <div className="qs-icon" style={{ background: 'rgba(241,169,53,.1)' }}>🔥</div>
        <div>
          <div className="qs-val" style={{ color: 'var(--a4)' }}>14d</div>
          <div className="qs-label">Streak</div>
        </div>
      </div>
    </div>
  );
}
