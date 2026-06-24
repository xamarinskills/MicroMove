// ux-audit-disable-color
import React from 'react';

export default function TelemetryHUD() {
  return (
    <section className="telemetry-section">
      <div className="section-label">
        <div className="section-label-line" />
        <span>Biometric Diagnostics</span>
      </div>
      <h2 className="telemetry-main-title">
        Recovery<br />
        <span className="accent-purple">Analytics HUD.</span>
      </h2>

      <div className="telemetry-grid">
        
        {/* PANEL 1: Weekly Movement Progress (Neon Lime Line Chart) */}
        <div className="telemetry-card">
          <div className="telemetry-header">
            <span className="telemetry-dot-lime" />
            <h3>WEEKLY BREAK COMPLIANCE</h3>
            <span className="telemetry-channel">CH-12 // ACTIVE</span>
          </div>
          
          <div className="chart-wrapper">
            <svg viewBox="0 0 400 200" className="hud-chart-svg">
              <defs>
                <linearGradient id="lime-glow" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(200, 241, 53, 0.2)" />
                  <stop offset="100%" stopColor="rgba(200, 241, 53, 0.0)" />
                </linearGradient>
                <filter id="neon-glow-lime">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {/* Grid Lines */}
              <line x1="40" y1="20" x2="40" y2="180" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="3,3" />
              <line x1="100" y1="20" x2="100" y2="180" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="3,3" />
              <line x1="160" y1="20" x2="160" y2="180" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="3,3" />
              <line x1="220" y1="20" x2="220" y2="180" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="3,3" />
              <line x1="280" y1="20" x2="280" y2="180" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="3,3" />
              <line x1="340" y1="20" x2="340" y2="180" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="3,3" />
              
              <line x1="30" y1="180" x2="380" y2="180" stroke="rgba(255, 255, 255, 0.08)" />
              <line x1="30" y1="100" x2="380" y2="100" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="2,2" />
              <line x1="30" y1="20" x2="380" y2="20" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="2,2" />

              {/* Area path */}
              <path d="M 40 180 L 40 140 L 100 120 L 160 160 L 220 80 L 280 60 L 340 30 L 340 180 Z" fill="url(#lime-glow)" />

              {/* Line path */}
              <path 
                d="M 40 140 L 100 120 L 160 160 L 220 80 L 280 60 L 340 30" 
                fill="none" 
                stroke="#C8F135" 
                strokeWidth="3" 
                filter="url(#neon-glow-lime)"
              />

              {/* Data points */}
              <circle cx="40" cy="140" r="4" fill="#C8F135" />
              <circle cx="100" cy="120" r="4" fill="#C8F135" />
              <circle cx="160" cy="160" r="4" fill="#C8F135" />
              <circle cx="220" cy="80" r="4" fill="#C8F135" />
              <circle cx="280" cy="60" r="4" fill="#C8F135" />
              <circle cx="340" cy="30" r="5" fill="#ffffff" filter="url(#neon-glow-lime)" />

              {/* Labels */}
              <text x="40" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">MON</text>
              <text x="100" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">TUE</text>
              <text x="160" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">WED</text>
              <text x="220" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">THU</text>
              <text x="280" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">FRI</text>
              <text x="340" y="195" fill="#C8F135" fontSize="10" textAnchor="middle" fontFamily="monospace">TODAY</text>
            </svg>
          </div>
        </div>

        {/* PANEL 2: Health Status Dial */}
        <div className="telemetry-card center-card">
          <div className="telemetry-header">
            <span className="telemetry-dot-purple" />
            <h3>OVERALL PHYSIOLOGICAL INDEX</h3>
            <span className="telemetry-channel">SYNCED // 98.4%</span>
          </div>

          <div className="health-score-container">
            <div className="health-score-dial">
              <svg width="180" height="180" viewBox="0 0 180 180">
                <circle cx="90" cy="90" r="70" fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth="6" />
                <circle 
                  cx="90" 
                  cy="90" 
                  r="70" 
                  fill="transparent" 
                  stroke="#8C35F1" 
                  strokeWidth="8" 
                  strokeDasharray="440" 
                  strokeDashoffset="75" // ~82% full
                  strokeLinecap="round"
                  filter="url(#neon-glow-purple)"
                />
                <defs>
                  <filter id="neon-glow-purple">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
              </svg>
              <div className="health-score-value">
                <span className="num">98</span>
                <span className="denom">/100</span>
              </div>
            </div>
            
            <div className="hud-metric-labels">
              <div className="hud-metric-row">
                <span className="indicator active" />
                <span className="label">NEURAL STRAIN:</span>
                <span className="value text-[#C8F135]">OPTIMAL</span>
              </div>
              <div className="hud-metric-row">
                <span className="indicator active" />
                <span className="label">MUSCLE RESILIENCE:</span>
                <span className="value text-[#C8F135]">92%</span>
              </div>
            </div>
          </div>
        </div>

        {/* PANEL 3: Pain Reduction Index (Neon Purple Area Chart) */}
        <div className="telemetry-card">
          <div className="telemetry-header">
            <span className="telemetry-dot-purple" />
            <h3>PAIN DEVIATION GAP</h3>
            <span className="telemetry-channel">CH-08 // COMPRESSED</span>
          </div>

          <div className="chart-wrapper">
            <svg viewBox="0 0 400 200" className="hud-chart-svg">
              <defs>
                <linearGradient id="purple-glow" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(140, 53, 241, 0.2)" />
                  <stop offset="100%" stopColor="rgba(140, 53, 241, 0.0)" />
                </linearGradient>
              </defs>
              {/* Grid Lines */}
              <line x1="30" y1="180" x2="380" y2="180" stroke="rgba(255, 255, 255, 0.08)" />
              <line x1="30" y1="100" x2="380" y2="100" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="2,2" />
              <line x1="30" y1="20" x2="380" y2="20" stroke="rgba(255, 255, 255, 0.04)" strokeDasharray="2,2" />

              {/* Area path */}
              <path d="M 40 40 L 100 60 L 160 90 L 220 120 L 280 150 L 340 170 L 340 180 L 40 180 Z" fill="url(#purple-glow)" />

              {/* Line path */}
              <path 
                d="M 40 40 L 100 60 L 160 90 L 220 120 L 280 150 L 340 170" 
                fill="none" 
                stroke="#8C35F1" 
                strokeWidth="3" 
                filter="url(#neon-glow-purple)"
              />

              {/* Data points */}
              <circle cx="40" cy="40" r="4" fill="#8C35F1" />
              <circle cx="100" cy="60" r="4" fill="#8C35F1" />
              <circle cx="160" cy="90" r="4" fill="#8C35F1" />
              <circle cx="220" cy="120" r="4" fill="#8C35F1" />
              <circle cx="280" cy="150" r="4" fill="#8C35F1" />
              <circle cx="340" cy="170" r="5" fill="#ffffff" filter="url(#neon-glow-purple)" />

              {/* Labels */}
              <text x="40" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">W-01</text>
              <text x="100" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">W-02</text>
              <text x="160" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">W-03</text>
              <text x="220" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">W-04</text>
              <text x="280" y="195" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle" fontFamily="monospace">W-05</text>
              <text x="340" y="195" fill="#8C35F1" fontSize="10" textAnchor="middle" fontFamily="monospace">W-06</text>
            </svg>
          </div>
        </div>

      </div>
    </section>
  );
}
