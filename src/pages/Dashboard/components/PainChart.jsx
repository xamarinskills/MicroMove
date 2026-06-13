import { useState } from 'react';

export default function PainChart() {
  const [activeTab, setActiveTab] = useState('30d');
  const tabs = ['30d', '90d'];

  return (
    <div className="dash-card">
      <div className="card-header">
        <div>
          <div className="card-title">Pain Reduction Over Time</div>
          <div className="card-sub">Self-reported pain score (0 = no pain, 10 = severe)</div>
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

      <div className="pain-chart-wrap">
        <svg className="pain-svg" viewBox="0 0 600 120" preserveAspectRatio="none">
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F1358C" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#F1358C" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            className="pain-area"
            d="M 0 30 C 60 32, 100 50, 150 60 C 200 70, 230 78, 280 82 C 330 86, 380 90, 440 94 C 480 96, 530 99, 600 100 L 600 120 L 0 120 Z"
          />
          <path
            className="pain-line"
            d="M 0 30 C 60 32, 100 50, 150 60 C 200 70, 230 78, 280 82 C 330 86, 380 90, 440 94 C 480 96, 530 99, 600 100"
          />
          <g className="pain-dots">
            <circle cx="0" cy="30" r="4" fill="#F1358C" style={{ animationDelay: '2s' }} />
            <circle cx="150" cy="60" r="4" fill="#F1358C" style={{ animationDelay: '2.2s' }} />
            <circle cx="300" cy="83" r="4" fill="#F1A935" style={{ animationDelay: '2.4s' }} />
            <circle cx="450" cy="95" r="4" fill="#C8F135" style={{ animationDelay: '2.6s' }} />
            <circle cx="600" cy="100" r="4" fill="#C8F135" style={{ animationDelay: '2.8s' }} />
          </g>
          <text x="4" y="33" fontSize="9" fill="#6B7280">7.4</text>
          <text x="4" y="103" fontSize="9" fill="#6B7280">3.2</text>
        </svg>
      </div>

      <div className="pain-x-axis">
        <span>Mar 1</span>
        <span>Mar 7</span>
        <span>Mar 14</span>
        <span>Mar 21</span>
        <span>Mar 27</span>
      </div>

      <div className="pain-insight">
        🎉 Your pain score dropped{' '}
        <strong style={{ color: 'var(--accent)' }}>57%</strong> this month. Neck pain leads the
        improvement at <strong style={{ color: 'var(--accent)' }}>−4.1 points</strong>.
      </div>
    </div>
  );
}
