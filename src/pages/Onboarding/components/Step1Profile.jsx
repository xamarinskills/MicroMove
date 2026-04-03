import React from 'react';
import { userRoles } from '../onboardingData';

export default function Step1Profile({ data, onChange }) {
  return (
    <div className="step-panel active">
      <div className="step-eye">
        <div className="step-pill">Step 1 of 4</div>
        <div className="step-tag">Takes 60 seconds</div>
      </div>
      <h1 className="step-title">Let's personalise<br />your experience.</h1>
      <p className="step-sub">Tell us who you are so MicroMove can build the perfect break schedule — targeting your pain areas, your hours, your rhythm.</p>
      
      <div className="s1-layout">
        <div>
          <div className="form-grp">
            <label className="form-lbl">Your First Name</label>
            <input 
              className="form-inp" 
              type="text" 
              placeholder="e.g. Alex" 
              value={data.name}
              onChange={(e) => onChange({ name: e.target.value })}
              onFocus={(e) => e.target.select()}
            />
          </div>
          
          <div className="form-grp">
            <label className="form-lbl">Your Role</label>
            <div className="role-grid">
              {userRoles.map((role) => (
                <div 
                  key={role.id} 
                  className={`role-card ${data.role === role.id ? 'sel' : ''}`}
                  onClick={() => onChange({ role: role.id })}
                >
                  <span className="re">{role.emoji}</span>
                  <div>
                    <div className="rl">{role.label}</div>
                    <div className="rs">{role.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="form-grp">
            <label className="form-lbl">Daily Screen Time</label>
            <div className="screen-row">
              {['4–6h', '6–8h', '8h+'].map((time) => (
                <div 
                  key={time} 
                  className={`sc-card ${data.screenTime === time ? 'sel' : ''}`}
                  onClick={() => onChange({ screenTime: time })}
                >
                  <div className="sc-val">{time}</div>
                  <div className="sc-lbl">{time === '4–6h' ? 'Moderate' : time === '6–8h' ? 'Heavy' : 'Extreme'}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="aside-card">
          <div className="aside-glow"></div>
          <div className="aside-icon">🎯</div>
          <div className="aside-title">What MicroMove does</div>
          <ul className="aside-list">
            <li><div className="aside-chk">✓</div>60–90 sec exercise breaks timed to your work hours</li>
            <li><div className="aside-chk">✓</div>Learns your pain areas — prioritises targeted exercises</li>
            <li><div className="aside-chk">✓</div>Auto-pauses during meetings — never interrupts flow</li>
            <li><div className="aside-chk">✓</div>Tracks health score, pain trends and streaks over time</li>
            <li><div className="aside-chk">✓</div>Adjustable anytime in Settings</li>
          </ul>
          <div className="aside-note">
            <strong style={{ color: 'var(--accent)' }}>Did you know?</strong> Just 90 seconds of movement every 45 minutes can reduce neck pain by up to 50% in 3 weeks.
          </div>
        </div>
      </div>
    </div>
  );
}
