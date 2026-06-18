import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/auth.store';
import { api } from '../lib/api';
import Cursor from './Cursor';

const NAV_MAIN = [
  { icon: '📊', label: 'Dashboard',   href: '/dashboard' },
  { icon: '🏃', label: 'Exercises',   href: '/exercises', badge: '50+' },
  { icon: '📅', label: 'Schedule',    href: '/schedule' },
  { icon: '📈', label: 'Progress',    href: '/progress' },
];
const NAV_WELLNESS = [
  { icon: '😣', label: 'Pain Conditions', href: '/pain-conditions' },
  { icon: '🏅', label: 'Badges',       href: '/badges' },
  { icon: '👥', label: 'Team',         href: '/team' },
];
const NAV_ACCOUNT = [
  { icon: '⚙️', label: 'Settings', href: '/settings' },
  { icon: '💎', label: 'Upgrade',  href: '/settings?tab=billing' },
];

function NavSection({ label, items }: { label: string; items: typeof NAV_MAIN }) {
  const { pathname } = useLocation();
  return (
    <>
      <div className="sb-section-label">{label}</div>
      <ul className="sb-nav">
        {items.map(item => (
          <li key={item.label}>
            <Link to={item.href} className={pathname.startsWith(item.href) ? 'active' : ''}>
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function Sidebar({ streakDays, displayName, plan }: {
  streakDays: number; displayName: string; plan: string
}) {
  const initials = displayName ? displayName.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : 'U';
  const planLabel = plan ? plan.charAt(0).toUpperCase() + plan.slice(1) + ' Plan' : 'Free Plan';

  return (
    <aside className="sidebar">
      <Link to="/" className="sb-logo" style={{ textDecoration: 'none', color: 'inherit' }}>
        Micro<span>Move</span>
      </Link>

      <div className="sb-streak-banner">
        <div className="sb-streak-fire">🔥</div>
        <div>
          <div className="sb-streak-num streak-n">{streakDays}</div>
          <div className="sb-streak-label">Day Streak</div>
        </div>
      </div>

      <NavSection label="Main"     items={NAV_MAIN}     />
      <NavSection label="Wellness" items={NAV_WELLNESS}  />
      <NavSection label="Account"  items={NAV_ACCOUNT}   />

      <div className="sb-bottom">
        <div className="sb-user">
          <div className="sb-avatar sb-av">{initials}</div>
          <div>
            <div className="sb-user-name sb-un">{displayName}</div>
            <div className="sb-user-plan">{planLabel} ✦</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function Topbar({ displayName, scheduleCount }: { displayName: string; scheduleCount: number }) {
  const location = useLocation();
  const navigate = useNavigate();
  const h = new Date().getHours();
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  const handleExport = () => window.print();
  const handleStartBreak = () => navigate('/schedule');
  const handleNotifications = () => navigate('/notifications');

  if (location.pathname === '/pain-conditions') {
    return (
      <div className="topbar">
        <div className="topbar-left">
          <h1>Pain Conditions</h1>
          <p>30 desk-related conditions · causes, risk levels & targeted exercise fixes</p>
        </div>
        <div className="topbar-right">
          <button className="tb-btn" onClick={handleExport}>
            <span style={{ fontSize: '.9rem', marginRight: '6px' }}>📋</span> Export My Pain Report
          </button>
          <button className="tb-btn primary" onClick={() => navigate('/schedule')}>
            <span style={{ marginRight: '6px' }}>✨</span> Build My Relief Plan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="topbar">
      <div className="topbar-left">
        <h1>{greeting}, {displayName} 👋</h1>
        <p>{dateStr} · {scheduleCount} break{scheduleCount !== 1 ? 's' : ''} scheduled today</p>
      </div>
      <div className="topbar-right">
        <button className="tb-btn" onClick={handleExport}>📤 Export Report</button>
        <button className="tb-btn primary" onClick={handleStartBreak}>▶ Start Break Now</button>
        <div className="tb-notif" onClick={handleNotifications} style={{ cursor: 'pointer' }}>
          🔔
          <span className="tb-notif-badge">3</span>
        </div>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { user } = useAuthStore();
  const displayName = user?.display_name || '';
  const plan = user?.plan || 'free';

  // We fetch dashboard data to get the streak_days and schedule count for the topbar
  const { data: dashboardData } = useQuery({
    queryKey: ['dashboard-layout-stats'],
    queryFn: () => api.get<any>('/api/dashboard'),
    staleTime: 60_000,
  });

  const streakDays = dashboardData?.stats?.streak_days || 0;
  const scheduleCount = dashboardData?.today_schedule?.length || 0;

  return (
    <div className="dashboard-layout">
      <Cursor />
      <Sidebar streakDays={streakDays} displayName={displayName} plan={plan} />
      <main className="dash-main">
        <Topbar displayName={displayName} scheduleCount={scheduleCount} />
        <div className="dash-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
