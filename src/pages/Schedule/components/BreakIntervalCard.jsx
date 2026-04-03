import React from 'react';

export default function BreakIntervalCard({ settings, updateSettings }) {
  const updateInterval = (val) => {
    updateSettings({ intervalMin: parseInt(val) });
  };

  const setPillExclusive = (val) => {
    updateSettings({ maxSnoozes: val === '∞' ? 999 : parseInt(val) });
  };

  const intervalPct = ((settings.intervalMin - 20) / (90 - 20)) * 100;

  return (
    <div className="scard" style={{ animationDelay: '0.1s' }}>
      <div className="scard-head">
        <div>
          <div className="scard-title"><span className="scard-icon">⏱️</span> Break Interval</div>
          <div className="scard-sub">How often MicroMove nudges you to move</div>
        </div>
      </div>
      <div className="scard-body">
        <div className="slider-val">
          {settings.intervalMin} <span className="slider-unit">minutes</span>
        </div>
        <div className="slider-wrap">
          <div className="slider-labels"><span>20 min</span><span>90 min</span></div>
          <input 
            type="range" 
            min="20" max="90" 
            value={settings.intervalMin}
            onChange={(e) => updateInterval(e.target.value)}
            style={{ '--pct': `${intervalPct}%` }}
          />
        </div>

        <div className="row-label" style={{ marginTop: '20px' }}>Quick presets</div>
        <div className="pill-row">
          {[20, 30, 45, 60, 90].map(min => (
            <button 
              key={min}
              className={`pill ${settings.intervalMin === min ? 'active' : ''}`}
              onClick={() => updateInterval(min)}
            >
              Every {min} min
              <br />
              <small style={{ fontSize: '0.62rem', color: 'var(--muted)' }}>
                {min === 20 ? 'Intense protection' : min === 30 ? 'Recommended' : min === 45 ? 'Default' : min === 60 ? 'Light mode' : 'Minimal'}
              </small>
            </button>
          ))}
        </div>

        <div className="row-label" style={{ marginTop: '20px' }}>Snooze options</div>
        <div className="toggle-wrap">
          <div className="toggle-left">
            <div className="toggle-label">Allow snoozing</div>
            <div className="toggle-desc">Let yourself delay a break when in the middle of a thought</div>
          </div>
          <label className="toggle">
            <input 
              type="checkbox" 
              checked={settings.allowSnooze}
              onChange={(e) => updateSettings({ allowSnooze: e.target.checked })}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>

        {settings.allowSnooze && (
          <>
            <div className="snooze-row">
              <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Snooze by:</span>
              {[5, 10, 15].map(min => (
                <button 
                  key={min}
                  className={`snooze-chip ${settings.snoozeMin === min ? 'active' : ''}`}
                  onClick={() => updateSettings({ snoozeMin: min })}
                >
                  {min} min
                </button>
              ))}
            </div>

            <div className="toggle-wrap" style={{ marginTop: '6px' }}>
              <div className="toggle-left">
                <div className="toggle-label">Max snoozes per break</div>
                <div className="toggle-desc">After {settings.maxSnoozes === 999 ? 'several' : settings.maxSnoozes} snoozes, the break fires anyway</div>
              </div>
              <div className="pill-row">
                {[1, 2, 3, '∞'].map(val => (
                  <button 
                    key={val}
                    className={`pill ${(val === '∞' && settings.maxSnoozes === 999) || settings.maxSnoozes === val ? 'active' : ''}`}
                    onClick={() => setPillExclusive(val)}
                  >
                    {val}{val !== '∞' ? '×' : ''}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
