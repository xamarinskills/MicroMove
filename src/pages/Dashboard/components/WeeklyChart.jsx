import { useState } from 'react';

const weekData = [
  { day: 'Mon', value: 55, label: '5 breaks', type: 'dim', delay: '0.05s' },
  { day: 'Tue', value: 78, label: '7 breaks', type: 'accent', delay: '0.1s' },
  { day: 'Wed', value: 89, label: '8 breaks', type: 'accent', delay: '0.15s' },
  { day: 'Thu', value: 100, label: '9 breaks ✓', type: 'accent', delay: '0.2s' },
  { day: 'Today', value: 67, label: '6/9 so far', type: 'today', delay: '0.25s', isToday: true },
  { day: 'Sat', value: 20, label: 'Upcoming', type: 'dim', delay: '0.3s', isFuture: true },
  { day: 'Sun', value: 20, label: 'Upcoming', type: 'dim', delay: '0.35s', isFuture: true },
];

export default function WeeklyChart() {
  const [activeTab, setActiveTab] = useState('W');
  const tabs = ['W', 'M', '3M'];

  return (
    <div className="dash-card">
      <div className="card-header">
        <div>
          <div className="card-title">Weekly Breaks Completed</div>
          <div className="card-sub">Target: 9 breaks/day · This week avg: 7.4</div>
        </div>
        <div className="card-actions">
          {tabs.map((t) => (
            <button
              key={t}
              className={`tab-btn ${activeTab === t ? 'active' : ''}`}
              onClick={() => setActiveTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="bar-chart">
        {weekData.map((d) => (
          <div className="bar-col" key={d.day}>
            <div className="bar-wrap">
              <div
                className={`bar ${d.type}`}
                style={{
                  height: `${d.value}%`,
                  animationDelay: d.delay,
                  ...(d.isFuture ? { opacity: 0.3 } : {}),
                }}
              >
                <span className="bar-tooltip">{d.label}</span>
              </div>
            </div>
            <div
              className={`bar-day ${d.isToday ? 'today-label' : ''}`}
              style={d.isFuture ? { opacity: 0.4 } : undefined}
            >
              {d.day}
            </div>
          </div>
        ))}
      </div>

      <div className="chart-legend">
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'var(--accent)' }} />
          Completed
        </div>
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'rgba(200,241,53,0.2)' }} />
          Below target
        </div>
      </div>
    </div>
  );
}
