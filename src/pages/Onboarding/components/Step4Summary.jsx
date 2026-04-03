import React, { useEffect, useState } from 'react';
import { planNamingMap, painAreas } from '../onboardingData';

export default function Step4Summary({ data, isLaunching }) {
  const planName = data.name ? `${data.name}'s ${planNamingMap[data.role]}` : planNamingMap[data.role];

  const getBreakCount = () => {
    try {
      const { startTime = '09:00', endTime = '18:00', breakInterval = 45 } = data;
      const [sh, sm] = startTime.split(':').map(Number);
      const [eh, em] = endTime.split(':').map(Number);
      const sM = sh * 60 + sm;
      const eM = eh * 60 + em;
      return Math.floor((eM - sM) / breakInterval);
    } catch (e) {
      return 12;
    }
  };

  return (
    <div className="s4-wrap step-panel active">
      {isLaunching && <Confetti />}
      <div className="step-eye" style={{ justifyContent: 'center' }}>
        <div className="step-pill">Step 4 of 4</div>
        <div className="step-tag"><span className="ldot" />Your plan is ready</div>
      </div>
      <h1 className="step-title" style={{ textAlign: 'center', marginBottom: '10px' }}>
        Your personalised plan<br />is <span style={{ color: 'var(--accent)' }}>ready to launch.</span>
      </h1>
      <p className="step-sub" style={{ textAlign: 'center', margin: '0 auto 28px' }}>
        Based on your pain profile and work schedule, we've built a custom routine targeting your exact problem areas — not a generic template.
      </p>

      <div className="plan-card">
        <div className="plan-name">{planName}</div>
        <div className="plan-tagline">
          Built for {data.role}s · {Object.keys(data.painLevels || {}).length} pain areas targeted
        </div>
        
        <div className="plan-stats">
          <div className="plan-stat">
            <div className="plan-stat-val" style={{ color: 'var(--accent)' }}>{getBreakCount()}</div>
            <div className="plan-stat-lbl">Breaks per day</div>
          </div>
          <div className="plan-stat">
            <div className="plan-stat-val" style={{ color: 'var(--accent2)' }}>
              {Math.min(50, Object.keys(data.painLevels || {}).length * 4 + 6)}
            </div>
            <div className="plan-stat-lbl">Target exercises</div>
          </div>
          <div className="plan-stat">
            <div className="plan-stat-val" style={{ color: 'var(--accent4)' }}>18min</div>
            <div className="plan-stat-lbl">Daily movement</div>
          </div>
        </div>

        <div style={{ fontSize: '.7rem', fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '12px', textAlign: 'left' }}>
          Your focus areas
        </div>
        <div className="focus-areas" style={{ marginBottom: '24px' }}>
          {data.painLevels && Object.keys(data.painLevels).length > 0 ? (
            Object.keys(data.painLevels).map(pId => {
              const area = painAreas.find(a => a.id === pId);
              return (
                <div key={pId} className="fc">
                  {area?.emoji} {area?.name || pId}
                </div>
              );
            })
          ) : (
            <div className="fc">🎯 General Wellness</div>
          )}
        </div>

        <div className="checklist">
          <div className="cli"><div className="cli-ico">⏰</div>Break every <strong>{data.breakInterval} minutes</strong> during work hours</div>
          <div className="cli"><div className="cli-ico">🎯</div>Exercises prioritised for <strong>{(data.painLevels && Object.keys(data.painLevels).length) || 'general'} wellness</strong></div>
          <div className="cli"><div className="cli-ico">📅</div>Auto-pauses during <strong>calendar meetings</strong></div>
          <div className="cli"><div className="cli-ico">📊</div>Pain baseline set — track your <strong>30-day improvement</strong></div>
        </div>
      </div>

      <div className="launch-sub" style={{ textAlign: 'center', marginTop: '20px' }}>
        Click the button below to launch your journey
      </div>
    </div>
  );
}

function Confetti() {
  const [pieces, setPieces] = useState([]);

  useEffect(() => {
    const cols = ['#C8F135', '#35F1C8', '#F1358C', '#F1A935', '#8C35F1', '#358CF1', '#fff'];
    const p = [];
    for (let i = 0; i < 100; i++) {
      p.push({
        id: i,
        sz: 5 + Math.random() * 9,
        color: cols[Math.floor(Math.random() * cols.length)],
        left: Math.random() * 100,
        delay: Math.random() * 0.7,
        duration: 2 + Math.random() * 2.5,
        tx: (Math.random() - 0.5) * 320,
        r: Math.random() * 720,
        isRound: Math.random() > 0.5
      });
    }
    setPieces(p);
  }, []);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1000, overflow: 'hidden' }}>
      {pieces.map(pc => (
        <div 
          key={pc.id}
          className="cfp"
          style={{
            position: 'absolute',
            width: pc.sz + 'px',
            height: pc.sz + 'px',
            backgroundColor: pc.color,
            borderRadius: pc.isRound ? '50%' : '2px',
            left: pc.left + '%',
            top: '-20px',
            animation: `cfFall ${pc.duration}s ease ${pc.delay}s forwards`,
            '--tx': pc.tx + 'px',
            '--r': pc.r + 'deg'
          }}
        />
      ))}
    </div>
  );
}
