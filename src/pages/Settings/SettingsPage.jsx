import React, { useState, useEffect } from 'react';
import AppSidebar from '../../components/shared/AppSidebar';
import Cursor from '../../components/Cursor';
import './Settings.css';

/* ── Shared UI Components ── */

const SettingCard = ({ icon, title, subtitle, iconBg, children, className = '' }) => (
  <div className={`scard ${className}`} style={{ marginBottom: '16px' }}>
    <div className="scard-head">
      <div className="scard-ico" style={{ background: iconBg }}>{icon}</div>
      <div>
        <div className="scard-t">{title}</div>
        <div className="scard-s">{subtitle}</div>
      </div>
    </div>
    <div className="scard-body">
      {children}
    </div>
  </div>
);

const SettingRow = ({ title, subtitle, children }) => (
  <div className="srow">
    <div className="srow-l">
      <div className="srow-title">{title}</div>
      <div className="srow-sub">{subtitle}</div>
    </div>
    <div className="srow-r">
      {children}
    </div>
  </div>
);

const ToggleSwitch = ({ checked, onChange, colorClass = '', disabled = false }) => (
  <label className={`tog ${colorClass}`}>
    <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} />
    <span className="tog-sl"></span>
  </label>
);

const SectionHeader = ({ id, label, title, subtitle }) => (
  <>
    <div className="sec-eye">
      <div className="sec-pill">{id}</div>
      <div className="sec-badge">{label}</div>
    </div>
    <h1 className="sec-title">{title}</h1>
    <p className="sec-sub">{subtitle}</p>
  </>
);

/* ── Section Components ── */

const ProfileSection = ({ markDirty, showToast }) => {
  const [firstName, setFirstName] = useState('Alex');
  const [lastName, setLastName] = useState('Kim');
  const [displayName, setDisplayName] = useState('Alex Kim');
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'AK';

  const handleNameChange = (e, type) => {
    markDirty();
    const val = e.target.value;
    if (type === 'first') setFirstName(val);
    if (type === 'last') setLastName(val);
  };

  useEffect(() => {
    setDisplayName(`${firstName} ${lastName}`);
  }, [firstName, lastName]);

  return (
    <section className="settings-section active">
      <SectionHeader id="Profile" label="Account & personal info" title="Profile & Account" subtitle="Manage your personal information, plan, and account preferences." />

      <SettingCard icon="👤" title="Your Profile" subtitle="Displayed in leaderboards and team views" iconBg="rgba(200,241,53,.1)">
        <div className="avatar-section">
          <div className="avatar-big" onClick={() => showToast('Photo upload coming soon')}>
            {initials}
            <div className="avatar-overlay">📷 Change</div>
          </div>
          <div className="avatar-info">
            <div className="avatar-name">{displayName}</div>
            <div className="avatar-sub">Software Engineer · Pro Plan</div>
            <div className="avatar-btns">
              <button className="btn-sm-settings" onClick={() => showToast('Opening file picker…')}>📷 Upload Photo</button>
              <button className="btn-sm-settings" onClick={() => showToast('Avatar removed')}>Remove</button>
            </div>
          </div>
        </div>
        <div className="form-row">
          <div className="form-grp">
            <label className="form-lbl">First Name</label>
            <input className="form-inp" type="text" value={firstName} onChange={(e) => handleNameChange(e, 'first')} />
          </div>
          <div className="form-grp">
            <label className="form-lbl">Last Name</label>
            <input className="form-inp" type="text" value={lastName} onChange={(e) => handleNameChange(e, 'last')} />
          </div>
        </div>
        <div className="form-grp">
          <label className="form-lbl">Display Name (shown in leaderboards)</label>
          <input className="form-inp" type="text" value={displayName} onChange={(e) => { setDisplayName(e.target.value); markDirty(); }} />
        </div>
        <div className="form-row">
          <div className="form-grp">
            <label className="form-lbl">Role / Job Title</label>
            <select className="form-sel" onChange={markDirty} defaultValue="Software Engineer">
              <option>Software Engineer</option>
              <option>Designer</option>
              <option>Manager / Lead</option>
              <option>Remote Worker</option>
              <option>Student</option>
              <option>Other</option>
            </select>
          </div>
          <div className="form-grp">
            <label className="form-lbl">Department</label>
            <input className="form-inp" type="text" defaultValue="Engineering" onChange={markDirty} />
          </div>
        </div>
      </SettingCard>

      <SettingCard icon="✉️" title="Contact Information" subtitle="Your email address and account login" iconBg="rgba(53,140,241,.1)">
        <div className="form-grp">
          <label className="form-lbl">Email Address</label>
          <input className="form-inp" type="email" defaultValue="alex.kim@company.com" onChange={markDirty} />
          <div className="form-hint">A verification email will be sent if you change this.</div>
        </div>
        <div className="form-grp">
          <label className="form-lbl">Phone Number (optional — for SMS breaks)</label>
          <input className="form-inp" type="tel" placeholder="+1 (555) 000-0000" onChange={markDirty} />
        </div>
        <div className="form-grp">
          <label className="form-lbl">Timezone</label>
          <select className="form-sel" onChange={markDirty} defaultValue="UTC-05:00 Eastern Time (ET)">
            <option>UTC-05:00 Eastern Time (ET)</option>
            <option>UTC-06:00 Central Time (CT)</option>
            <option>UTC-07:00 Mountain Time (MT)</option>
            <option>UTC-08:00 Pacific Time (PT)</option>
            <option>UTC+00:00 GMT / London</option>
            <option>UTC+01:00 Central European Time</option>
            <option>UTC+05:30 India Standard Time</option>
            <option>UTC+08:00 China Standard Time</option>
            <option>UTC+09:00 Japan Standard Time</option>
          </select>
        </div>
      </SettingCard>

      <div className="plan-card">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '5px' }}>
            <span className="plan-badge">PRO ✦</span>
            <span className="plan-name">MicroMove Pro</span>
          </div>
          <div className="plan-sub">Renews Mar 31, 2026 · $9.99/month</div>
          <div className="plan-features">
            <div className="plan-feat">Unlimited breaks</div>
            <div className="plan-feat">50+ exercises</div>
            <div className="plan-feat">Pain tracking</div>
            <div className="plan-feat">Health score</div>
            <div className="plan-feat">Badge system</div>
            <div className="plan-feat">Calendar sync</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
          <button className="btn-sm-settings pri" onClick={() => showToast('Opening billing portal…')}>Manage Plan</button>
          <button className="btn-sm-settings" onClick={() => showToast('Opening invoice…')}>View Invoice</button>
        </div>
      </div>
    </section>
  );
};

const NotificationsSection = ({ markDirty }) => {
  const [snoozeLimit, setSnoozeLimit] = useState(2);
  const [quietHours, setQuietHours] = useState(true);

  return (
    <section className="settings-section active">
      <SectionHeader id="Notifications" label="Reminders & alerts" title="Notifications" subtitle="Control exactly when and how MicroMove reminds you to move. Every notification type can be fine-tuned independently." />

      <SettingCard icon="🏃" title="Exercise Break Reminders" subtitle="Core feature — your main movement nudges" iconBg="rgba(200,241,53,.1)">
        <SettingRow title="Enable exercise break notifications" subtitle="The core MicroMove feature — cannot be fully disabled">
          <ToggleSwitch checked={true} disabled={true} onChange={() => { }} />
        </SettingRow>
        <SettingRow title="Sound alerts" subtitle="Play a short chime when a break is due">
          <ToggleSwitch checked={true} onChange={markDirty} />
        </SettingRow>
        <SettingRow title="Desktop banner notification" subtitle="Show a system notification pop-up on your screen">
          <ToggleSwitch checked={true} onChange={markDirty} />
        </SettingRow>
        <SettingRow title="Floating widget reminder" subtitle="Persistent floating ball that pulses when a break is due">
          <ToggleSwitch checked={false} onChange={markDirty} />
        </SettingRow>
        <SettingRow title="Snooze limit" subtitle="Maximum number of times you can snooze per break">
          <div className="slider-wrap" style={{ width: '120px' }}>
            <input type="range" min="0" max="5" value={snoozeLimit} onChange={(e) => { setSnoozeLimit(e.target.value); markDirty(); }} />
            <span className="slider-val">{snoozeLimit}×</span>
          </div>
        </SettingRow>
        <SettingRow title="Snooze duration" subtitle="How long each snooze delays the break reminder">
          <select className="form-sel" style={{ width: '130px' }} onChange={markDirty} defaultValue="10 minutes">
            <option>5 minutes</option>
            <option>10 minutes</option>
            <option>15 minutes</option>
            <option>20 minutes</option>
          </select>
        </SettingRow>
      </SettingCard>

      <SettingCard icon="🔔" title="Additional Reminder Types" subtitle="Supplementary wellness nudges throughout your day" iconBg="rgba(53,241,200,.1)">
        <SettingRow title="🪑 Posture Check" subtitle="Quick text reminder to check your sitting position · 2× per day">
          <ToggleSwitch checked={true} onChange={markDirty} colorClass="blue" />
        </SettingRow>
        <SettingRow title="💧 Hydration Reminder" subtitle="Prompted to drink water at your set interval">
          <ToggleSwitch checked={true} onChange={markDirty} colorClass="blue" />
        </SettingRow>
        <SettingRow title="👁️ Eye Break 20-20-20" subtitle="Look 20 ft away for 20 sec every 30 min — protects ciliary muscles">
          <ToggleSwitch checked={true} onChange={markDirty} colorClass="blue" />
        </SettingRow>
        <SettingRow title="📊 End-of-Day Summary" subtitle="Daily recap of breaks completed, pain score, and streak update">
          <ToggleSwitch checked={false} onChange={markDirty} />
        </SettingRow>
        <SettingRow title="🔥 Streak Risk Alert" subtitle="Warning if you're about to lose your streak (2 hrs left in work day)">
          <ToggleSwitch checked={true} onChange={markDirty} />
        </SettingRow>
        <SettingRow title="🏅 Badge Unlock Notifications" subtitle="Animated celebration when you earn a new badge">
          <ToggleSwitch checked={true} onChange={markDirty} />
        </SettingRow>
      </SettingCard>

      <SettingCard icon="🌙" title="Quiet Hours & Do Not Disturb" subtitle="Silence all reminders during focus time or out-of-hours" iconBg="rgba(140,53,241,.1)">
        <SettingRow title="Enable quiet hours" subtitle="Pause all notifications between the specified times">
          <ToggleSwitch checked={quietHours} onChange={(e) => { setQuietHours(e.target.checked); markDirty(); }} colorClass="pink" />
        </SettingRow>
        <div style={{ paddingTop: '12px', opacity: quietHours ? 1 : 0.4, pointerEvents: quietHours ? 'auto' : 'none', transition: 'opacity .2s' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <div className="form-grp" style={{ marginBottom: 0 }}>
              <label className="form-lbl">Quiet from</label>
              <input type="time" defaultValue="18:00" className="form-inp" onChange={markDirty} />
            </div>
            <div className="form-grp" style={{ marginBottom: 0 }}>
              <label className="form-lbl">Quiet until</label>
              <input type="time" defaultValue="09:00" className="form-inp" onChange={markDirty} />
            </div>
          </div>
          <div className="srow" style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
            <div className="srow-l">
              <div className="srow-title">Auto-pause during calendar meetings</div>
              <div className="srow-sub">Synced with Google Calendar — skips breaks when busy</div>
            </div>
            <ToggleSwitch checked={true} onChange={markDirty} />
          </div>
          <SettingRow title="Pause on weekends" subtitle="No notifications on Saturday and Sunday">
            <ToggleSwitch checked={true} onChange={markDirty} />
          </SettingRow>
        </div>
      </SettingCard>
    </section>
  );
};

const ScheduleSection = ({ markDirty }) => {
  const [interval, setInterval] = useState('45 min');
  const [duration, setDuration] = useState(90);
  const [target, setTarget] = useState(9);
  const [waterGoal, setWaterGoal] = useState(8);
  const [activeDays, setActiveDays] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);

  const toggleDay = (d) => {
    markDirty();
    setActiveDays(prev => prev.includes(d) ? prev.filter(day => day !== d) : [...prev, d]);
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Schedule" label="Timing & frequency" title="Schedule & Breaks" subtitle="Fine-tune when your breaks happen, how long your work window is, and how many you aim for per day." />

      <SettingCard icon="⏱️" title="Break Frequency" subtitle="How often MicroMove reminds you to move" iconBg="rgba(200,241,53,.1)">
        <label className="form-lbl">Break Interval</label>
        <div className="pill-sel" style={{ marginBottom: '14px' }}>
          {['20 min', '30 min', '45 min', '60 min', '90 min'].map(p => (
            <button key={p} className={`psel ${interval === p ? 'active' : ''}`} onClick={() => { setInterval(p); markDirty(); }}>{p}</button>
          ))}
        </div>
        <SettingRow title="Break duration" subtitle="How long each exercise break should last">
          <div className="slider-wrap" style={{ width: '160px' }}>
            <input type="range" min="30" max="180" step="15" value={duration} onChange={(e) => { setDuration(e.target.value); markDirty(); }} />
            <span className="slider-val">{duration}s</span>
          </div>
        </SettingRow>
        <SettingRow title="Daily break target" subtitle="Your personal goal for breaks per workday">
          <div className="slider-wrap" style={{ width: '160px' }}>
            <input type="range" min="3" max="20" value={target} onChange={(e) => { setTarget(e.target.value); markDirty(); }} />
            <span className="slider-val">{target}</span>
          </div>
        </SettingRow>
      </SettingCard>

      <SettingCard icon="🗓️" title="Work Hours & Days" subtitle="Only send reminders within your active work window" iconBg="rgba(53,241,200,.1)">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
          <div className="form-grp" style={{ marginBottom: 0 }}><label className="form-lbl">Work starts</label><input type="time" defaultValue="09:00" className="form-inp" onChange={markDirty} /></div>
          <div className="form-grp" style={{ marginBottom: 0 }}><label className="form-lbl">Work ends</label><input type="time" defaultValue="18:00" className="form-inp" onChange={markDirty} /></div>
        </div>
        <label className="form-lbl" style={{ marginBottom: '10px' }}>Active work days</label>
        <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <button key={day} className={`psel ${activeDays.includes(day) ? 'active' : ''}`} onClick={() => toggleDay(day)}>{day}</button>
          ))}
        </div>
      </SettingCard>

      <SettingCard icon="💧" title="Hydration Schedule" subtitle="How often to remind you to drink water" iconBg="rgba(241,169,53,.1)">
        <SettingRow title="Hydration interval" subtitle="How often you're reminded to drink water during work hours">
          <select className="form-sel" style={{ width: '130px' }} onChange={markDirty} defaultValue="90 min">
            <option>60 min</option>
            <option>90 min</option>
            <option>120 min</option>
          </select>
        </SettingRow>
        <SettingRow title="Daily water goal" subtitle="Track toward your personal hydration target">
          <div className="slider-wrap" style={{ width: '160px' }}>
            <input type="range" min="4" max="12" value={waterGoal} onChange={(e) => { setWaterGoal(e.target.value); markDirty(); }} />
            <span className="slider-val">{waterGoal}×</span>
          </div>
        </SettingRow>
      </SettingCard>
    </section>
  );
};

const ExercisesSection = ({ markDirty }) => {
  const [cats, setCats] = useState(['Neck & Shoulders', 'Wrists & Hands', 'Full Body Reset']);
  const [diff, setDiff] = useState(['Beginner', 'Intermediate']);
  const [pos, setPos] = useState(['Seated', 'Both']);
  const [pains, setPains] = useState(['Tech Neck']);

  const toggleArr = (item, setFn) => {
    markDirty();
    setFn(prev => prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]);
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Exercises" label="Movement preferences" title="Exercise Preferences" subtitle="Personalise which exercises MicroMove serves you — by category, difficulty, position, and your pain areas." />

      <SettingCard icon="🎯" title="Preferred Exercise Categories" subtitle="MicroMove will prioritise these categories in your break rotation" iconBg="rgba(241,53,140,.1)">
        <div className="pill-sel">
          {[
            { id: 'Neck & Shoulders', label: '🦒 Neck & Shoulders' },
            { id: 'Back & Core', label: '🔵 Back & Core' },
            { id: 'Wrists & Hands', label: '✋ Wrists & Hands' },
            { id: 'Hips & Glutes', label: '🦵 Hips & Glutes' },
            { id: 'Legs & Circulation', label: '🦶 Legs & Circulation' },
            { id: 'Full Body Reset', label: '🌟 Full Body Reset' }
          ].map(c => (
            <button key={c.id} className={`psel ${cats.includes(c.id) ? 'active' : ''}`} onClick={() => toggleArr(c.id, setCats)}>{c.label}</button>
          ))}
        </div>
      </SettingCard>

      <SettingCard icon="⚡" title="Difficulty & Position" subtitle="Match exercises to your current situation and fitness level" iconBg="rgba(53,241,200,.1)">
        <div className="form-grp">
          <label className="form-lbl">Difficulty Level</label>
          <div className="pill-sel">
            {[
              { id: 'Beginner', label: '🌱 Beginner' },
              { id: 'Intermediate', label: '⚡ Intermediate' },
              { id: 'Advanced', label: '🔥 Advanced' }
            ].map(d => (
              <button key={d.id} className={`psel ${diff.includes(d.id) ? 'active' : ''}`} onClick={() => toggleArr(d.id, setDiff)}>{d.label}</button>
            ))}
          </div>
        </div>
        <div className="form-grp">
          <label className="form-lbl">Default Position</label>
          <div className="pill-sel">
            {[
              { id: 'Seated', label: '🪑 Seated' },
              { id: 'Standing', label: '🧍 Standing' },
              { id: 'Both', label: '🔀 Both' }
            ].map(p => (
              <button key={p.id} className={`psel ${pos.includes(p.id) ? 'active' : ''}`} onClick={() => toggleArr(p.id, setPos)}>{p.label}</button>
            ))}
          </div>
        </div>
        <SettingRow title="Randomise exercise order" subtitle="Shuffle exercises each break — prevents repetition boredom">
          <ToggleSwitch checked={true} onChange={markDirty} />
        </SettingRow>
        <SettingRow title="Audio coaching cues" subtitle="Voice guidance during exercises so you don't need to watch the screen">
          <ToggleSwitch checked={false} onChange={markDirty} />
        </SettingRow>
      </SettingCard>

      <SettingCard icon="😣" title="Pain Area Targeting" subtitle="Exercises for your active pain areas will be shown more often" iconBg="rgba(241,53,140,.1)">
        <div className="pill-sel">
          {['Tech Neck', 'Lower Back', 'Wrist / Carpal', 'Eye Strain', 'Hip Flexors', 'Shoulders'].map(p => {
            const isActive = pains.includes(p);
            return (
              <button
                key={p}
                className={`psel ${isActive ? 'active' : ''}`}
                style={isActive && p === 'Tech Neck' ? { borderColor: 'rgba(241,53,140,.3)', color: 'var(--accent3)', background: 'rgba(241,53,140,.06)' } : {}}
                onClick={() => toggleArr(p, setPains)}
              >
                {p === 'Tech Neck' ? '🦒 Tech Neck' : p === 'Lower Back' ? '🔥 Lower Back' : p === 'Wrist / Carpal' ? '🖱️ Wrist / Carpal' : p === 'Eye Strain' ? '👁️ Eye Strain' : p === 'Hip Flexors' ? '🦵 Hip Flexors' : '🧊 Shoulders'}
              </button>
            );
          })}
        </div>
        <div style={{ marginTop: '12px', padding: '10px 13px', background: 'rgba(200,241,53,.05)', border: '1px solid rgba(200,241,53,.14)', borderRadius: '10px', fontSize: '.75rem', color: 'var(--muted)', lineHeight: 1.6 }}>
          🎯 <strong style={{ color: 'var(--accent)' }}>{pains.length} active target{pains.length !== 1 ? 's' : ''}</strong> — exercises for Tech Neck will appear 40% more often in your break rotation.
        </div>
      </SettingCard>
    </section>
  );
};

const AppearanceSection = ({ markDirty, globalTheme, setGlobalTheme, globalAccent, setGlobalAccent, showToast }) => {
  const [fontSize, setFontSize] = useState(14);

  const swatches = [
    { color: '#C8F135', name: 'Lime (Default)', class: 'swatch-ac' },
    { color: '#35F1C8', name: 'Teal', class: 'swatch-a2' },
    { color: '#F1358C', name: 'Pink', class: 'swatch-a3' },
    { color: '#F1A935', name: 'Orange', class: 'swatch-a4' },
    { color: '#8C35F1', name: 'Purple', class: 'swatch-a5' },
    { color: '#358CF1', name: 'Blue', class: 'swatch-a6' }
  ];

  const handleSwatch = (color) => {
    setGlobalAccent(color);
    document.documentElement.style.setProperty('--accent', color);
    markDirty();
    showToast('Accent colour updated');
  };

  const handleTheme = (t) => {
    setGlobalTheme(t);
    markDirty();
    showToast(`Theme set to ${t} (preview only)`);
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Appearance" label="Visual preferences" title="Appearance" subtitle="Customise how MicroMove looks and feels — theme, accent colour, font size and layout density." />

      <SettingCard icon="🌙" title="Theme" subtitle="Choose between dark, light, or system-matched appearance" iconBg="rgba(200,241,53,.1)">
        <div className="theme-grid">
          <div className={`theme-card ${globalTheme === 'dark' ? 'active' : ''}`} onClick={() => handleTheme('dark')}>
            <div className="theme-check">✓</div>
            <div className="theme-preview tp-dark"><div className="tp-bar" style={{ background: 'var(--accent)' }}></div></div>
            <div className="theme-name">Dark</div>
            <div className="theme-sub">MicroMove default · Easy on eyes</div>
          </div>
          <div className={`theme-card ${globalTheme === 'light' ? 'active' : ''}`} onClick={() => handleTheme('light')}>
            <div className="theme-check">✓</div>
            <div className="theme-preview tp-light"><div className="tp-bar" style={{ background: '#07080D' }}></div></div>
            <div className="theme-name">Light</div>
            <div className="theme-sub">Bright environments · High contrast</div>
          </div>
          <div className={`theme-card ${globalTheme === 'auto' ? 'active' : ''}`} onClick={() => handleTheme('auto')}>
            <div className="theme-check">✓</div>
            <div className="theme-preview tp-auto"><div className="tp-bar" style={{ background: 'linear-gradient(90deg,var(--accent),#07080D)' }}></div></div>
            <div className="theme-name">System</div>
            <div className="theme-sub">Follows OS setting automatically</div>
          </div>
        </div>
      </SettingCard>

      <SettingCard icon="🎨" title="Accent Colour" subtitle="The main highlight colour used throughout the app" iconBg="rgba(200,241,53,.1)">
        <div className="srow-sub" style={{ marginBottom: '14px' }}>Select your preferred accent colour — affects buttons, progress bars, active states, and streaks.</div>
        <div className="swatch-row">
          {swatches.map(s => (
            <div
              key={s.color}
              className={`swatch ${s.class} ${globalAccent === s.color ? 'active' : ''}`}
              style={{ background: s.color, color: s.color }}
              title={s.name}
              onClick={() => handleSwatch(s.color)}
            />
          ))}
        </div>
      </SettingCard>

      <SettingCard icon="🔤" title="Text Size & Density" subtitle="Adjust for comfort and reading preference" iconBg="rgba(53,140,241,.1)">
        <SettingRow title="Font size" subtitle="Base size for all text in the app">
          <div className="slider-wrap" style={{ width: '180px' }}>
            <input type="range" min="12" max="20" value={fontSize} onChange={(e) => { setFontSize(e.target.value); markDirty(); }} />
            <span className="slider-val">{fontSize}px</span>
          </div>
        </SettingRow>
        <div className="font-size-preview">
          <div className="fsp-label">Preview</div>
          <div className="fsp-text" style={{ fontSize: `${fontSize}px` }}>Move More. Hurt Less. Work Better.</div>
        </div>
        <div style={{ marginTop: '14px' }}>
          <SettingRow title="Compact layout" subtitle="Reduce padding and spacing for more content on screen">
            <ToggleSwitch checked={false} onChange={markDirty} />
          </SettingRow>
          <SettingRow title="Animations & transitions" subtitle="Smooth page and component animations throughout the app">
            <ToggleSwitch checked={true} onChange={markDirty} />
          </SettingRow>
        </div>
      </SettingCard>
    </section>
  );
};

const AccessibilitySection = ({ markDirty }) => (
  <section className="settings-section active">
    <SectionHeader id="Accessibility" label="Inclusive design options" title="Accessibility" subtitle="MicroMove is designed to work for everyone. Adjust these settings to suit your needs." />

    <SettingCard icon="👁️" title="Visual" subtitle="Contrast, motion, and visual display options" iconBg="rgba(53,241,200,.1)">
      <SettingRow title="Reduce motion" subtitle="Disable parallax effects, blob animations, and complex transitions"><ToggleSwitch checked={false} onChange={markDirty} /></SettingRow>
      <SettingRow title="High contrast mode" subtitle="Increase border and text contrast for better legibility"><ToggleSwitch checked={false} onChange={markDirty} /></SettingRow>
      <SettingRow title="Colour-blind safe palette" subtitle="Replace colour-coded statuses with shape-based indicators"><ToggleSwitch checked={false} onChange={markDirty} /></SettingRow>
      <SettingRow title="Custom cursor" subtitle="Use MicroMove's branded cursor (lime dot + ring)"><ToggleSwitch checked={true} onChange={markDirty} /></SettingRow>
    </SettingCard>

    <SettingCard icon="🔊" title="Audio & Input" subtitle="Sound, voice, and keyboard preferences" iconBg="rgba(140,53,241,.1)">
      <SettingRow title="Audio coaching voice" subtitle="Spoken exercise instructions during breaks">
        <select className="form-sel" style={{ width: '160px' }} onChange={markDirty} defaultValue="Off">
          <option>Off</option>
          <option>Voice (EN-US)</option>
          <option>Voice (EN-GB)</option>
          <option>Voice (EN-AU)</option>
        </select>
      </SettingRow>
      <SettingRow title="Alert volume" subtitle="Volume of notification chimes and UI sounds">
        <div className="slider-wrap" style={{ width: '160px' }}>
          <input type="range" min="0" max="100" defaultValue="60" onChange={markDirty} />
          <span className="slider-val">60%</span>
        </div>
      </SettingRow>
      <SettingRow title="Keyboard shortcuts" subtitle="Enable global hotkeys (H=Home, 1–7 for pages, ⌘K for search)"><ToggleSwitch checked={true} onChange={markDirty} /></SettingRow>
      <SettingRow title="Screen reader support" subtitle="Enhanced ARIA labels and keyboard navigation for screen readers"><ToggleSwitch checked={false} onChange={markDirty} /></SettingRow>
    </SettingCard>
  </section>
);

const IntegrationsSection = ({ markDirty, showToast }) => {
  const [conns, setConns] = useState(['calendar']);

  const toggleConn = (id, name) => {
    markDirty();
    if (conns.includes(id)) {
      setConns(prev => prev.filter(c => c !== id));
      showToast('Disconnected');
    } else {
      setConns(prev => [...prev, id]);
      showToast(`Connecting ${name}…`);
    }
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Integrations" label="Connect your tools" title="Integrations" subtitle="Connect MicroMove to the apps you already use. Calendar sync, wearables, and communication tools." />

      <SettingCard icon="📅" title="Calendar & Communication" subtitle="Auto-pause during meetings, share streaks with your team" iconBg="rgba(241,169,53,.1)">
        <div className={`integ-card ${conns.includes('calendar') ? 'connected' : ''}`}>
          <div className="integ-ico">📅</div>
          <div style={{ flex: 1 }}>
            <div className="integ-name">Google Calendar</div>
            <div className={`integ-st ${conns.includes('calendar') ? 'ist-on' : 'ist-off'}`}>
              {conns.includes('calendar') ? '✓ Connected · alex.kim@gmail.com · Auto-pauses during events' : 'Not connected · Auto-pauses during events'}
            </div>
          </div>
          <button className={`conn-btn ${conns.includes('calendar') ? 'on' : ''}`} onClick={() => toggleConn('calendar', 'Google Calendar')}>
            {conns.includes('calendar') ? 'Disconnect' : 'Connect'}
          </button>
        </div>
        <div className={`integ-card ${conns.includes('teams') ? 'connected' : ''}`}>
          <div className="integ-ico">🗓️</div>
          <div style={{ flex: 1 }}>
            <div className="integ-name">Microsoft Outlook / Teams</div>
            <div className="integ-st ist-off">Not connected · Auto-pauses during Teams meetings</div>
          </div>
          <button className="conn-btn" onClick={() => toggleConn('teams', 'Outlook')}>Connect</button>
        </div>
        <div className={`integ-card ${conns.includes('slack') ? 'connected' : ''}`}>
          <div className="integ-ico">💬</div>
          <div style={{ flex: 1 }}>
            <div className="integ-name">Slack</div>
            <div className="integ-st ist-off">Not connected · Sets status to 🏃 during breaks</div>
          </div>
          <button className="conn-btn" onClick={() => toggleConn('slack', 'Slack')}>Connect</button>
        </div>
      </SettingCard>

      <SettingCard icon="⌚" title="Wearables & Health Apps" subtitle="Sync your movement data with fitness trackers" iconBg="rgba(53,241,200,.1)">
        {[
          { id: 'apple', icon: '⌚', name: 'Apple Watch / Health', sub: 'Haptic break alerts + step count sync' },
          { id: 'fitbit', icon: '🟢', name: 'Fitbit / WearOS', sub: 'Break reminders sent to your wrist' },
          { id: 'garmin', icon: '🏃', name: 'Garmin Connect', sub: 'Activity-aware break scheduling' }
        ].map(i => (
          <div key={i.id} className={`integ-card ${conns.includes(i.id) ? 'connected' : ''}`}>
            <div className="integ-ico">{i.icon}</div>
            <div style={{ flex: 1 }}>
              <div className="integ-name">{i.name}</div>
              <div className="integ-st ist-off">Not connected · {i.sub}</div>
            </div>
            <button className="conn-btn" onClick={() => toggleConn(i.id, i.name)}>Connect</button>
          </div>
        ))}
      </SettingCard>
    </section>
  );
};

const SecuritySection = ({ markDirty, showToast }) => {
  const [passStr, setPassStr] = useState({ w: '0', c: 'var(--muted)', t: 'Enter a new password to see its strength' });

  const checkPass = (val) => {
    markDirty();
    if (!val) { setPassStr({ w: '0', c: 'var(--muted)', t: 'Enter a new password to see its strength' }); return; }
    let score = 0;
    if (val.length >= 8) score++;
    if (val.length >= 12) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const levels = [
      { w: '20%', c: '#F1358C', t: 'Very weak — too short' },
      { w: '40%', c: '#F1A935', t: 'Weak — add numbers or symbols' },
      { w: '60%', c: '#F1A935', t: 'Fair — try mixing uppercase & symbols' },
      { w: '80%', c: '#35F1C8', t: 'Good — almost there' },
      { w: '100%', c: '#C8F135', t: 'Strong password ✓' },
    ];
    setPassStr(levels[Math.min(score, 4)]);
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Security" label="Password & authentication" title="Security" subtitle="Manage your password, two-factor authentication, and active sessions to keep your account safe." />

      <SettingCard icon="🔑" title="Password" subtitle="Last changed 45 days ago" iconBg="rgba(200,241,53,.1)">
        <div className="form-grp">
          <label className="form-lbl">Current Password</label>
          <input className="form-inp" type="password" placeholder="Enter current password" onChange={markDirty} />
        </div>
        <div className="form-row">
          <div className="form-grp">
            <label className="form-lbl">New Password</label>
            <input className="form-inp" type="password" placeholder="Min. 8 characters" onChange={e => checkPass(e.target.value)} />
          </div>
          <div className="form-grp">
            <label className="form-lbl">Confirm New Password</label>
            <input className="form-inp" type="password" placeholder="Repeat new password" onChange={markDirty} />
          </div>
        </div>
        <div style={{ height: '4px', background: 'rgba(255,255,255,.06)', borderRadius: '100px', overflow: 'hidden', marginBottom: '6px' }}>
          <div style={{ height: '100%', borderRadius: '100px', width: passStr.w, background: passStr.c, transition: 'width .4s, background .4s' }}></div>
        </div>
        <div style={{ fontSize: '.66rem', color: passStr.c }}>{passStr.t}</div>
      </SettingCard>

      <SettingCard icon="🔐" title="Two-Factor Authentication" subtitle="Add an extra layer of protection to your account" iconBg="rgba(53,241,200,.1)">
        <SettingRow title="Enable 2FA" subtitle="Use an authenticator app (Google Authenticator, Authy, etc.)">
          <ToggleSwitch checked={false} onChange={(e) => { markDirty(); showToast(e.target.checked ? 'Setting up 2FA…' : '2FA disabled'); }} />
        </SettingRow>
        <SettingRow title="SMS backup code" subtitle="Receive a one-time code via SMS if you lose your authenticator">
          <ToggleSwitch checked={false} onChange={markDirty} />
        </SettingRow>
      </SettingCard>

      <SettingCard icon="💻" title="Active Sessions" subtitle="Devices and browsers currently logged in to your account" iconBg="rgba(53,140,241,.1)">
        <div className="sec-item">
          <div className="sec-ico" style={{ background: 'rgba(200,241,53,.08)' }}>💻</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '.82rem', fontWeight: 500 }}>MacBook Pro · Chrome <span style={{ color: 'var(--accent)', fontSize: '.65rem', marginLeft: '5px' }}>● Current</span></div>
            <div style={{ fontSize: '.67rem', color: 'var(--muted)' }}>Boston, MA · Last active now</div>
          </div>
        </div>
        <div className="sec-item">
          <div className="sec-ico" style={{ background: 'rgba(53,140,241,.08)' }}>📱</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '.82rem', fontWeight: 500 }}>iPhone 15 Pro · Safari</div>
            <div style={{ fontSize: '.67rem', color: 'var(--muted)' }}>Boston, MA · Last active 2h ago</div>
          </div>
          <button className="btn-sm-settings danger" onClick={() => showToast('Session revoked')}>Revoke</button>
        </div>
        <button className="btn-sm-settings danger" style={{ marginTop: '12px' }} onClick={() => showToast('All other sessions signed out')}>Sign Out All Other Sessions</button>
      </SettingCard>
    </section>
  );
};

const PrivacySection = ({ markDirty, showToast, openConfirm }) => (
  <section className="settings-section active">
    <SectionHeader id="Privacy" label="Data & permissions" title="Privacy & Data" subtitle="Control what data MicroMove collects, how it's used, and what you share with your team." />

    <SettingCard icon="📊" title="Analytics & Tracking" subtitle="Help us improve MicroMove with anonymised usage data" iconBg="rgba(200,241,53,.1)">
      <SettingRow title="Usage analytics" subtitle="Share anonymised data on which features you use (no personal info)"><ToggleSwitch checked={true} onChange={markDirty} /></SettingRow>
      <SettingRow title="Crash reports" subtitle="Automatically send error reports to help us fix bugs faster"><ToggleSwitch checked={true} onChange={markDirty} /></SettingRow>
      <SettingRow title="Personalisation AI" subtitle="Allow MicroMove to learn your patterns and improve exercise recommendations"><ToggleSwitch checked={true} onChange={markDirty} /></SettingRow>
      <SettingRow title="Team visibility" subtitle="Show your name and streak on company leaderboard"><ToggleSwitch checked={true} onChange={markDirty} /></SettingRow>
    </SettingCard>

    <SettingCard icon="📦" title="Your Data" subtitle="Export, download, or manage your stored information" iconBg="rgba(53,241,200,.1)">
      <div className="data-item">
        <div className="di-ico">📥</div>
        <div style={{ flex: 1 }}><div className="di-name">Export All My Data</div><div className="di-sub">Download everything: breaks, pain data, badges, settings (JSON + CSV)</div></div>
        <button className="btn-sm-settings" onClick={() => showToast('Export started — check your email in ~5 minutes')}>Export</button>
      </div>
      <div className="data-item">
        <div className="di-ico">📊</div>
        <div style={{ flex: 1 }}><div className="di-name">Monthly Wellness Report (PDF)</div><div className="di-sub">March 2025 report — 267 breaks, pain −57%, health score 85</div></div>
        <button className="btn-sm-settings" onClick={() => showToast('Downloading report…')}>Download</button>
      </div>
      <div className="data-item">
        <div className="di-ico">🔐</div>
        <div style={{ flex: 1 }}><div className="di-name">Privacy Policy & Terms</div><div className="di-sub">Review what we collect, store, and never sell</div></div>
        <button className="btn-sm-settings" onClick={() => showToast('Opening privacy policy…')}>View</button>
      </div>
    </SettingCard>

    <div className="danger-card">
      <div className="danger-head">
        <div className="danger-ico">⚠️</div>
        <div className="danger-t">Danger Zone</div>
      </div>
      <div className="danger-s">These actions are permanent and cannot be undone. Please be certain before proceeding.</div>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button className="btn-sm-settings danger" onClick={() => openConfirm('reset', 'Reset All Progress', 'This will permanently delete your streaks, health scores, pain data, and badge progress. Your account and settings will remain intact.', 'Reset Progress')}>🗑️ Reset All Progress</button>
        <button className="btn-sm-settings danger" onClick={() => openConfirm('delete', 'Delete Account', 'Your entire account, all data, and all history will be permanently erased from our servers within 30 days. This cannot be reversed.', 'Delete My Account')}>💀 Delete Account</button>
      </div>
    </div>
  </section>
);

/* ── Main Component ── */

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState('profile');
  const [isDirty, setIsDirty] = useState(false);
  const [toast, setToast] = useState({ show: false, msg: '' });
  const [confirm, setConfirm] = useState({ show: false, action: null, title: '', sub: '', btn: '' });
  const [globalTheme, setGlobalTheme] = useState('dark');
  const [globalAccent, setGlobalAccent] = useState('#C8F135');

  const showToast = (msg) => {
    setToast({ show: true, msg });
    setTimeout(() => setToast({ show: false, msg: '' }), 2800);
  };

  const markDirty = () => setIsDirty(true);
  const saveSettings = () => { setIsDirty(false); showToast('✓ Settings saved successfully'); };
  const discardSettings = () => { setIsDirty(false); showToast('Changes discarded'); };

  const openConfirm = (action, title, sub, btn) => {
    setConfirm({ show: true, action, title, sub, btn });
  };
  const closeConfirm = () => setConfirm({ show: false, action: null, title: '', sub: '', btn: '' });
  const doConfirm = () => {
    const action = confirm.action;
    closeConfirm();
    if (action === 'reset') showToast('All progress has been reset');
    if (action === 'delete') showToast('Account deletion scheduled — check your email');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape') e.target.blur();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); saveSettings(); return; }
      if (e.key === 's' || e.key === 'S') { saveSettings(); return; }
      if (e.key === 'Escape') { discardSettings(); closeConfirm(); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navItems = [
    { sec: 'head', label: 'Preferences' },
    { id: 'profile', icon: '👤', label: 'Profile & Account' },
    { id: 'notifications', icon: '🔔', label: 'Notifications' },
    { id: 'schedule', icon: '📅', label: 'Schedule & Breaks' },
    { id: 'exercises', icon: '🏋️', label: 'Exercise Preferences' },
    { sec: 'div' },
    { sec: 'head', label: 'Personalisation' },
    { id: 'appearance', icon: '🎨', label: 'Appearance' },
    { id: 'accessibility', icon: '♿', label: 'Accessibility' },
    { sec: 'div' },
    { sec: 'head', label: 'System' },
    { id: 'integrations', icon: '🔗', label: 'Integrations' },
    { id: 'security', icon: '🔐', label: 'Security' },
    { id: 'privacy', icon: '🛡️', label: 'Privacy & Data', badge: '!' }
  ];

  return (
    <div className="settings-page-shell">
      <Cursor />
      {/* Fixed main AppSidebar on the far left */}
      <AppSidebar />

      {/* The entire right column — from AppSidebar's right edge to viewport right */}
      <div className="settings-wrapper">

        {/* Full-width topbar spanning settings-nav + content */}
        <div className="settings-topbar">
          <div className="tb-l">
            <div className="tb-crumb">
              <span className="tb-app">MicroMove</span>
              <span className="tb-sep">/</span>
              <span>⚙️</span>
              <span className="tb-pg">Settings</span>
            </div>
          </div>
          <div className="tb-r">
            <button className="tb-btn" onClick={() => showToast('Keyboard shortcuts: S=Save, Esc=Discard')}>
              <span>⌨️</span> <span className="kbd">S</span> to save
            </button>
            <button className="tb-btn" onClick={saveSettings} style={{ background: 'rgba(200,241,53,.08)', borderColor: 'rgba(200,241,53,.2)', color: 'var(--accent)' }}>
              ✓ Save Changes
            </button>
          </div>
        </div>

        {/* The row below the topbar: nav + content side by side */}
        <div className="settings-body-row">

          {/* Inner settings navigation sidebar */}
          <nav className="settings-nav">
            {navItems.map((n, i) => {
              if (n.sec === 'head') return <div key={i} className="sn-head">{n.label}</div>;
              if (n.sec === 'div') return <div key={i} className="sn-divider"></div>;
              return (
                <button
                  key={n.id}
                  className={`sn-item ${activeSection === n.id ? 'active' : ''}`}
                  onClick={() => setActiveSection(n.id)}
                >
                  <span className="sn-ico">{n.icon}</span>
                  <span className="sn-lbl">{n.label}</span>
                  {n.badge && <span className="sn-badge">{n.badge}</span>}
                </button>
              );
            })}
          </nav>

          {/* Main content area */}
          <div className="settings-main-area">
            <div className="settings-body">
              <div className="settings-content">
                {activeSection === 'profile' && <ProfileSection markDirty={markDirty} showToast={showToast} />}
                {activeSection === 'notifications' && <NotificationsSection markDirty={markDirty} />}
                {activeSection === 'schedule' && <ScheduleSection markDirty={markDirty} />}
                {activeSection === 'exercises' && <ExercisesSection markDirty={markDirty} />}
                {activeSection === 'appearance' && <AppearanceSection markDirty={markDirty} showToast={showToast} globalTheme={globalTheme} setGlobalTheme={setGlobalTheme} globalAccent={globalAccent} setGlobalAccent={setGlobalAccent} />}
                {activeSection === 'accessibility' && <AccessibilitySection markDirty={markDirty} />}
                {activeSection === 'integrations' && <IntegrationsSection markDirty={markDirty} showToast={showToast} />}
                {activeSection === 'security' && <SecuritySection markDirty={markDirty} showToast={showToast} />}
                {activeSection === 'privacy' && <PrivacySection markDirty={markDirty} showToast={showToast} openConfirm={openConfirm} />}
              </div>{/* settings-content */}
            </div>{/* settings-body */}
          </div>{/* settings-main-area */}
        </div>{/* settings-body-row */}
      </div>{/* settings-wrapper */}


      {/* Save Bar */}
      <div className={`save-bar ${isDirty ? 'show' : ''}`}>
        <div className="sb-info">
          <div className="sb-dot"></div>
          <span>You have unsaved changes</span>
        </div>
        <div className="sb-btns">
          <button className="discard-btn" onClick={discardSettings}>Discard</button>
          <button className="save-btn" onClick={saveSettings}>
            <span>✓</span> Save Changes
          </button>
        </div>
      </div>

      {/* Toast */}
      <div className={`settings-toast ${toast.show ? 'show' : ''}`}>
        <span className="ti">✓</span>
        <span>{toast.msg}</span>
      </div>

      {/* Confirm Modal */}
      <div className={`confirm-ov ${confirm.show ? 'open' : ''}`} onClick={(e) => { if (e.target.className.includes('confirm-ov')) closeConfirm(); }}>
        <div className="confirm-box">
          <div className="cb-ico">{confirm.action === 'delete' ? '💀' : '⚠️'}</div>
          <div className="cb-title">{confirm.title || 'Are you sure?'}</div>
          <div className="cb-sub">{confirm.sub || 'This action cannot be undone.'}</div>
          <div className="cb-btns">
            <button className="cb-cancel" onClick={closeConfirm}>Cancel</button>
            <button className="cb-confirm" onClick={doConfirm}>{confirm.btn || 'Confirm'}</button>
          </div>
        </div>
      </div>

    </div>
  );
}
