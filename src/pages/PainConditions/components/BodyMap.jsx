import React from 'react';

const zones = [
  { id: 'eye', label: 'Eyes', count: '3 conditions', color: '#8C35F1' },
  { id: 'upper', label: 'Neck & Shoulders', count: '6 conditions', color: '#F1358C' },
  { id: 'arm', label: 'Arms & Hands', count: '5 conditions', color: '#F1A935' },
  { id: 'back', label: 'Back & Core', count: '6 conditions', color: '#358CF1' },
  { id: 'hip', label: 'Hips & Legs', count: '7 conditions', color: '#C8F135' },
];

export default function BodyMap({ activeZone, onZoneClick }) {
  return (
    <div className="body-map-wrap">
      <svg className="body-svg" viewBox="0 0 200 420" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Body silhouette base */}
        <ellipse cx="100" cy="30" rx="20" ry="24" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <rect x="70" y="52" width="60" height="90" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <rect x="75" y="140" width="50" height="80" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        
        {/* Arms */}
        <rect x="35" y="55" width="35" height="80" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <rect x="130" y="55" width="35" height="80" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        
        {/* Hands */}
        <ellipse cx="52" cy="146" rx="14" ry="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <ellipse cx="148" cy="146" rx="14" ry="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        
        {/* Legs */}
        <rect x="77" y="218" width="20" height="100" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <rect x="103" y="218" width="20" height="100" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        
        {/* Lower legs */}
        <rect x="77" y="316" width="20" height="80" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <rect x="103" y="316" width="20" height="80" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        
        {/* Feet */}
        <ellipse cx="87" cy="401" rx="15" ry="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <ellipse cx="113" cy="401" rx="15" ry="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

        {/* ZONE: Head/Eyes */}
        <g className={`body-zone ${activeZone === 'eye' ? 'selected' : ''}`} onClick={() => onZoneClick('eye')}>
          <ellipse cx="100" cy="30" rx="22" ry="26" className="zone-fill" fill="#8C35F1" />
          <circle cx="100" cy="30" r="28" stroke="#8C35F1" className="hotspot-ring" />
          <text x="100" y="27" className="zone-label">Eyes</text>
          <text x="100" y="37" className="zone-count">3 cond.</text>
        </g>

        {/* ZONE: Neck/Shoulders */}
        <g className={`body-zone ${activeZone === 'upper' ? 'selected' : ''}`} onClick={() => onZoneClick('upper')}>
          <rect x="60" y="50" width="80" height="55" rx="10" className="zone-fill" fill="#F1358C" />
          <rect x="60" y="50" width="80" height="55" rx="10" stroke="#F1358C" className="hotspot-ring" />
          <text x="100" y="78" className="zone-label">Neck & Shoulders</text>
          <text x="100" y="90" className="zone-count">6 conditions</text>
        </g>

        {/* ZONE: Arms/Wrists */}
        <g className={`body-zone ${activeZone === 'arm' ? 'selected' : ''}`} onClick={() => onZoneClick('arm')}>
          <rect x="33" y="53" width="39" height="107" rx="10" className="zone-fill" fill="#F1A935" />
          <rect x="128" y="53" width="39" height="107" rx="10" className="zone-fill" fill="#F1A935" />
          <text x="52" y="100" className="zone-label" style={{ fontSize: '7px' }}>Arm</text>
          <text x="147" y="100" className="zone-label" style={{ fontSize: '7px' }}>Arm</text>
          <text x="52" y="110" className="zone-count" style={{ fontSize: '7px' }}>5 cond.</text>
          <text x="147" y="110" className="zone-count" style={{ fontSize: '7px' }}>5 cond.</text>
        </g>

        {/* ZONE: Back */}
        <g className={`body-zone ${activeZone === 'back' ? 'selected' : ''}`} onClick={() => onZoneClick('back')}>
          <rect x="68" y="104" width="64" height="118" rx="8" className="zone-fill" fill="#358CF1" />
          <rect x="68" y="104" width="64" height="118" rx="8" stroke="#358CF1" className="hotspot-ring" />
          <text x="100" y="158" className="zone-label">Back & Core</text>
          <text x="100" y="170" className="zone-count">6 conditions</text>
        </g>

        {/* ZONE: Hips/Legs */}
        <g className={`body-zone ${activeZone === 'hip' ? 'selected' : ''}`} onClick={() => onZoneClick('hip')}>
          <rect x="70" y="215" width="60" height="185" rx="8" className="zone-fill" fill="#C8F135" />
          <rect x="70" y="215" width="60" height="185" rx="8" stroke="#C8F135" className="hotspot-ring" />
          <text x="100" y="308" className="zone-label">Hips & Legs</text>
          <text x="100" y="320" className="zone-count">7 conditions</text>
        </g>
      </svg>
    </div>
  );
}
