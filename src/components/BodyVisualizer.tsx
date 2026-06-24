// ux-audit-disable-color
import React, { useState } from 'react';

const REGIONS = [
  {
    id: 'head',
    name: 'Head',
    metric: 'Tension: Moderate',
    stretch: 'Chin Tucks',
    pathStyle: 'hover:stroke-[#C8F135] hover:filter-[url(#glow)]'
  },
  {
    id: 'neck',
    name: 'Neck',
    metric: 'Stiffness: 85% (High)',
    stretch: 'Neck Stretch',
    pathStyle: 'hover:stroke-[#C8F135] hover:filter-[url(#glow)]'
  },
  {
    id: 'shoulders',
    name: 'Shoulders',
    metric: 'Fatigue: 72% (Elevated)',
    stretch: 'Shoulder Roll',
    pathStyle: 'hover:stroke-[#C8F135] animate-pulse-slow'
  },
  {
    id: 'upperBack',
    name: 'Upper Back',
    metric: 'Disruption: 40%',
    stretch: 'Seated Cat-Cow',
    pathStyle: 'hover:stroke-[#C8F135]'
  },
  {
    id: 'lowerBack',
    name: 'Lower Back',
    metric: 'Compression: 90% (Critical)',
    stretch: 'Standing Twist',
    pathStyle: 'hover:stroke-[#8C35F1] hover:filter-[url(#back-glow)]'
  },
  {
    id: 'wrists',
    name: 'Wrists',
    metric: 'Stiffness: 65%',
    stretch: 'Wrist Stretch',
    pathStyle: 'hover:stroke-[#C8F135] hover:filter-[url(#wrist-glow)]'
  },
  {
    id: 'hips',
    name: 'Hips',
    metric: 'Flexion: 80% (Tight)',
    stretch: 'Hip Flexor Lunge',
    pathStyle: 'hover:stroke-[#8C35F1]'
  },
  {
    id: 'legs',
    name: 'Legs',
    metric: 'Circulation: Low',
    stretch: 'Ankle Pumps',
    pathStyle: 'hover:stroke-[#C8F135]'
  }
];

export default function BodyVisualizer() {
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  const activeInfo = REGIONS.find(r => r.id === hoveredRegion) || REGIONS[1]; // default to neck

  return (
    <section className="body-visualizer-section">
      <div className="section-grid">
        
        {/* LEFT COLUMN: HUD Controls list */}
        <div className="visualizer-left-panel">
          <div className="section-label">
            <div className="section-label-line" />
            <span>Interactive Biometrics</span>
          </div>
          <h2 className="visualizer-title">
            Scan your<br />
            <span className="accent-purple">disruption zones.</span>
          </h2>
          <p className="visualizer-desc">
            Hover over key skeletal nodes to analyze localized tension profiles and instantly retrieve targeted corrective routines.
          </p>

          <div className="region-hud-list">
            {REGIONS.map(r => (
              <button
                key={r.id}
                className={`region-hud-item ${hoveredRegion === r.id ? 'active' : ''}`}
                onMouseEnter={() => setHoveredRegion(r.id)}
                onMouseLeave={() => setHoveredRegion(null)}
              >
                <span className="region-indicator-dot" />
                <span className="region-name">{r.name}</span>
                <span className="region-metric-tag">{r.id === hoveredRegion ? 'SCANNING' : 'READ'}</span>
              </button>
            ))}
          </div>
        </div>

        {/* CENTER COLUMN: SVG Body Map Overlay */}
        <div className="visualizer-center-panel">
          <div className="body-svg-frame">
            <svg 
              width="240" 
              height="480" 
              viewBox="0 0 100 200" 
              className="body-vector-svg"
            >
              <defs>
                {/* Glow filters for interactive regions */}
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="back-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="wrist-glow" x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Skeletal wireframe outline */}
              {/* Spine */}
              <line x1="50" y1="35" x2="50" y2="105" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1.5" />
              {/* Shoulders */}
              <line x1="30" y1="45" x2="70" y2="45" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1.5" />
              {/* Arms */}
              <line x1="30" y1="45" x2="20" y2="75" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
              <line x1="20" y1="75" x2="15" y2="95" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
              <line x1="70" y1="45" x2="80" y2="75" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
              <line x1="80" y1="75" x2="85" y2="95" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
              {/* Hips */}
              <line x1="38" y1="105" x2="62" y2="105" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1.5" />
              {/* Legs */}
              <line x1="38" y1="105" x2="35" y2="145" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
              <line x1="35" y1="145" x2="35" y2="185" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
              <line x1="62" y1="105" x2="65" y2="145" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
              <line x1="65" y1="145" x2="65" y2="185" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />

              {/* Interactive SVG layers */}
              {/* 1. Head */}
              <circle 
                cx="50" 
                cy="22" 
                r="7" 
                className={`fill-none stroke-white/20 stroke-1 cursor-pointer transition-all duration-300 ${hoveredRegion === 'head' ? 'stroke-[#C8F135] filter-[url(#glow)] r-[8px]' : ''}`}
                onMouseEnter={() => setHoveredRegion('head')}
                onMouseLeave={() => setHoveredRegion(null)}
              />

              {/* 2. Neck */}
              <line 
                x1="50" y1="29" x2="50" y2="39" 
                className={`stroke-white/20 stroke-[3px] stroke-linecap-round cursor-pointer transition-all duration-300 ${hoveredRegion === 'neck' ? 'stroke-[#C8F135] filter-[url(#glow)]' : ''}`}
                onMouseEnter={() => setHoveredRegion('neck')}
                onMouseLeave={() => setHoveredRegion(null)}
              />

              {/* 3. Shoulders */}
              <path 
                d="M 30 45 L 70 45" 
                className={`fill-none stroke-white/20 stroke-[4px] stroke-linecap-round cursor-pointer transition-all duration-300 ${hoveredRegion === 'shoulders' ? 'stroke-[#C8F135] filter-[url(#glow)] animate-pulse' : ''}`}
                onMouseEnter={() => setHoveredRegion('shoulders')}
                onMouseLeave={() => setHoveredRegion(null)}
              />

              {/* 4. Upper Back */}
              <line 
                x1="50" y1="45" x2="50" y2="70" 
                className={`stroke-white/20 stroke-[3px] stroke-linecap-round cursor-pointer transition-all duration-300 ${hoveredRegion === 'upperBack' ? 'stroke-[#C8F135] filter-[url(#glow)]' : ''}`}
                onMouseEnter={() => setHoveredRegion('upperBack')}
                onMouseLeave={() => setHoveredRegion(null)}
              />

              {/* 5. Lower Back (with wave energy sweep) */}
              <line 
                x1="50" y1="70" x2="50" y2="95" 
                className={`stroke-white/20 stroke-[4px] stroke-linecap-round cursor-pointer transition-all duration-300 ${hoveredRegion === 'lowerBack' ? 'stroke-[#8C35F1] filter-[url(#back-glow)]' : ''}`}
                onMouseEnter={() => setHoveredRegion('lowerBack')}
                onMouseLeave={() => setHoveredRegion(null)}
              />

              {/* 6. Wrists (Left/Right neon rings) */}
              <circle 
                cx="15" cy="95" r="3.5" 
                className={`fill-none stroke-white/20 stroke-[2px] cursor-pointer transition-all duration-300 ${hoveredRegion === 'wrists' ? 'stroke-[#C8F135] filter-[url(#wrist-glow)]' : ''}`}
                onMouseEnter={() => setHoveredRegion('wrists')}
                onMouseLeave={() => setHoveredRegion(null)}
              />
              <circle 
                cx="85" cy="95" r="3.5" 
                className={`fill-none stroke-white/20 stroke-[2px] cursor-pointer transition-all duration-300 ${hoveredRegion === 'wrists' ? 'stroke-[#C8F135] filter-[url(#wrist-glow)]' : ''}`}
                onMouseEnter={() => setHoveredRegion('wrists')}
                onMouseLeave={() => setHoveredRegion(null)}
              />

              {/* 7. Hips (Gradient expansion) */}
              <path 
                d="M 36 105 L 64 105" 
                className={`fill-none stroke-white/20 stroke-[5px] stroke-linecap-round cursor-pointer transition-all duration-300 ${hoveredRegion === 'hips' ? 'stroke-[#8C35F1] filter-[url(#back-glow)]' : ''}`}
                onMouseEnter={() => setHoveredRegion('hips')}
                onMouseLeave={() => setHoveredRegion(null)}
              />

              {/* 8. Legs (Continuous vector flow representation) */}
              <path 
                d="M 38 105 L 35 145 L 35 185" 
                className={`fill-none stroke-white/20 stroke-[3px] stroke-linecap-round cursor-pointer transition-all duration-300 ${hoveredRegion === 'legs' ? 'stroke-[#C8F135] filter-[url(#glow)]' : ''}`}
                onMouseEnter={() => setHoveredRegion('legs')}
                onMouseLeave={() => setHoveredRegion(null)}
              />
              <path 
                d="M 62 105 L 65 145 L 65 185" 
                className={`fill-none stroke-white/20 stroke-[3px] stroke-linecap-round cursor-pointer transition-all duration-300 ${hoveredRegion === 'legs' ? 'stroke-[#C8F135] filter-[url(#glow)]' : ''}`}
                onMouseEnter={() => setHoveredRegion('legs')}
                onMouseLeave={() => setHoveredRegion(null)}
              />
            </svg>
          </div>
        </div>

        {/* RIGHT COLUMN: Diagnostic telemetry details */}
        <div className="visualizer-right-panel">
          <div className="hud-diagnostic-terminal">
            <div className="terminal-header">
              <span className="terminal-dot" />
              <span>DIAGNOSTIC TELEMETRY</span>
            </div>
            
            <div className="terminal-body">
              <div className="terminal-row">
                <span className="label">ACTIVE NODE:</span>
                <span className="value text-[#C8F135] font-bold">{activeInfo.name.toUpperCase()}</span>
              </div>
              <div className="terminal-row">
                <span className="label">METRIC STATUS:</span>
                <span className="value text-white">{activeInfo.metric}</span>
              </div>
              <div className="terminal-row">
                <span className="label">TREATMENT REQ:</span>
                <span className="value text-[#adff2f] font-semibold">{activeInfo.stretch} stretch</span>
              </div>
              <div className="terminal-log-output">
                <p>&gt; Scanning bio-signature...</p>
                <p>&gt; Localized stiffness detected.</p>
                <p className="text-[#8C35F1]">&gt; Recommended breaks: every 45 min.</p>
              </div>
            </div>

            <div className="terminal-footer">
              <span>SYSTEM STATE: MONITORING</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
