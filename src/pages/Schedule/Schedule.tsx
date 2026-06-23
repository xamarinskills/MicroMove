import React, { useMemo } from 'react';
import { useScheduleSettings } from '../../hooks/useScheduleSettings';
import './Schedule.css';

export default function Schedule() {
  const { 
    local, 
    isDirty, 
    isLoading, 
    updateField, 
    updatePref, 
    save, 
    reset, 
    resetToDefaults,
    isSaving 
  } = useScheduleSettings();

  const previewDate = useMemo(() => {
    return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
  };

  const { previewItems, previewSummary, workHoursFormatted } = useMemo(() => {
    if (!local) return { previewItems: [], previewSummary: { ex: 0, hyd: 0, eye: 0, skipped: 0 }, workHoursFormatted: '0.0' };

    const startVal = local.work_start || '09:00';
    const endVal = local.work_end || '18:00';
    const [sh, sm] = startVal.split(':').map(Number);
    const [eh, em] = endVal.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const interval = Number(local.break_interval_min) || 45;

    const items: Array<{type: string, min: number, name: string, sub: string}> = [];

    if (local.notif_pos) items.push({ type: 'pos', min: startMin + 5, name: 'Posture Check', sub: 'Is your screen at eye level?' });
    if (local.notif_morn) items.push({ type: 'ex', min: startMin, name: 'Morning Warm-Up', sub: '3-min sequence · Neck + Back + Wrist' });

    const exerciseNames = ['Chin Tucks + Shoulder Rolls','Wrist Extensor Stretch','Seated Cat-Cow','Hip Flexor Lunge','Ankle Pumps + Calf Raises','Wall Angels','Glute Squeezes','4-7-8 Deep Breathing','Seated Twist','Neck Side Stretch'];
    const dndStart = 11 * 60, dndEnd = 12 * 60; // 11 AM - 12 PM meeting
    
    let ei = 0;
    let t = startMin + interval;
    while (t < endMin) {
      const isDND = t >= dndStart && t <= dndEnd;
      if (local.notif_ex) {
        items.push({
          type: isDND ? 'dnd' : 'ex',
          min: t,
          name: isDND ? 'Skipped — Meeting detected' : exerciseNames[ei % exerciseNames.length],
          sub: isDND ? 'DND / Calendar block 11:00–12:00' : 'Exercise break · ~90 sec'
        });
      }
      ei++;
      t += interval;
    }

    if (local.notif_hyd) {
      let ht = startMin + 90;
      while (ht < endMin) { items.push({ type: 'hyd', min: ht, name: 'Hydration Reminder', sub: 'Drink a full glass of water 💧' }); ht += 90; }
    }

    if (local.notif_eye) {
      let et = startMin + 30;
      while (et < endMin) { items.push({ type: 'eye', min: et, name: 'Eye Break · 20-20-20', sub: 'Look 20ft away for 20 seconds 👁️' }); et += 30; }
    }

    if (local.notif_pos) items.push({ type: 'pos', min: startMin + Math.floor((endMin - startMin) * 0.6), name: 'Posture Check', sub: 'Feet flat? Back supported?' });
    if (local.notif_eod) items.push({ type: 'eod', min: endMin, name: 'End-of-Day Summary', sub: 'Breaks completed · streak · pain score' });

    items.sort((a, b) => a.min - b.min);

    const filtered: typeof items = [];
    let lastMin = -99;
    items.forEach(item => {
      if (item.min - lastMin >= 5) {
        filtered.push(item);
        lastMin = item.min;
      }
    });

    const exCount = filtered.filter(i => i.type === 'ex').length;
    const hydCount = filtered.filter(i => i.type === 'hyd').length;
    const eyeCount = filtered.filter(i => i.type === 'eye').length;
    const skipped = filtered.filter(i => i.type === 'dnd').length;
    const workHours = ((endMin - startMin) / 60).toFixed(1);

    return {
      previewItems: filtered,
      previewSummary: { ex: exCount, hyd: hydCount, eye: eyeCount, skipped },
      workHoursFormatted: workHours
    };
  }, [local]);

  const { workZoneStyle, timelineDots, hourLabels } = useMemo(() => {
    if (!local) return { workZoneStyle: { left: '0%', width: '0%' }, timelineDots: [], hourLabels: [] };
    
    const startVal = local.work_start || '09:00';
    const endVal = local.work_end || '18:00';
    const [sh, sm] = startVal.split(':').map(Number);
    const [eh, em] = endVal.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    
    const dayStart = 7 * 60, dayEnd = 20 * 60, span = dayEnd - dayStart;

    const wLeft = Math.max(0, ((startMin - dayStart) / span) * 100);
    const wWidth = Math.min(100 - wLeft, ((endMin - startMin) / span) * 100);
    const workZoneStyle = { left: `${wLeft}%`, width: `${wWidth}%` };

    const interval = Number(local.break_interval_min) || 45;
    const dndStart = 11 * 60, dndEnd = 12 * 60;
    
    const dots: Array<{ pct: number, isDnd: boolean }> = [];
    let t = startMin + interval;
    while (t < endMin) {
      if (t >= dayStart && t <= dayEnd) {
        const pct = ((t - dayStart) / span) * 100;
        const isDnd = t >= dndStart && t <= dndEnd;
        dots.push({ pct, isDnd });
      }
      t += interval;
    }

    const labels: Array<{ pct: number, label: string }> = [];
    for (let h = 7; h <= 20; h += 2) {
      const pct = ((h * 60 - dayStart) / span) * 100;
      const label = h >= 12 ? (h === 12 ? '12p' : `${h - 12}p`) : `${h}a`;
      labels.push({ pct, label });
    }

    return { workZoneStyle, timelineDots: dots, hourLabels: labels };
  }, [local]);

  const formatTime = (totalMin: number) => {
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  const toggleDay = (day: string) => {
    if (!local) return;
    const active = local.preferences.active_days || [];
    if (active.includes(day)) {
      updatePref('active_days', active.filter((d: string) => d !== day));
    } else {
      updatePref('active_days', [...active, day]);
    }
  };

  if (isLoading || !local) return <div style={{ padding: '40px' }}>Loading settings...</div>;

  const totalReminders = previewItems.filter(i => i.type !== 'dnd').length;
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="sch-main">
      {/* Topbar */}
      <div className="sch-topbar">
        <div className="tb-left" />
        <div className="sch-topbar-right">
          <button className="sch-btn danger" onClick={resetToDefaults}>↺ Reset Defaults</button>
          <button className="sch-btn primary" onClick={save} disabled={!isDirty || isSaving}>
            {isSaving ? 'Saving...' : '✓ Save Schedule'}
          </button>
        </div>
      </div>

      <div className="sch-content">
        {/* LEFT COLUMN */}
        <div className="sch-left-col">
          {/* 1. WORK HOURS */}
          <div className="scard animate-stagger" style={{ animationDelay: '.05s' } as React.CSSProperties} onMouseMove={handleMouseMove}>
            <div className="scard-head">
              <div>
                <div className="scard-title"><span className="scard-icon">🕐</span> Work Hours</div>
                <div className="scard-sub">Notifications only fire within this window</div>
              </div>
            </div>
            <div className="scard-body">
              <div className="row-label">Active days</div>
              <div className="days-grid">
                {daysOfWeek.map(day => (
                  <button 
                    key={day}
                    className={`day-btn ${local.preferences.active_days.includes(day) ? 'active' : ''}`}
                    onClick={() => toggleDay(day)}
                  >
                    {day}<div className="day-dot"></div>
                  </button>
                ))}
              </div>

              <div className="row-label" style={{ marginTop: 20 }}>Start & end time</div>
              <div className="time-range">
                <div className="time-field">
                  <label>Work Starts</label>
                  <input 
                    type="time" 
                    value={local.work_start} 
                    onChange={e => updateField('work_start', e.target.value)} 
                  />
                </div>
                <div className="time-field">
                  <label>Work Ends</label>
                  <input 
                    type="time" 
                    value={local.work_end} 
                    onChange={e => updateField('work_end', e.target.value)} 
                  />
                </div>
              </div>

              <div className="row-label" style={{ marginTop: 20 }}>Visual timeline — today</div>
              <div className="timeline-wrap">
                <div className="timeline-bar">
                  <div className="timeline-work-zone" style={workZoneStyle}></div>
                  {timelineDots.map((dot, i) => (
                    <div 
                      key={i} 
                      className={`timeline-break-dot ${dot.isDnd ? 'dnd' : ''}`} 
                      style={{ left: `${dot.pct}%` }}
                    />
                  ))}
                </div>
                <div className="timeline-hour-labels" style={{ position: 'relative', height: '14px' }}>
                  {hourLabels.map((hl, i) => (
                    <span 
                      key={i} 
                      style={{ position: 'absolute', left: `${hl.pct}%`, transform: 'translateX(-50%)' }}
                    >
                      {hl.label}
                    </span>
                  ))}
                </div>
                <div className="timeline-legend">
                  <div className="legend-item"><div className="legend-dot" style={{ background: 'var(--accent)' }}></div> Break</div>
                  <div className="legend-item"><div className="legend-dot" style={{ background: 'rgba(241,169,53,.7)' }}></div> Skipped (DND)</div>
                  <div className="legend-item"><div className="legend-dot" style={{ background: 'rgba(200,241,53,.15)', border: '1px solid rgba(200,241,53,.3)' }}></div> Work window</div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. BREAK INTERVAL */}
          <div className="scard animate-stagger" style={{ animationDelay: '.1s' } as React.CSSProperties} onMouseMove={handleMouseMove}>
            <div className="scard-head">
              <div>
                <div className="scard-title"><span className="scard-icon">⏱️</span> Break Interval</div>
                <div className="scard-sub">How often MicroMove nudges you to move</div>
              </div>
            </div>
            <div className="scard-body">
              <div className="slider-val">{local.break_interval_min} <span className="slider-unit">minutes</span></div>
              <div className="slider-wrap">
                <div className="slider-labels"><span>20 min</span><span>90 min</span></div>
                <input 
                  type="range" 
                  min="20" 
                  max="90" 
                  value={local.break_interval_min} 
                  onChange={e => updateField('break_interval_min', Number(e.target.value))}
                  style={{ '--pct': `${((local.break_interval_min - 20) / (90 - 20)) * 100}%` } as any}
                />
              </div>

              <div className="row-label" style={{ marginTop: 20 }}>Quick presets</div>
              <div className="pill-row">
                {[20, 30, 45, 60, 90].map(min => {
                  const labels: Record<number, string> = { 20: 'Intense protection', 30: 'Recommended', 45: 'Default', 60: 'Light mode', 90: 'Minimal' };
                  return (
                    <button 
                      key={min} 
                      className={`pill ${local.break_interval_min === min ? 'active' : ''}`}
                      onClick={() => updateField('break_interval_min', min)}
                    >
                      Every {min} min<br/><small style={{ fontSize: '.62rem', color: 'var(--muted)' }}>{labels[min]}</small>
                    </button>
                  );
                })}
              </div>

              <div className="row-label" style={{ marginTop: 20 }}>Snooze options</div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Allow snoozing</div>
                  <div className="toggle-desc">Let yourself delay a break when in the middle of a thought</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.allow_snooze} onChange={e => updatePref('allow_snooze', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="snooze-row">
                <span style={{ fontSize: '.72rem', color: 'var(--muted)' }}>Snooze by:</span>
                {[5, 10, 15].map(min => (
                  <button 
                    key={min}
                    className={`snooze-chip ${local.preferences.snooze_min === min ? 'active' : ''}`}
                    onClick={() => updatePref('snooze_min', min)}
                  >
                    {min} min
                  </button>
                ))}
              </div>
              <div className="toggle-wrap" style={{ marginTop: 6 }}>
                <div className="toggle-left">
                  <div className="toggle-label">Max snoozes per break</div>
                  <div className="toggle-desc">After limit reached, the break fires anyway</div>
                </div>
                <div className="pill-row">
                  {[1, 2, 3, 99].map(num => (
                    <button 
                      key={num}
                      className={`pill ${local.preferences.snooze_max === num ? 'active' : ''}`}
                      onClick={() => updatePref('snooze_max', num)}
                    >
                      {num === 99 ? '∞' : `${num}×`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 3. NOTIFICATION TYPES */}
          <div className="scard animate-stagger" style={{ animationDelay: '.15s' } as React.CSSProperties} onMouseMove={handleMouseMove}>
            <div className="scard-head">
              <div>
                <div className="scard-title"><span className="scard-icon">🔔</span> Notification Types</div>
                <div className="scard-sub">Choose which reminders fire and how often</div>
              </div>
            </div>
            <div className="scard-body">
              <div className="notif-grid">
                <div className={`notif-card ${local.notif_ex ? 'enabled' : ''}`}>
                  <div className="notif-icon ni-green">🏃</div>
                  <div className="notif-body">
                    <div className="notif-name">Exercise Break</div>
                    <div className="notif-freq">Every <strong>{local.break_interval_min}</strong> min<span className="notif-freq-edit">· edit ↑</span></div>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={local.notif_ex} onChange={e => updateField('notif_ex', e.target.checked)} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
                
                <div className={`notif-card ${local.notif_pos ? 'enabled' : ''}`}>
                  <div className="notif-icon ni-teal">🪑</div>
                  <div className="notif-body">
                    <div className="notif-name">Posture Check</div>
                    <div className="notif-freq">2× per day (morning & afternoon)</div>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={local.notif_pos} onChange={e => updateField('notif_pos', e.target.checked)} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className={`notif-card ${local.notif_hyd ? 'enabled' : ''}`}>
                  <div className="notif-icon ni-blue">💧</div>
                  <div className="notif-body">
                    <div className="notif-name">Hydration Reminder</div>
                    <div className="notif-freq">Every 90 min</div>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={local.notif_hyd} onChange={e => updateField('notif_hyd', e.target.checked)} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className={`notif-card ${local.notif_eye ? 'enabled' : ''}`}>
                  <div className="notif-icon ni-blue">👁️</div>
                  <div className="notif-body">
                    <div className="notif-name">Eye Break (20-20-20)</div>
                    <div className="notif-freq">Every 30 min · 20 sec look-away</div>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={local.notif_eye} onChange={e => updateField('notif_eye', e.target.checked)} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className={`notif-card ${local.notif_eod ? 'enabled' : ''}`}>
                  <div className="notif-icon ni-orange">📊</div>
                  <div className="notif-body">
                    <div className="notif-name">End-of-Day Summary</div>
                    <div className="notif-freq">Daily at work end · streaks + stats</div>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={local.notif_eod} onChange={e => updateField('notif_eod', e.target.checked)} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className={`notif-card ${local.notif_morn ? 'enabled' : ''}`}>
                  <div className="notif-icon ni-green">☀️</div>
                  <div className="notif-body">
                    <div className="notif-name">Morning Warm-Up Prompt</div>
                    <div className="notif-freq">Daily at work start · 3-min sequence</div>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={local.notif_morn} onChange={e => updateField('notif_morn', e.target.checked)} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className={`notif-card ${local.notif_hrv ? 'enabled' : ''}`}>
                  <div className="notif-icon ni-pink">❤️</div>
                  <div className="notif-body">
                    <div className="notif-name">Weekly Pain Check-In</div>
                    <div className="notif-freq">Every Friday 4 PM · survey</div>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={local.notif_hrv} onChange={e => updateField('notif_hrv', e.target.checked)} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* 4. DO NOT DISTURB */}
          <div className="scard animate-stagger" style={{ animationDelay: '.2s' } as React.CSSProperties} onMouseMove={handleMouseMove}>
            <div className="scard-head">
              <div>
                <div className="scard-title"><span className="scard-icon">🔕</span> Do Not Disturb</div>
                <div className="scard-sub">Auto-pause breaks when you're busy</div>
              </div>
            </div>
            <div className="scard-body">
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Pause during calendar meetings</div>
                  <div className="toggle-desc">Syncs with Google Calendar / Outlook</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.dnd_calendar} onChange={e => updatePref('dnd_calendar', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Detect active typing</div>
                  <div className="toggle-desc">Delay notification if keyboard activity detected</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.dnd_typing} onChange={e => updatePref('dnd_typing', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Focus mode integration</div>
                  <div className="toggle-desc">Pause when Focus Mode is active</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.dnd_focus} onChange={e => updatePref('dnd_focus', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Manual DND block</div>
                  <div className="toggle-desc">Silence all notifications for a set period</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.dnd_manual} onChange={e => updatePref('dnd_manual', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="row-label" style={{ marginTop: 16 }}>Manual DND duration</div>
              <div className="pill-row">
                {[30, 60, 120, 999].map(num => (
                  <button 
                    key={num}
                    className={`pill ${local.preferences.dnd_duration === num ? 'active' : ''}`}
                    onClick={() => updatePref('dnd_duration', num)}
                  >
                    {num === 999 ? 'Until end of day' : `${num >= 60 ? num/60 + ' hour' + (num > 60 ? 's' : '') : num + ' min'}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 5. DISPLAY & SOUND */}
          <div className="scard animate-stagger" style={{ animationDelay: '.25s' } as React.CSSProperties} onMouseMove={handleMouseMove}>
            <div className="scard-head">
              <div>
                <div className="scard-title"><span className="scard-icon">🔊</span> Display & Sound</div>
                <div className="scard-sub">How reminders appear and sound</div>
              </div>
            </div>
            <div className="scard-body">
              <div className="row-label">Notification style</div>
              <div className="pill-row">
                <button className={`pill ${local.preferences.notif_style === 'widget' ? 'active' : ''}`} onClick={() => updatePref('notif_style', 'widget')}>🪟 Floating widget</button>
                <button className={`pill ${local.preferences.notif_style === 'popup' ? 'active' : ''}`} onClick={() => updatePref('notif_style', 'popup')}>🔔 System popup</button>
                <button className={`pill ${local.preferences.notif_style === 'pip' ? 'active' : ''}`} onClick={() => updatePref('notif_style', 'pip')}>🎞️ Picture-in-Picture</button>
                <button className={`pill ${local.preferences.notif_style === 'overlay' ? 'active' : ''}`} onClick={() => updatePref('notif_style', 'overlay')}>📺 Full overlay</button>
              </div>

              <div className="row-label" style={{ marginTop: 18 }}>Sound</div>
              <div className="sound-row">
                <button className={`sound-pill ${local.preferences.sound_mode === 'on' ? 'active' : ''}`} onClick={() => updatePref('sound_mode', 'on')}>🔊 On</button>
                <button className={`sound-pill ${local.preferences.sound_mode === 'vibrate' ? 'active' : ''}`} onClick={() => updatePref('sound_mode', 'vibrate')}>📳 Vibrate only</button>
                <button className={`sound-pill ${local.preferences.sound_mode === 'silent' ? 'active' : ''}`} onClick={() => updatePref('sound_mode', 'silent')}>🔇 Silent</button>
              </div>
              <div className="vol-slider-wrap" style={{ marginTop: 12 }}>
                <span className="vol-icon">🔈</span>
                <input 
                  type="range" 
                  min="0" max="100" 
                  value={local.preferences.volume} 
                  onChange={e => updatePref('volume', Number(e.target.value))}
                  style={{ '--pct': `${local.preferences.volume}%` } as any}
                />
                <span className="vol-icon">🔊</span>
              </div>

              <div className="row-label" style={{ marginTop: 18 }}>Sound theme</div>
              <div className="pill-row">
                <button className={`pill ${local.preferences.theme === 'chime' ? 'active' : ''}`} onClick={() => updatePref('theme', 'chime')}>🎵 Soft chime</button>
                <button className={`pill ${local.preferences.theme === 'nature' ? 'active' : ''}`} onClick={() => updatePref('theme', 'nature')}>🌊 Nature</button>
                <button className={`pill ${local.preferences.theme === 'ping' ? 'active' : ''}`} onClick={() => updatePref('theme', 'ping')}>⚡ Sharp ping</button>
                <button className={`pill ${local.preferences.theme === 'minimal' ? 'active' : ''}`} onClick={() => updatePref('theme', 'minimal')}>🎹 Minimal</button>
              </div>

              <div className="row-label" style={{ marginTop: 18 }}>Options</div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Voice coaching</div>
                  <div className="toggle-desc">"Inhale... hold... exhale"</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.voice} onChange={e => updatePref('voice', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Screen dimming</div>
                  <div className="toggle-desc">Gently blur screen for 20 sec</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.dimming} onChange={e => updatePref('dimming', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="toggle-wrap">
                <div className="toggle-left">
                  <div className="toggle-label">Show exercise preview</div>
                  <div className="toggle-desc">Display animated GIF thumbnail</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={local.preferences.preview} onChange={e => updatePref('preview', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN — LIVE PREVIEW */}
        <div className="preview-card animate-stagger" style={{ animationDelay: '.3s' } as React.CSSProperties} onMouseMove={handleMouseMove}>
          <div className="preview-head">
            <div className="preview-title">📋 Today's Schedule Preview</div>
            <div className="preview-badge">{totalReminders} reminders</div>
          </div>
          <div className="preview-body">
            <div className="preview-date">
              <div className="preview-date-dot"></div>
              <span>{previewDate} · Live preview</span>
            </div>
            
            <div className="sched-list">
              {previewItems.slice(0, 14).map((item, i) => {
                const typeColors: any = { ex: 'sdot ex', pos: 'sdot pos', hyd: 'sdot hyd', eye: 'sdot eye', eod: 'sdot eod', dnd: 'sdot dnd' };
                const typeLabels: any = { ex: 'Exercise', pos: 'Posture', hyd: 'Hydration', eye: 'Eye Break', eod: 'Summary', dnd: 'Skipped' };
                return (
                  <div key={i} className={`sched-item ${item.type === 'dnd' ? 'dnd-item' : ''}`}>
                    <div className="sched-dot-wrap">
                      <div className={typeColors[item.type] || 'sdot'}></div>
                    </div>
                    <div className="sched-body">
                      <div className="sched-time">{formatTime(item.min)}</div>
                      <div className="sched-name">{item.name}</div>
                      <div className="sched-type">{typeLabels[item.type] || ''} · {item.sub}</div>
                    </div>
                  </div>
                );
              })}
              {previewItems.length > 14 && (
                <div className="sched-item">
                  <div className="sched-dot-wrap"><div className="sdot dnd"></div></div>
                  <div className="sched-body">
                    <div className="sched-name" style={{ color: 'var(--muted)' }}>+ {previewItems.length - 14} more reminders…</div>
                  </div>
                </div>
              )}
            </div>

            <div className="preview-summary">
              <div className="ps-item"><div className="ps-val">{previewSummary.ex}</div><div className="ps-label">Exercise breaks</div></div>
              <div className="ps-item"><div className="ps-val">{previewSummary.eye}</div><div className="ps-label">Eye breaks</div></div>
              <div className="ps-item"><div className="ps-val">{previewSummary.hyd}</div><div className="ps-label">Hydration pings</div></div>
              <div className="ps-item"><div className="ps-val">{workHoursFormatted}h</div><div className="ps-label">Work window</div></div>
            </div>
          </div>
        </div>
      </div>

      {/* SAVE BAR */}
      <div className={`save-bar ${isDirty ? 'visible' : ''}`}>
        <div className="save-bar-info">
          <div className="save-bar-dot"></div>
          Unsaved changes
        </div>
        <div className="save-bar-actions">
          <button className="sch-btn" onClick={reset}>Discard</button>
          <button className="sch-btn primary" onClick={save} disabled={isSaving}>✓ Save Changes</button>
        </div>
      </div>
    </div>
  );
}
