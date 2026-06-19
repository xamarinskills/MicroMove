import { useEffect, useRef } from 'react';

const kpis = [
  {
    label: 'Breaks Today',
    icon: '☑️',
    value: '6',
    unit: '/9',
    delta: '↑ 2 more than yesterday',
    deltaType: 'up',
    barWidth: 67,
    barColor: 'var(--accent)',
  },
  {
    label: 'Streak',
    icon: '🔥',
    value: '14',
    unit: 'd',
    delta: '↑ Personal best!',
    deltaType: 'up',
    barWidth: 90,
    barColor: '#F1A935',
  },
  {
    label: 'Pain Score',
    icon: '💊',
    value: '3.2',
    unit: '/10',
    delta: '↓ From 7.4 last month',
    deltaType: 'up',
    barWidth: 32,
    barColor: 'var(--accent)',
    valColor: 'var(--accent)',
  },
  {
    label: 'Time Moved',
    icon: '⏱️',
    value: '9',
    unit: 'min',
    delta: '↑ On track for 14min goal',
    deltaType: 'up',
    barWidth: 64,
    barColor: 'var(--accent2)',
  },
];

export default function KPICards() {
  const barRefs = useRef([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      barRefs.current.forEach((el) => {
        if (!el) return;
        const targetWidth = el.dataset.width;
        el.style.width = '0';
        requestAnimationFrame(() => {
          el.style.transition = 'width 1.4s cubic-bezier(0.4,0,0.2,1)';
          el.style.width = targetWidth + '%';
        });
      });
    }, 200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="kpi-row">
      {kpis.map((kpi, i) => (
        <div className="kpi-card" key={kpi.label}>
          <div className="kpi-header">
            <div className="kpi-label">{kpi.label}</div>
            <div className="kpi-icon">{kpi.icon}</div>
          </div>
          <div className="kpi-val" style={kpi.valColor ? { color: kpi.valColor } : undefined}>
            {kpi.value}
            <span className="unit">{kpi.unit}</span>
          </div>
          <div className={`kpi-delta ${kpi.deltaType}`}>{kpi.delta}</div>
          <div className="kpi-bar">
            <div
              className="kpi-bar-fill"
              ref={(el) => (barRefs.current[i] = el)}
              data-width={kpi.barWidth}
              style={{ background: kpi.barColor }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
