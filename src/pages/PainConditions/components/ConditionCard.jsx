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
  high: '🔴 High Risk',
  medium: '🟡 Moderate',
  low: '🟢 Preventable'
};

const sevClass = {
  high: 'sev-high',
  medium: 'sev-med',
  low: 'sev-low'
};

export default function ConditionCard({ condition, index, onClick }) {
  const color = catColors[condition.cat] || 'var(--accent)';

  return (
    <div 
      className="cond-card" 
      style={{ animationDelay: `${index * 0.04}s` }}
      onClick={() => onClick(condition.id)}
    >
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '2px', background: color, opacity: 0.5 }}></div>
      <div className="cond-top">
        <span className="cond-emoji">{condition.emoji}</span>
        <span className={`cond-sev ${sevClass[condition.severity]}`}>
          {sevLabel[condition.severity]}
        </span>
      </div>
      <div className="cond-body">
        <span className="cond-cat-badge" style={{ color: color }}>
          {catLabels[condition.cat]}
        </span>
        <div className="cond-name">{condition.name}</div>
        <div style={{ fontSize: '0.7rem', color: 'var(--muted)', marginBottom: '6px', fontStyle: 'italic' }}>
          {condition.alias}
        </div>
        <div className="cond-cause">
          {condition.cause.slice(0, 100)}…
        </div>
        <div className="cond-tags">
          {condition.tags.slice(0, 3).map((tag, i) => (
            <span key={i} className="cond-tag">{tag}</span>
          ))}
        </div>
        <div className="cond-footer">
          <div className="cond-ex-count">
            <div className="cond-ex-dot"></div>
            {condition.exercises.length} targeted exercises
          </div>
          <button className="cond-detail-btn">Full details →</button>
        </div>
      </div>
    </div>
  );
}
