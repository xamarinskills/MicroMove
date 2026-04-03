import React from 'react';
import { INTEGRATIONS } from '../scheduleData';

export default function IntegrationsCard({ settings, updateSettings, showToast }) {
  const toggleInteg = (integ) => {
    // In a real app, this would trigger an OAuth flow
    const action = integ.connected ? 'disconnected' : 'connected';
    showToast(`Integration with ${integ.name} ${action}!`);
  };

  return (
    <div className="scard" style={{ animationDelay: '0.3s' }}>
      <div className="scard-head">
        <div>
          <div className="scard-title"><span className="scard-icon">🔗</span> Integrations</div>
          <div className="scard-sub">Connect apps to make MicroMove context-aware</div>
        </div>
      </div>
      <div className="scard-body">
        <div className="integration-list">
          {INTEGRATIONS.map(integ => (
            <div key={integ.id} className={`integ-card ${integ.connected ? 'connected' : ''}`}>
              <div className="integ-logo">{integ.icon}</div>
              <div className="integ-body">
                <div className="integ-name">{integ.name}</div>
                <div className={`integ-status ${integ.connected ? 'on' : 'off'}`}>
                  {integ.connected ? `✓ Connected · ${integ.status}` : integ.status}
                </div>
              </div>
              <button 
                className={`conn-btn ${integ.connected ? 'on' : ''}`}
                onClick={() => toggleInteg(integ)}
              >
                {integ.connected ? 'Disconnect' : 'Connect'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
