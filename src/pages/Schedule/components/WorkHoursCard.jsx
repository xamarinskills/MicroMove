import React, { useMemo } from 'react';

export default function WorkHoursCard({ settings, updateSettings }) {
  const toggleDay = (day) => {
    const newDays = settings.activeDays.includes(day)
      ? settings.activeDays.filter(d => d !== day)
      : [...settings.activeDays, day];
    updateSettings({ activeDays: newDays });
  };

  return (
    <div className="scard" style={{ animationDelay: '0.05s' }}>
      <div className="scard-head">
        <div>
          <div className="scard-title"><span className="scard-icon">🕐</span> Work Hours</div>
          <div className="scard-sub">Notifications only fire within this window</div>
        </div>
      </div>
      <div className="scard-body">
        <div className="row-label">Active days</div>
        <div className="days-grid">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <button 
              key={day}
              className={`day-btn ${settings.activeDays.includes(day) ? 'active' : ''}`}
              onClick={() => toggleDay(day)}
            >
              {day}
              <div className="day-dot"></div>
            </button>
          ))}
        </div>

        <div className="row-label" style={{ marginTop: '20px' }}>Start & end time</div>
        <div className="time-range">
          <div className="time-field">
            <label>Work Starts</label>
            <input 
              type="time" 
              value={settings.startTime}
              onChange={(e) => updateSettings({ startTime: e.target.value })}
            />
          </div>
          <div className="time-field">
            <label>Work Ends</label>
            <input 
              type="time" 
              value={settings.endTime}
              onChange={(e) => updateSettings({ endTime: e.target.value })}
            />
          </div>
        </div>

        <div className="row-label" style={{ marginTop: '20px' }}>Visual timeline — today</div>
        <VisualTimeline settings={settings} />
      </div>
    </div>
  );
}

function VisualTimeline({ settings }) {
  const { startTime, endTime, intervalMin } = settings;
  const dayStart = 7 * 60; // 7 AM
  const dayEnd = 20 * 60; // 8 PM
  const totalSpan = dayEnd - dayStart;

  const startMin = useMemo(() => {
    const [h, m] = startTime.split(':').map(Number);
    return h * 60 + m;
  }, [startTime]);

  const endMin = useMemo(() => {
    const [h, m] = endTime.split(':').map(Number);
    return h * 60 + m;
  }, [endTime]);

  const workZoneStyle = {
    left: `${((startMin - dayStart) / totalSpan) * 100}%`,
    width: `${((endMin - startMin) / totalSpan) * 100}%`
  };

  const dots = useMemo(() => {
    const dndStart = 11 * 60;
    const dndEnd = 12 * 60;
    const result = [];
    let t = startMin + intervalMin;
    while (t < endMin) {
      const isDND = t >= dndStart && t <= dndEnd;
      result.push({
        id: t,
        left: `${((t - dayStart) / totalSpan) * 100}%`,
        isDND
      });
      t += intervalMin;
    }
    return result;
  }, [startMin, endMin, intervalMin, dayStart, totalSpan]);

  const hourLabels = [];
  for (let h = 7; h <= 20; h += 2) {
    const pct = ((h * 60 - dayStart) / totalSpan) * 100;
    const label = h >= 12 ? (h === 12 ? '12p' : `${h - 12}p`) : `${h}a`;
    hourLabels.push({ h, label, pct });
  }

  return (
    <div className="timeline-wrap">
      <div className="timeline-bar">
        <div className="timeline-work-zone" style={workZoneStyle}></div>
        {dots.map(dot => (
          <div 
            key={dot.id}
            className={`timeline-break-dot ${dot.isDND ? 'dnd' : ''}`}
            style={{ left: dot.left }}
          ></div>
        ))}
      </div>
      <div className="timeline-hour-labels">
        {hourLabels.map(lbl => (
          <span 
            key={lbl.h} 
            style={{ position: 'absolute', left: `${lbl.pct}%`, transform: 'translateX(-50%)' }}
          >
            {lbl.label}
          </span>
        ))}
      </div>
      <div className="timeline-legend">
        <div className="legend-item"><div className="legend-dot" style={{ background: 'var(--accent)' }}></div> Break</div>
        <div className="legend-item"><div className="legend-dot" style={{ background: 'rgba(241,169,53,0.7)' }}></div> Skipped (DND)</div>
        <div className="legend-item"><div className="legend-dot" style={{ background: 'rgba(200,241,53,0.15)', border: '1px solid rgba(200,241,53,0.3)' }}></div> Work window</div>
      </div>
    </div>
  );
}
