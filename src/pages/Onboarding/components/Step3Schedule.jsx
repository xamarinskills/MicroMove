import React, { useMemo } from 'react';
import { notificationTypes } from '../onboardingData';

const intervals = [
  { val: 20, label: '20', sub: 'Intense relief' },
  { val: 30, label: '30', sub: 'Physio recommended' },
  { val: 45, label: '45', sub: 'Default — ideal' },
  { val: 60, label: '60', sub: 'Light mode' },
  { val: 90, label: '90', sub: 'Minimal' }
];

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Step3Schedule({ data, onChange }) {
  
  const toggleDay = (day) => {
    const newDays = new Set(data.workDays);
    if (newDays.has(day)) newDays.delete(day);
    else newDays.add(day);
    onChange({ workDays: [...newDays] });
  };

  const toggleNotif = (nId) => {
    const newNotifs = new Set(data.notifications);
    if (newNotifs.has(nId)) newNotifs.delete(nId);
    else newNotifs.add(nId);
    onChange({ notifications: [...newNotifs] });
  };

  const timeline = useMemo(() => {
    const [sh, sm] = data.startTime.split(':').map(Number);
    const [eh, em] = data.endTime.split(':').map(Number);
    const sM = sh * 60 + sm;
    const eM = eh * 60 + em;
    
    const items = [];
    // Exercise breaks
    let t = sM + data.breakInterval;
    while (t < eM) {
      items.push({ t: 'ex', m: t, name: 'Exercise Break' });
      t += data.breakInterval;
    }
    
    // Others
    if (data.notifications.includes('posture')) {
      items.push({ t: 'pos', m: sM + 10, name: 'Posture Check' });
      items.push({ t: 'pos', m: sM + Math.floor((eM - sM) * 0.6), name: 'Posture Check' });
    }
    if (data.notifications.includes('hydration')) {
      let ht = sM + 90;
      while (ht < eM) {
        items.push({ t: 'hyd', m: ht, name: 'Hydration' });
        ht += 90;
      }
    }
    
    items.sort((a, b) => a.m - b.m);
    
    // Filter out items too close together
    const filtered = [];
    let lastM = -10;
    items.forEach(i => {
      if (i.m - lastM >= 5) {
        filtered.push(i);
        lastM = i.m;
      }
    });

    return filtered;
  }, [data.startTime, data.endTime, data.breakInterval, data.notifications]);

  const fmtTime = (m) => {
    const h = Math.floor(m / 60);
    const mi = m % 60;
    const ap = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(mi).padStart(2, '0')} ${ap}`;
  };

  return (
    <div className="step-panel active">
      <div className="step-eye">
        <div className="step-pill">Step 3 of 4</div>
        <div className="step-tag">Fully adjustable later</div>
      </div>
      <h1 className="step-title">Build your schedule.</h1>
      <p className="step-sub">Set when and how often MicroMove nudges you. We respect your deep-work time and auto-pause during meetings.</p>
      
      <div className="s3-layout">
        <div>
          <div className="form-grp">
            <label className="form-lbl">Break Frequency (minutes)</label>
            <div className="role-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
              {intervals.map(i => (
                <div 
                  key={i.val} 
                  className={`sc-card ${data.breakInterval === i.val ? 'sel' : ''}`}
                  onClick={() => onChange({ breakInterval: i.val })}
                  style={{ padding: '15px 5px' }}
                >
                  <div className="sc-val">{i.label}</div>
                  <div className="sc-lbl" style={{ fontSize: '0.6rem' }}>{i.sub}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="form-grp">
            <label className="form-lbl">Work Days</label>
            <div className="screen-row">
              {days.map(d => (
                <div 
                  key={d} 
                  className={`sc-card ${data.workDays.includes(d) ? 'sel' : ''}`}
                  onClick={() => toggleDay(d)}
                >
                  <div className="mt-name">{d}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="form-grp">
            <label className="form-lbl">Work Hours</label>
            <div className="screen-row">
              <div className="form-inp" style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                <span className="sc-lbl">Start</span>
                <input 
                  type="time" 
                  value={data.startTime} 
                  onChange={(e) => onChange({ startTime: e.target.value })}
                  style={{ background: 'none', border: 'none', color: 'inherit', fontSize: '1.2rem', fontWeight: 800 }}
                />
              </div>
              <div className="form-inp" style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                <span className="sc-lbl">End</span>
                <input 
                  type="time" 
                  value={data.endTime} 
                  onChange={(e) => onChange({ endTime: e.target.value })}
                  style={{ background: 'none', border: 'none', color: 'inherit', fontSize: '1.2rem', fontWeight: 800 }}
                />
              </div>
            </div>
          </div>

          <div className="form-grp">
            <label className="form-lbl">Nudges & Reminders</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {notificationTypes.map(n => (
                <div 
                  key={n.id} 
                  className={`role-card ${data.notifications.includes(n.id) ? 'sel' : ''}`}
                  onClick={() => !n.disabled && toggleNotif(n.id)}
                  style={{ padding: '12px 18px', opacity: n.disabled ? 0.7 : 1 }}
                >
                  <span style={{ fontSize: '1.4rem' }}>{n.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div className="rl">{n.name}</div>
                    <div className="rs">{n.sub}</div>
                  </div>
                  <div className={`status-dot ${data.notifications.includes(n.id) ? 'sd-active' : 'sd-inactive'}`} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bmap-card">
          <div className="aside-title">Today's Preview</div>
          <div className="prog-lbl" style={{ marginBottom: '16px' }}>Updates live as you adjust</div>
          
          <div className="leaderboard-list">
            {timeline.slice(0, 8).map((item, idx) => (
              <div key={idx} className="lb-item" style={{ padding: '8px 4px', border: 'none' }}>
                <div 
                  className="mt-avatar" 
                  style={{ 
                    width: '32px', height: '32px', fontSize: '0.9rem',
                    background: item.t === 'ex' ? 'var(--accent)' : item.t === 'pos' ? 'var(--accent2)' : 'var(--accent6)'
                  }}
                >
                  {item.t === 'ex' ? '🏃' : item.t === 'pos' ? '🪑' : '💧'}
                </div>
                <div className="lb-info">
                  <div className="lb-name" style={{ fontSize: '0.8rem' }}>{item.name}</div>
                  <div className="lb-dept" style={{ fontSize: '0.65rem' }}>{fmtTime(item.m)}</div>
                </div>
              </div>
            ))}
            {timeline.length > 8 && (
                <div className="rs" style={{ textAlign: 'center', padding: '8px' }}>+ {timeline.length - 8} more scheduled nudges</div>
            )}
          </div>

          <div className="plan-stats" style={{ marginTop: '20px', gridTemplateColumns: '1fr 1fr' }}>
            <div className="plan-stat">
              <div className="plan-stat-val" style={{ fontSize: '1.1rem', color: 'var(--accent)' }}>{timeline.filter(i => i.t === 'ex').length}</div>
              <div className="plan-stat-lbl">Breaks</div>
            </div>
            <div className="plan-stat">
              <div className="plan-stat-val" style={{ fontSize: '1.1rem', color: 'var(--accent2)' }}>{Math.round(timeline.filter(i => i.t === 'ex').length * 1.5)}m</div>
              <div className="plan-stat-lbl">Movement</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
