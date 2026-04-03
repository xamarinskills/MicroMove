import React from 'react';
import { painAreas } from '../onboardingData';

const zones = [
  { id: 'neck', name: 'Neck & Shoulders', color: '#F1358C' },
  { id: 'back', name: 'Back & Core', color: '#358CF1' },
  { id: 'wrist', name: 'Wrists & Arms', color: '#F1A935' },
  { id: 'hip', name: 'Hips & Glutes', color: '#C8F135' },
  { id: 'legs', name: 'Legs & Circulation', color: '#8C35F1' },
  { id: 'eyes', name: 'Eyes & Head', color: '#35F1C8' }
];

export default function Step2PainMap({ data, onChange }) {
  const toggleZone = (zId) => {
    const newZones = new Set(data.selectedZones);
    if (newZones.has(zId)) newZones.delete(zId);
    else newZones.add(zId);
    
    // Also toggle the primary pain areas associated with this zone
    const newPain = { ...data.painLevels };
    painAreas.forEach(p => {
      if (p.zone === zId) {
        if (!newZones.has(zId)) delete newPain[p.id];
        else if (!newPain[p.id]) newPain[p.id] = 5;
      }
    });

    onChange({ selectedZones: [...newZones], painLevels: newPain });
  };

  const togglePain = (pId) => {
    const newPain = { ...data.painLevels };
    if (newPain[pId]) delete newPain[pId];
    else newPain[pId] = 5;

    // Sync zones
    const associatedZone = painAreas.find(p => p.id === pId)?.zone;
    const newZones = new Set(data.selectedZones);
    if (newPain[pId]) newZones.add(associatedZone);
    else {
      const otherInZone = painAreas.some(p => p.zone === associatedZone && newPain[p.id]);
      if (!otherInZone) newZones.delete(associatedZone);
    }

    onChange({ painLevels: newPain, selectedZones: [...newZones] });
  };

  const setSeverity = (pId, val) => {
    onChange({ painLevels: { ...data.painLevels, [pId]: parseInt(val) } });
  };

  return (
    <div className="step-panel active">
      <div className="step-eye">
        <div className="step-pill">Step 2 of 4</div>
        <div className="step-tag">Select all that apply</div>
      </div>
      <h1 className="step-title">Where does it hurt?</h1>
      <p className="step-sub">Select your pain areas and rate severity. MicroMove will prioritise exercises targeting exactly these spots — nothing generic.</p>
      
      <div className="s2-layout">
        <div className="bmap-card">
          <div className="aside-title">Body Map</div>
          <div className="prog-lbl" style={{ marginBottom: '16px' }}>Tap zones to filter</div>
          
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <svg className="body-svg" viewBox="0 0 170 360">
              {/* Silhouette remains static or simplified */}
              <ellipse cx="85" cy="26" rx="17" ry="20" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.07)" />
              {/* Neck */}
              <g className={`bzone ${data.selectedZones.includes('neck') ? 'active' : ''}`} onClick={() => toggleZone('neck')}>
                <ellipse cx="85" cy="26" rx="19" ry="22" fill="#F1358C" className="bz-fill" />
                <text x="85" y="54" text-anchor="middle" font-size="7" fill="rgba(255,255,255,.5)">Neck</text>
              </g>
              {/* Back */}
              <g className={`bzone ${data.selectedZones.includes('back') ? 'active' : ''}`} onClick={() => toggleZone('back')}>
                <rect x="56" y="42" width="58" height="80" rx="9" fill="#358CF1" className="bz-fill" />
                <text x="85" y="88" text-anchor="middle" font-size="7" fill="rgba(255,255,255,.5)">Back</text>
              </g>
              {/* Arms/Wrist */}
              <g className={`bzone ${data.selectedZones.includes('wrist') ? 'active' : ''}`} onClick={() => toggleZone('wrist')}>
                <rect x="24" y="44" width="30" height="90" rx="9" fill="#F1A935" className="bz-fill" />
                <rect x="116" y="44" width="30" height="90" rx="9" fill="#F1A935" className="bz-fill" />
                <text x="85" y="106" text-anchor="middle" font-size="6" fill="rgba(255,255,255,.5)">Arms</text>
              </g>
              {/* Hip */}
              <g className={`bzone ${data.selectedZones.includes('hip') ? 'active' : ''}`} onClick={() => toggleZone('hip')}>
                <rect x="60" y="118" width="50" height="72" rx="7" fill="#C8F135" className="bz-fill" />
                <text x="85" y="156" text-anchor="middle" font-size="7" fill="rgba(0,0,0,.6)">Hips</text>
              </g>
              {/* Legs */}
              <g className={`bzone ${data.selectedZones.includes('legs') ? 'active' : ''}`} onClick={() => toggleZone('legs')}>
                <rect x="58" y="184" width="54" height="162" rx="7" fill="#8C35F1" className="bz-fill" />
                <text x="85" y="266" text-anchor="middle" font-size="7" fill="rgba(255,255,255,.5)">Legs</text>
              </g>
            </svg>
          </div>

          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {zones.map(z => (
              <div 
                key={z.id} 
                className={`bleg-item ${data.selectedZones.includes(z.id) ? 'sel' : ''}`}
                onClick={() => toggleZone(z.id)}
              >
                <div className="bleg-dot" style={{ backgroundColor: z.color }}></div>
                {z.name}
              </div>
            ))}
          </div>
        </div>

        <div className="pain-cards-grid">
          {painAreas.map((area) => (
            <div 
              key={area.id} 
              className={`pain-card ${data.painLevels[area.id] ? 'active' : ''}`}
              onClick={() => togglePain(area.id)}
              style={{ 
                borderColor: data.painLevels[area.id] ? zones.find(z => z.id === area.zone)?.color + '4d' : '',
                background: data.painLevels[area.id] ? zones.find(z => z.id === area.zone)?.color + '0a' : ''
              }}
            >
              <div className="pc-top">
                <span className="pc-emoji">{area.emoji}</span>
                <div className="pc-check">{data.painLevels[area.id] ? '✓' : ''}</div>
              </div>
              <div className="pc-name">{area.name}</div>
              <div className="pc-desc">{area.desc}</div>
              
              <div className="sev-row">
                <span className="sev-lbl">Severity</span>
                <span className="sev-val" style={{ color: data.painLevels[area.id] ? 'var(--accent)' : 'var(--muted)' }}>
                  {data.painLevels[area.id] || '—'}
                </span>
              </div>
              <input 
                type="range" 
                className="sev-sl" 
                min="1" max="10" 
                value={data.painLevels[area.id] || 5}
                disabled={!data.painLevels[area.id]}
                onChange={(e) => setSeverity(area.id, e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
