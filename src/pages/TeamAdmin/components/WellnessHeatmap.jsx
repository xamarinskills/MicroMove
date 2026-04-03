import React, { useEffect, useState } from 'react';

export default function WellnessHeatmap() {
  const [showTrend, setShowTrend] = useState(false);

  // 13 weeks * 7 days = 91 cells
  const weights = [0,0,0,1,1,2,2,2,3,3,3,4,4,3,4,3,2,3,3,4,4,3,3,2,4,4,3,2,1,3,3,4,4,3,2,3,4,4,3,3,2,2,2,3,4,4,3,3,2,1,2,3,4,4,4,3,4,4,3,3,4,4,3,2,3,3,4,4,3,4,4,3,4,4,4,3,4,4,3,4,4,3,3,4,3,4,4,4,3,4,4];

  useEffect(() => {
    const timer = setTimeout(() => setShowTrend(true), 600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">📅 Team Activity Heatmap</div>
          <div className="card-sub">13-week participation intensity · darker = more breaks</div>
        </div>
        <button className="ca-btn">View by member</button>
      </div>
      <div className="card-body">
        <div className="heatmap-wrap">
          <div className="heatmap-grid">
            {weights.map((w, i) => (
              <div 
                key={i} 
                className={`heatmap-cell hm-${w}`} 
                title={`${['No activity','Light','Moderate','Good','Excellent'][w]} participation`}
              ></div>
            ))}
          </div>
          <div className="heatmap-labels">
            <span>Jan</span><span></span><span>Feb</span><span></span><span>Mar</span>
          </div>
        </div>
        <div className="heatmap-legend">
          <span>Less</span>
          <div className="hm-leg hm-0"></div>
          <div className="hm-leg hm-1"></div>
          <div className="hm-leg hm-2"></div>
          <div className="hm-leg hm-3"></div>
          <div className="hm-leg hm-4"></div>
          <span>More</span>
          <span style={{ marginLeft: 'auto', color: 'var(--accent)' }}>This week →</span>
        </div>

        {/* 90-Day Pain Trend Sparkline */}
        <div style={{ marginTop: '18px', paddingTop: '18px', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: '.72rem', fontWeight: 600, letterSpacing: '.07em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '12px' }}>
            Team Pain Score — 90-Day Trend
          </div>
          <svg viewBox="0 0 460 80" style={{ width: '100%', overflow: 'visible' }}>
            <defs>
              <linearGradient id="painGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F1358C" stopOpacity=".2" />
                <stop offset="100%" stopColor="#C8F135" stopOpacity=".05" />
              </linearGradient>
            </defs>
            <path 
              fill="url(#painGrad)" 
              d="M0,10 C60,12 100,28 160,38 C220,48 280,58 340,65 C380,68 420,70 460,72 L460,80 L0,80 Z" 
            />
            <path 
              fill="none" 
              stroke="var(--accent3)" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              d="M0,10 C60,12 100,28 160,38 C220,48 280,58 340,65 C380,68 420,70 460,72"
              style={{ 
                strokeDasharray: 600, 
                strokeDashoffset: showTrend ? 0 : 600, 
                transition: 'stroke-dashoffset 2.2s ease 0.4s' 
              }}
            />
            <circle cx="0" cy="10" r="4" fill="var(--accent3)" opacity=".8" />
            <circle cx="460" cy="72" r="4" fill="var(--accent)" opacity=".8" />
            <text x="4" y="9" style={{ fontSize: '8px', fill: 'var(--accent3)', fontWeight: 700, fontFamily: 'var(--font-display)' }}>6.5</text>
            <text x="420" y="70" style={{ fontSize: '8px', fill: 'var(--accent)', fontWeight: 700, fontFamily: 'var(--font-display)' }}>3.8</text>
          </svg>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.62rem', color: 'var(--muted)', marginTop: '2px' }}>
            <span>Jan 1</span><span>Feb 1</span><span>Mar 1</span><span>Mar 28</span>
          </div>
        </div>
      </div>
    </div>
  );
}
