import React from 'react';

const steps = [
  { id: 1, label: 'About You' },
  { id: 2, label: 'Pain Areas' },
  { id: 3, label: 'Schedule' },
  { id: 4, label: 'Launch Plan' }
];

export default function OnboardingProgress({ currentStep }) {
  return (
    <div className="prog-bar-wrap">
      {steps.map((s, i) => (
        <React.Fragment key={s.id}>
          <div className={`prog-step ${currentStep === s.id ? 'cur' : ''}`}>
            <div className={`prog-dot ${currentStep === s.id ? 'active' : currentStep > s.id ? 'done' : ''}`}>
              {currentStep > s.id ? '✓' : s.id}
            </div>
            <div className="prog-lbl">{s.label}</div>
          </div>
          {i < steps.length - 1 && (
            <div className="prog-line">
              <div 
                className="prog-line-fill" 
                style={{ width: currentStep > s.id ? '100%' : '0%' }}
              ></div>
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
