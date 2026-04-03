import React, { useEffect, useState } from 'react';

export default function EngagementChart({ data }) {
  const [showTrend, setShowTrend] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowTrend(true), 500);
    return () => clearTimeout(timer);
  }, []);

  // Simple static path for the trend line based on the data points
  // Mon: 80, Tue: 55, Wed: 38, Thu: 22, Fri: 65 (roughly)
  const linePath = "M 75 80 C 110 70, 125 55, 141 55 C 165 55, 190 38, 207 38 C 230 38, 256 22, 273 22 C 300 22, 322 65, 339 65";
  const areaPath = `${linePath} L 339 160 L 75 160 Z`;

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">📈 Team Breaks — Daily Trend</div>
          <div className="card-sub">Total breaks across all 48 members per day</div>
        </div>
        <div className="card-actions">
          <button className="ca-btn active">Week</button>
          <button className="ca-btn">Month</button>
          <button className="ca-btn">3M</button>
        </div>
      </div>
      <div className="card-body">
        <div className="chart-area">
          <svg className="chart-svg" viewBox="0 0 560 180" style={{ height: '200px' }}>
            <defs>
              <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C8F135" stopOpacity=".35" />
                <stop offset="100%" stopColor="#C8F135" stopOpacity=".06" />
              </linearGradient>
              <linearGradient id="barGrad2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#35F1C8" stopOpacity=".5" />
                <stop offset="100%" stopColor="#35F1C8" stopOpacity=".08" />
              </linearGradient>
              <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#35F1C8" stopOpacity=".25" />
                <stop offset="100%" stopColor="#35F1C8" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Grid lines */}
            {[20, 55, 90, 125, 160].map(y => (
              <line key={y} x1="40" y1={y} x2="550" y2={y} className="chart-grid-line" />
            ))}

            {/* Y labels */}
            {[
              { y: 24, label: '320' },
              { y: 59, label: '240' },
              { y: 94, label: '160' },
              { y: 129, label: '80' },
              { y: 164, label: '0' }
            ].map(l => (
              <text key={l.y} x="35" y={l.y} className="chart-y-label">{l.label}</text>
            ))}

            {/* Bars */}
            {data.map((d, i) => {
              const x = 58 + i * 66;
              const barHeight = 160 - (d.val / 2); // Approximation for visual scale
              const y = 160 - (160 - barHeight);
              
              return (
                <g key={d.day}>
                  <rect 
                    x={x} 
                    y={y} 
                    width="34" 
                    height={160 - y} 
                    rx="5" 
                    fill={d.current ? "url(#barGrad2)" : d.best ? "rgba(200, 241, 53, 0.55)" : "url(#barGrad)"}
                    className="chart-bar"
                    style={{ filter: d.best ? 'drop-shadow(0 0 8px rgba(200, 241, 53, 0.3))' : 'none' }}
                  />
                  <text 
                    x={x + 17} 
                    y="174" 
                    className="chart-x-label"
                    style={{ 
                      fill: d.current ? 'var(--accent2)' : d.best ? 'var(--accent)' : 'var(--muted)',
                      fontWeight: (d.best || d.current) ? 700 : 400,
                      opacity: d.weekend ? 0.4 : 1
                    }}
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}

            {/* Trend line and Area */}
            {showTrend && (
              <>
                <path className="chart-area-fill" d={areaPath} />
                <path 
                  className="chart-line" 
                  d={linePath} 
                  style={{ strokeDasharray: 800, strokeDashoffset: 800, animation: 'drawLine 2s ease forwards' }}
                />
              </>
            )}
          </svg>
        </div>
        <div style={{ display: 'flex', gap: '20px', marginTop: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '.7rem', color: 'var(--muted)' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'rgba(200, 241, 53, 0.4)' }}></div>
            Team Breaks
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '.7rem', color: 'var(--muted)' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'rgba(53, 241, 200, 0.5)' }}></div>
            Today (Live)
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '.7rem', color: 'var(--muted)' }}>
            <div style={{ width: '16px', height: '2px', background: 'var(--accent2)' }}></div>
            Trend
          </div>
        </div>
      </div>
    </div>
  );
}
