import React, { useState, useEffect, useRef, useCallback } from 'react';
import PostureChecker from '../../../components/PostureChecker';

const CIRCUMFERENCE = 502.65; // 2 * PI * 80

export default function ExerciseModal({ exercise, isOpen, onClose, onNext }) {
  const [timeLeft, setTimeLeft] = useState(exercise.dur);
  const [isRunning, setIsRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [showPosture, setShowPosture] = useState(false);
  const timerRef = useRef(null);

  const resetTimer = useCallback(() => {
    clearInterval(timerRef.current);
    setTimeLeft(exercise.dur);
    setIsRunning(false);
    setIsCompleted(false);
    setCurrentStep(0);
  }, [exercise.dur]);

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting timer on modal open is intentional
      resetTimer();
    }
    return () => clearInterval(timerRef.current);
  }, [isOpen, exercise, resetTimer]);


  const startTimer = () => {
    if (isRunning) return;
    setIsRunning(true);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setIsRunning(false);
          setIsCompleted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const pauseTimer = () => {
    clearInterval(timerRef.current);
    setIsRunning(false);
  };

  const skipTimer = () => {
    clearInterval(timerRef.current);
    setIsRunning(false);
    setIsCompleted(true);
    setTimeLeft(0);
  };

  // Update steps based on progress
  useEffect(() => {
    if (!exercise.steps || exercise.steps.length === 0) return;
    const progress = 1 - timeLeft / exercise.dur;
    const stepIdx = Math.min(
      Math.floor(progress * exercise.steps.length),
      exercise.steps.length - 1
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect -- updating current step on time change is intentional
    setCurrentStep(stepIdx);
  }, [timeLeft, exercise.dur, exercise.steps]);

  if (!isOpen) return null;

  const progress = timeLeft / exercise.dur;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className={`ex-modal-overlay ${isOpen ? 'open' : ''}`} onClick={(e) => e.target.classList.contains('ex-modal-overlay') && onClose()}>
      <div className="ex-modal">
        <button className="modal-close" onClick={onClose}>✕</button>

        {!isCompleted ? (
          <div className="exercise-view">
            <div className="modal-badge-row">
              <div className="modal-live-dot"></div>
              <span className={`modal-badge ${exercise.badge}`}>{exercise.badgeText}</span>
              <button 
                className="btn-secondary" 
                style={{ marginLeft: 'auto', fontSize: '0.7rem', padding: '4px 10px' }}
                onClick={() => setShowPosture(!showPosture)}
              >
                {showPosture ? 'Hide AI Posture' : 'Show AI Posture'}
              </button>
            </div>

            <span className="modal-emoji">{exercise.emoji}</span>
            <h2 className="modal-name">{exercise.name}</h2>
            <p className="modal-cat">{exercise.badgeText} · {exercise.dur} seconds · {exercise.reps}</p>

            <div className="ring-wrap">
              <svg className="ring-svg" viewBox="0 0 180 180">
                <circle className="ring-track" cx="90" cy="90" r="80" />
                <circle 
                  className="ring-fill" 
                  cx="90" 
                  cy="90" 
                  r="80" 
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                  style={{
                    stroke: progress < 0.25 ? 'var(--a3)' : progress < 0.5 ? 'var(--a4)' : 'var(--accent)'
                  }}
                />
              </svg>
              <div className="ring-center">
                <div className="ring-time">{minutes}:{String(seconds).padStart(2, '0')}</div>
                <div className="ring-label">{isRunning ? 'In Progress' : timeLeft === exercise.dur ? 'Ready' : 'Paused'}</div>
              </div>
            </div>

            {showPosture && (
              <div style={{ marginBottom: '20px', borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                <PostureChecker />
              </div>
            )}

            <div className="modal-steps">
              {exercise.steps.map((step, idx) => (
                <div 
                  key={idx} 
                  className={`modal-step ${idx === currentStep ? 'current' : idx < currentStep ? 'done' : ''}`}
                >
                  <div className="step-num">{idx < currentStep ? '✓' : idx + 1}</div>
                  {step}
                </div>
              ))}
            </div>

            <div className="modal-controls">
              {!isRunning ? (
                <button className="ctrl-btn ctrl-start" onClick={startTimer}>
                  {timeLeft === exercise.dur ? '▶ Start' : '▶ Resume'}
                </button>
              ) : (
                <button className="ctrl-btn ctrl-pause" onClick={pauseTimer}>
                  ⏸ Pause
                </button>
              )}
              <button className="ctrl-btn ctrl-skip" onClick={skipTimer} title="Skip">
                ⏭
              </button>
            </div>
          </div>
        ) : (
          <div className="done-view">
            <div className="done-confetti">🎉</div>
            <h2 className="done-title">Nailed it!</h2>
            <p className="done-msg">{exercise.name} complete! +1 break · Streak safe 🔥</p>
            <div className="done-actions">
              <button className="done-btn done-btn-primary" onClick={onNext}>
                Next Exercise →
              </button>
              <button className="done-btn done-btn-secondary" onClick={onClose}>
                Back to Library
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
