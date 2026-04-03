import React from 'react';
import { NOTIF_TYPES } from '../scheduleData';

export default function NotificationTypesCard({ settings, updateSettings }) {
  const toggleNotif = (id, enabled) => {
    updateSettings({ notifs: { ...settings.notifs, [id]: enabled } });
  };

  return (
    <div className="scard" style={{ animationDelay: '0.15s' }}>
      <div className="scard-head">
        <div>
          <div className="scard-title"><span className="scard-icon">🔔</span> Notification Types</div>
          <div className="scard-sub">Choose which reminders fire and how often</div>
        </div>
      </div>
      <div className="scard-body">
        <div className="notif-grid">
          {NOTIF_TYPES.map(type => (
            <div 
              key={type.id} 
              className={`notif-card ${settings.notifs[type.id] ? 'enabled' : ''}`}
            >
              <div className={`notif-icon ${type.class}`}>{type.icon}</div>
              <div className="notif-body">
                <div className="notif-name">{type.name}</div>
                <div className="notif-freq">
                  {type.id === 'ex' ? `Every ${settings.intervalMin} min` : type.desc}
                </div>
              </div>
              <label className="toggle">
                <input 
                  type="checkbox" 
                  checked={settings.notifs[type.id]}
                  onChange={(e) => toggleNotif(type.id, e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
