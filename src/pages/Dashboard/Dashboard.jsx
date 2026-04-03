import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import './Dashboard.css';
import Cursor from '../../components/Cursor';
import AppSidebar from '../../components/shared/AppSidebar';
import Topbar from './components/Topbar';
import LiveBreakBanner from './components/LiveBreakBanner';
import KPICards from './components/KPICards';
import WeeklyChart from './components/WeeklyChart';
import PainChart from './components/PainChart';
import HealthScoreRing from './components/HealthScoreRing';
import StreakCalendar from './components/StreakCalendar';
import TodaySchedule from './components/TodaySchedule';
import ActivityLog from './components/ActivityLog';
import PainTracker from './components/PainTracker';

function OnboardingChecklist() {
  const [complete, setComplete] = useState(false);
  const [data, setData] = useState(null);

  useEffect(() => {
    const isComplete = localStorage.getItem('onboarding_complete') === 'true';
    const savedData = localStorage.getItem('onboarding_data');
    setComplete(isComplete);
    if (savedData) setData(JSON.parse(savedData));
  }, []);

  if (complete) return null;

  const step = data ? 2 : 1; // Simplified logic

  return (
    <div className="onboard-card">
      <div className="onboard-card-glow"></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
        <div className="onboard-icon">🚀</div>
        <div style={{ flex: 1 }}>
          <div className="onboard-title">Complete Your Setup</div>
          <div className="onboard-sub">
            {data ? `Welcome back, ${data.name}! Finish Step 2 to personalize your pain relief.` : 'Tell us where it hurts to unlock targeted exercise breaks.'}
          </div>
        </div>
        <Link to="/onboarding" className="onboard-btn">
          {data ? 'Resume Step 2 →' : 'Start Setup →'}
        </Link>
      </div>
      <div className="onboard-prog-bg">
        <div className="onboard-prog-fill" style={{ width: `${(step / 4) * 100}%` }}></div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <div className="dashboard-layout">
      <Cursor />
      <AppSidebar />

      <main className="dash-main">
        <Topbar />

        <div className="dash-content">
          {/* Live Break Countdown Banner */}
          <LiveBreakBanner />

          {/* Onboarding Checklist */}
          <OnboardingChecklist />

          {/* KPI Stats Row */}
          <KPICards />

          {/* Main 2-Column Grid */}
          <div className="main-grid">
            {/* Left Column: Charts */}
            <div className="main-grid-left">
              <WeeklyChart />
              <PainChart />
            </div>

            {/* Right Column: Score + Calendar + Schedule */}
            <div className="main-grid-right">
              <HealthScoreRing />
              <StreakCalendar />
              <TodaySchedule />
            </div>
          </div>

          {/* Bottom Row: Activity + Pain Tracker */}
          <div className="activity-row">
            <ActivityLog />
            <PainTracker />
          </div>
        </div>
      </main>
    </div>
  );
}
