import React, { useEffect, useState } from 'react';

export default function KpiRow({ kpis }) {
  const [animatedPct, setAnimatedPct] = useState(kpis.map(() => 0));

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedPct(kpis.map(k => k.pct));
    }, 100);
    return () => clearTimeout(timer);
  }, [kpis]);

  return (
    <div className="kpi-row">
      {kpis.map((k, i) => (
        <div key={k.id} className="kpi" style={{ animationDelay: `${i * 0.04}s` }}>
          <div className="kpi-top">
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-icon" style={{ backgroundColor: k.bg }}>{k.icon}</div>
          </div>
          <div className="kpi-val" style={{ color: k.color || 'inherit' }}>
            {k.val}
          </div>
          <div className={`kpi-delta ${k.delta.includes('↑') ? 'up' : 'down'}`}>
            {k.delta}
          </div>
          <div className="kpi-bar">
            <div 
              className="kpi-bar-fill" 
              style={{ 
                width: `${animatedPct[i]}%`, 
                backgroundColor: k.color 
              }}
            ></div>
          </div>
        </div>
      ))}
    </div>
  );
}
