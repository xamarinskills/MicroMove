import React, { useMemo } from 'react';
import { EXERCISE_NAMES } from '../scheduleData';

export default function SchedulePreview({ settings }) {
  const { startTime, endTime, intervalMin, notifs } = settings;

  const schedule = useMemo(() => {
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const items = [];

    // Morning posture
    if (notifs.pos) items.push({ type: 'pos', min: startMin + 5, name: 'Posture Check', sub: 'Is your screen at eye level?' });
    // Morning warmup
    if (notifs.morn) items.push({ type: 'ex', min: startMin, name: 'Morning Warm-Up', sub: '3-min sequence · Neck + Back + Wrist' });

    // Exercises
    const dndStart = 11 * 60;
    const dndEnd = 12 * 60;
    let ei = 0;
    let t = startMin + intervalMin;
    while (t < endMin) {
      const isDND = t >= dndStart && t <= dndEnd;
      if (notifs.ex) {
        items.push({ 
          type: isDND ? 'dnd' : 'ex', 
          min: t, 
          name: isDND ? 'Skipped — Meeting detected' : EXERCISE_NAMES[ei % EXERCISE_NAMES.length], 
          sub: isDND ? 'DND / Calendar block 11:00–12:00' : 'Exercise break · ~90 sec' 
        });
      }
      ei++;
      t += intervalMin;
    }

    // Hydration
    if (notifs.hyd) {
      let ht = startMin + 90;
      while (ht < endMin) { 
        items.push({ type: 'hyd', min: ht, name: 'Hydration Reminder', sub: 'Drink a full glass of water 💧' }); 
        ht += 90; 
      }
    }

    // Eye breaks
    if (notifs.eye) {
      let et = startMin + 30;
      while (et < endMin) { 
        items.push({ type: 'eye', min: et, name: 'Eye Break · 20-20-20', sub: 'Look 20ft away for 20 seconds 👁️' }); 
        et += 30; 
      }
    }

    // Afternoon posture
    if (notifs.pos) items.push({ type: 'pos', min: startMin + Math.floor((endMin - startMin) * 0.6), name: 'Posture Check', sub: 'Feet flat? Back supported?' });

    // EOD
    if (notifs.eod) items.push({ type: 'eod', min: endMin, name: 'End-of-Day Summary', sub: 'Breaks completed · streak · pain score' });

    return items
      .sort((a, b) => a.min - b.min)
      .filter((item, idx, self) => idx === 0 || item.min - self[idx-1].min >= 5);
  }, [startTime, endTime, intervalMin, notifs]);

  const summary = useMemo(() => {
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const hours = ((eh * 60 + em - (sh * 60 + sm)) / 60).toFixed(1);

    return {
      ex: schedule.filter(i => i.type === 'ex').length,
      eye: schedule.filter(i => i.type === 'eye').length,
      hyd: schedule.filter(i => i.type === 'hyd').length,
      hours
    };
  }, [schedule, startTime, endTime]);

  const formatTime = (totalMin) => {
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  const now = new Date();
  const dateStr = `${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · Live preview`;

  return (
    <div className="preview-card">
      <div className="preview-head">
        <div className="preview-title">📋 Today's Schedule Preview</div>
        <div className="preview-badge">{schedule.filter(i => i.type !== 'dnd').length} reminders</div>
      </div>
      <div className="preview-body">
        <div className="preview-date">
          <div className="preview-date-dot"></div>
          <span>{dateStr}</span>
        </div>
        
        <div className="sched-list">
          {schedule.slice(0, 12).map((item, idx) => (
            <div key={`${item.type}-${item.min}-${idx}`} className={`sched-item ${item.type === 'dnd' ? 'dnd-item' : ''}`}>
              <div className="sdot-wrap"><div className={`sdot ${item.type}`}></div></div>
              <div className="sched-body">
                <div className="sched-time">{formatTime(item.min)}</div>
                <div className="sched-name">{item.name}</div>
                <div className="sched-type">{item.sub}</div>
              </div>
            </div>
          ))}
          {schedule.length > 12 && (
            <div className="sched-item">
              <div className="sdot-wrap"><div className="sdot dnd"></div></div>
              <div className="sched-body">
                <div className="sched-name" style={{ color: 'var(--muted)' }}>+ {schedule.length - 12} more reminders…</div>
              </div>
            </div>
          )}
        </div>

        <div className="preview-summary">
          <div className="ps-item"><div className="ps-val">{summary.ex}</div><div className="ps-label">Exercise breaks</div></div>
          <div className="ps-item"><div className="ps-val">{summary.eye}</div><div className="ps-label">Eye breaks</div></div>
          <div className="ps-item"><div className="ps-val">{summary.hyd}</div><div className="ps-label">Hydration pings</div></div>
          <div className="ps-item"><div className="ps-val">{summary.hours}h</div><div className="ps-label">Work window</div></div>
        </div>
      </div>
    </div>
  );
}
