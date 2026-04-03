import React from 'react';
import { myPainProfile } from '../painData';

const sevColors = {
  high: '#F1358C',
  medium: '#F1A935',
  low: '#C8F135'
};

export default function PainProfileCard() {
  return (
    <div className="map-card" style={{ padding: '18px 20px' }}>
      <div style={{ fontFamily: 'var(--fd)', fontWeight: 700, fontSize: '0.9rem', marginBottom: '4px' }}>
        🩺 Your Pain Profile
      </div>
      <div style={{ fontSize: '0.73rem', color: 'var(--muted)', marginBottom: '14px' }}>
        Based on your onboarding answers
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {myPainProfile.map((item, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem' }}>
            <span>{item.emoji} {item.name}</span>
            <span style={{ color: sevColors[item.severity], fontWeight: 600 }}>{item.status}</span>
          </div>
        ))}
      </div>
      <button 
        className="tb-btn" 
        style={{ width: '100%', justifyContent: 'center', marginTop: '12px', fontSize: '0.75rem' }}
        onClick={() => alert('Pain profile editor — coming soon!')}
      >
        Edit Pain Profile →
      </button>
    </div>
  );
}
