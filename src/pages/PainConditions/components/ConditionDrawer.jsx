import React from 'react';

const catColors = {
  upper: '#F1358C',
  arm: '#F1A935',
  back: '#358CF1',
  hip: '#C8F135',
  eye: '#8C35F1',
  internal: '#35F1C8'
};

const catLabels = {
  upper: 'Neck & Shoulders',
  arm: 'Arms & Hands',
  back: 'Back & Core',
  hip: 'Hips & Legs',
  eye: 'Eyes & Head',
  internal: 'Internal'
};

const sevLabel = {
  high: 'High Risk',
  medium: 'Moderate',
  low: 'Preventable'
};

export default function ConditionDrawer({ condition, isOpen, onClose }) {
  if (!condition) return null;

  const color = catColors[condition.cat] || 'var(--accent)';

  return (
    <div 
      className={`drawer-overlay ${isOpen ? 'open' : ''}`} 
      onClick={(e) => e.target.classList.contains('drawer-overlay') && onClose()}
    >
      <div className="drawer">
        <div className="drawer-hero">
          <div className="drawer-close" onClick={onClose}>✕</div>
          <span className="drawer-emoji">{condition.emoji}</span>
          <div className="drawer-cat" style={{ color }}>{catLabels[condition.cat]}</div>
          <div className="drawer-title">{condition.name}</div>
          <div className="drawer-badges">
            <span className={`dbadge dbadge-sev-${condition.severity}`}>
              {condition.severity === 'high' ? '🔴' : condition.severity === 'medium' ? '🟡' : '🟢'}{' '}
              {sevLabel[condition.severity]}
            </span>
            <span className="dbadge dbadge-pos">{catLabels[condition.cat]}</span>
            <span className="dbadge dbadge-pos" style={{ fontStyle: 'italic' }}>{condition.alias}</span>
          </div>
        </div>
        
        <div className="drawer-body">
          <div className="stat-strip">
            {condition.stats.map((s, i) => (
              <div key={i} className="strip-item">
                <div className="strip-val" style={{ color: color }}>{s.val}</div>
                <div className="strip-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="drawer-section">
            <div className="ds-title">Root Cause</div>
            <div className="cause-box" dangerouslySetInnerHTML={{ __html: condition.fullCause }}></div>
          </div>

          <div className="drawer-section">
            <div className="ds-title">Solutions & Fixes</div>
            <div className="solution-list">
              {condition.solutions.map((s, i) => (
                <div key={i} className="sol-item">
                  <div className="sol-icon">{s.icon}</div>
                  <div className="sol-body">
                    <div className="sol-name">{s.name}</div>
                    <div className="sol-desc">{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="drawer-section">
            <div className="ds-title">Targeted Exercises</div>
            <div className="exercises-grid-mini">
              {condition.exercises.map((e, i) => (
                <div key={i} className="ex-mini-card">
                  <div className="ex-mini-emoji">{e.emoji}</div>
                  <div>
                    <div className="ex-mini-name">{e.name}</div>
                    <div className="ex-mini-dur">⏱ {e.dur}</div>
                  </div>
                </div>
              ))}
            </div>
            <button className="start-btn" onClick={() => { onClose(); alert('Opening exercise plan…'); }}>
              ▶ Start Relief Plan (90 sec)
            </button>
          </div>

          <div className="drawer-section">
            <div className="ds-title">When to See a Doctor</div>
            <div className="warning-box">
              <div className="warn-icon">⚕️</div>
              <div>{condition.warning}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
