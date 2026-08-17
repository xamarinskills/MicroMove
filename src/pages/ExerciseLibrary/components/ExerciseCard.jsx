import React from 'react';
import DOMPurify from 'dompurify';

export default function ExerciseCard({ 
  exercise, 
  onStart, 
  isFavorite, 
  toggleFavorite 
}) {
  return (
    <div className={`ex-card ${exercise.feat ? 'featured' : ''}`}>
      <div 
        className="ex-card-visual" 
        style={{ 
          background: exercise.bg.replace('.07', '.05'),
        }}
      >
        <div 
          className="ex-card-visual-bg" 
          style={{ background: exercise.bg }}
        ></div>
        <span className="ex-card-emoji">{exercise.emoji}</span>
      </div>

      <div className="ex-card-body">
        <div className="ex-card-row">
          <span className={`ex-badge ${exercise.badge}`}>{exercise.badgeText}</span>
          <div className="diff-pips">
            {[1, 2, 3].map(p => (
              <div 
                key={p} 
                className={`diff-pip ${p <= exercise.diff ? 'on' : ''}`}
              ></div>
            ))}
          </div>
        </div>

        <div className="ex-card-name" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(exercise.name) }}></div>
        <div className="ex-card-desc" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(exercise.desc) }}></div>

        <div className="ex-card-meta">
          <div className="ex-meta-item">⏱ {exercise.dur}s</div>
          <div className="ex-meta-item">🔁 {exercise.reps}</div>
          <div className="ex-meta-item">💊 {exercise.pain.split('·')[0].trim()}</div>
        </div>

        <div className="ex-card-actions">
          <button className="ex-start-btn" onClick={() => onStart(exercise)}>
            ▶ Start
          </button>
          <button 
            className={`ex-fav-btn ${isFavorite ? 'fav' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(exercise.id);
            }}
          >
            {isFavorite ? '♥' : '♡'}
          </button>
        </div>
      </div>
    </div>
  );
}
