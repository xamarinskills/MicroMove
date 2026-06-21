import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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

function getRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function Topbar({ displayName, scheduleCount }: { displayName: string; scheduleCount: number }) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const h = new Date().getHours();
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  // Fetch notifications
  const { data: notificationsData } = useQuery({
    queryKey: ['notifications-topbar'],
    queryFn: () => api.get<any>('/api/notifications'),
    refetchInterval: 15000, // Poll every 15s for updates
  });

  const notifications = notificationsData?.notifications || [];
  const unreadCount = notificationsData?.unreadCount || 0;

  // Mark all as read mutation
  const markAllReadMutation = useMutation({
    mutationFn: () => api.post('/api/notifications/read-all', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-topbar'] });
    }
  });

  // Mark single as read mutation
  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/notifications/${id}/read`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-topbar'] });
    }
  });

  const handleMarkAllRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    markAllReadMutation.mutate();
  };

  const handleNotificationClick = (id: string, url: string) => {
    markReadMutation.mutate(id);
    setShowDropdown(false);
    navigate(url);
  };

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleExport = () => window.print();
  const handleStartBreak = () => navigate('/schedule');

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
        
        <div className="tb-notif-container" ref={dropdownRef}>
          <div className="tb-notif" onClick={() => setShowDropdown(!showDropdown)} style={{ cursor: 'pointer' }}>
            🔔
            {unreadCount > 0 && <span className="tb-notif-badge">{unreadCount}</span>}
          </div>

          {showDropdown && (
            <div className="tb-notif-dropdown animate-fade-in">
              <div className="tb-notif-header">
                <h3>Notifications</h3>
                {unreadCount > 0 && (
                  <button className="tb-notif-mark-read" onClick={handleMarkAllRead}>
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="tb-notif-list">
                {notifications.length === 0 ? (
                  <div className="tb-notif-empty">No notifications yet</div>
                ) : (
                  notifications.slice(0, 5).map((notif: any) => (
                    <div 
                      key={notif.id} 
                      className={`tb-notif-item ${notif.status === 'unread' ? 'unread' : ''}`}
                      onClick={() => handleNotificationClick(notif.id, notif.url)}
                    >
                      <div className="tb-notif-item-icon">
                        {notif.type === 'break' ? '🏃' :
                         notif.type === 'hydration' ? '💧' :
                         notif.type === 'posture' ? '🪑' :
                         notif.type === 'badge' ? '🏅' :
                         notif.type === 'streak' ? '🔥' : '🔔'}
                      </div>
                      <div className="tb-notif-item-content">
                        <div className="tb-notif-item-title">{notif.title}</div>
                        <div className="tb-notif-item-msg">{notif.message}</div>
                        <div className="tb-notif-item-time">{getRelativeTime(new Date(notif.created_at))}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="tb-notif-footer" onClick={() => { setShowDropdown(false); navigate('/notifications'); }}>
                View all notifications
              </div>
            </div>
          )}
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
