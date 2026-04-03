import React, { useState, useEffect, useCallback } from 'react';
import './Schedule.css';
import Cursor from '../../components/Cursor';
import AppSidebar from '../../components/shared/AppSidebar';
import WorkHoursCard from './components/WorkHoursCard';
import BreakIntervalCard from './components/BreakIntervalCard';
import NotificationTypesCard from './components/NotificationTypesCard';
import IntegrationsCard from './components/IntegrationsCard';
import SchedulePreview from './components/SchedulePreview';
import SaveBar from './components/SaveBar';
import { DEFAULT_SETTINGS } from './scheduleData';

export default function SchedulePage() {
  const [savedSettings, setSavedSettings] = useState(() => {
    const saved = localStorage.getItem('micromove_schedule');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });
  const [currentSettings, setCurrentSettings] = useState(savedSettings);
  const [isDirty, setIsDirty] = useState(false);
  const [toast, setToast] = useState({ show: false, msg: '' });

  // Check for dirty state
  useEffect(() => {
    const hasChanged = JSON.stringify(currentSettings) !== JSON.stringify(savedSettings);
    setIsDirty(hasChanged);
  }, [currentSettings, savedSettings]);

  const updateSettings = useCallback((updates) => {
    setCurrentSettings(prev => ({ ...prev, ...updates }));
  }, []);

  const handleSave = () => {
    setSavedSettings(currentSettings);
    localStorage.setItem('micromove_schedule', JSON.stringify(currentSettings));
    showToast('Schedule saved! 🎉 Changes take effect immediately.');
  };

  const handleDiscard = () => {
    setCurrentSettings(savedSettings);
    showToast('Changes discarded');
  };

  const handleReset = () => {
    setCurrentSettings(DEFAULT_SETTINGS);
    showToast('Reset to default settings');
  };

  const showToast = (msg) => {
    setToast({ show: true, msg });
    setTimeout(() => setToast({ show: false, msg: '' }), 3000);
  };

  return (
    <div className="schedule-layout">
      <Cursor />
      <AppSidebar />

      <main className="sch-main">
        <header className="sch-topbar">
          <div className="sch-tb-left">
            <h1>Schedule & Notifications</h1>
            <p>Control exactly when, how, and how often MicroMove reminds you</p>
          </div>
          <div className="sch-topbar-right">
            <button className="sch-btn danger" onClick={handleReset}>↺ Reset Defaults</button>
            <button 
              className="sch-btn primary" 
              onClick={handleSave}
              disabled={!isDirty}
            >
              ✓ Save Schedule
            </button>
          </div>
        </header>

        <div className="sch-content">
          <div className="sch-left-col">
            <WorkHoursCard settings={currentSettings} updateSettings={updateSettings} />
            <BreakIntervalCard settings={currentSettings} updateSettings={updateSettings} />
            <NotificationTypesCard settings={currentSettings} updateSettings={updateSettings} />
            
            <div className="scard" style={{ animationDelay: '0.2s' }}>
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
                    <div className="toggle-desc">Syncs with Google Calendar / Outlook to detect busy blocks</div>
                  </div>
                  <label className="toggle">
                    <input 
                      type="checkbox" 
                      checked={currentSettings.dnd.calendar}
                      onChange={(e) => updateSettings({ dnd: { ...currentSettings.dnd, calendar: e.target.checked } })}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
                <div className="toggle-wrap">
                  <div className="toggle-left">
                    <div className="toggle-label">Detect active typing</div>
                    <div className="toggle-desc">Delay notification if keyboard activity detected in last 2 min</div>
                  </div>
                  <label className="toggle">
                    <input 
                      type="checkbox" 
                      checked={currentSettings.dnd.typing}
                      onChange={(e) => updateSettings({ dnd: { ...currentSettings.dnd, typing: e.target.checked } })}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>

            <IntegrationsCard settings={currentSettings} updateSettings={updateSettings} showToast={showToast} />
          </div>

          <aside className="sch-right-col">
            <SchedulePreview settings={currentSettings} />
          </aside>
        </div>

        <SaveBar isDirty={isDirty} onSave={handleSave} onDiscard={handleDiscard} />

        <div className={`toast ${toast.show ? 'show' : ''}`}>
          <span className="toast-icon">✓</span>
          <span>{toast.msg}</span>
        </div>
      </main>
    </div>
  );
}
