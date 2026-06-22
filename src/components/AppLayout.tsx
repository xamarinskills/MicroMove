import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/auth.store';
import { api, ROUTES } from '../lib/api';
import Cursor from './Cursor';
import BreakModal from './dashboard/BreakModal';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useDashboardRealtime } from '../hooks/useDashboardRealtime';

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
  useDashboardRealtime();
  const { user } = useAuthStore();
  const displayName = user?.display_name || '';
  const plan = user?.plan || 'free';
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [showFloatingWidget, setShowFloatingWidget] = useState(false);
  const [activeQaNotification, setActiveQaNotification] = useState<any>(null);

  // Load the settings query to access and apply appearance/accessibility preferences
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get<any>('/api/settings'),
    staleTime: 60_000,
  });

  // We fetch dashboard data to get the streak_days and schedule count for the topbar
  const { data: dashboardData } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<any>('/api/dashboard'),
    staleTime: 30_000,
  });

  // Load startSession mutation to trigger break early via keyboard shortcut
  const { mutate: startSession } = useMutation({
    mutationFn: (id: string) => api.patch(ROUTES.DASH.startSession(id), {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  useKeyboardShortcuts({
    active: settings?.accessibility?.keyboard_shortcuts !== false,
    onStartBreak: () => {
      const nextSess = dashboardData?.next_session;
      if (nextSess) {
        startSession(nextSess.id);
      }
    }
  });

  const streakDays = dashboardData?.stats?.streak_days || 0;
  const scheduleCount = dashboardData?.today_schedule?.length || 0;

  useEffect(() => {
    if (!settings) return;

    const appearance = settings.appearance || {};
    const accessibility = settings.accessibility || {};
    const theme = appearance.theme || 'dark';
    const accent = appearance.accent || '#C8F135';
    const fontSize = appearance.font_size || settings.preferences?.font_size || 14;
    const compactLayout = appearance.compact_layout ?? false;
    const animations = appearance.animations ?? true;
    const reduceMotion = accessibility.reduce_motion ?? false;
    const highContrast = accessibility.high_contrast ?? false;

    const root = document.documentElement;

    // 1. Accent Color
    root.style.setProperty('--accent', accent);

    // 2. Font Size
    root.style.fontSize = `${fontSize}px`;

    // 3. Compact Layout
    if (compactLayout) {
      root.classList.add('compact-mode');
    } else {
      root.classList.remove('compact-mode');
    }

    // 4. Reduce Motion / Animations Disabled
    if (!animations || reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }

    // 5. High Contrast Mode
    if (highContrast) {
      root.classList.add('high-contrast-mode');
    } else {
      root.classList.remove('high-contrast-mode');
    }

    // 6. Theme Switching
    const applyTheme = (currentTheme: 'dark' | 'light') => {
      if (currentTheme === 'light') {
        root.classList.add('light-theme');
        root.classList.remove('dark-theme');
      } else {
        root.classList.add('dark-theme');
        root.classList.remove('light-theme');
      }
    };

    if (theme === 'auto') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleSystemThemeChange = (e: MediaQueryListEvent | MediaQueryList) => {
        applyTheme(e.matches ? 'dark' : 'light');
      };
      handleSystemThemeChange(mediaQuery);
      mediaQuery.addEventListener('change', handleSystemThemeChange);
      return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
    } else {
      applyTheme(theme as 'dark' | 'light');
    }
  }, [settings]);

  // Web Audio API soft alert chime synthesizer
  const playChime = () => {
    try {
      const volumeScale = (settings?.preferences?.volume ?? 60) / 100;
      if (volumeScale <= 0) return;
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gainNode.gain.setValueAtTime(0.15 * volumeScale, start);
        gainNode.gain.exponentialRampToValueAtTime(0.001 * volumeScale, start + duration);
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };
      playTone(587.33, audioCtx.currentTime, 0.4); // D5
      playTone(880, audioCtx.currentTime + 0.15, 0.6); // A5
    } catch (e) {
      console.error('Web Audio context not supported or blocked:', e);
    }
  };

  // Listen to PUSH_NOTIFICATION_RECEIVED broadcasted by Service Worker
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'PUSH_NOTIFICATION_RECEIVED') {
        const { title, body } = event.data;
        
        // Fetch setting cache for sound alerts
        const settings: any = queryClient.getQueryData(['settings']);
        const soundEnabled = settings?.notifications?.sound_alerts !== false;

        if (soundEnabled) {
          playChime();
        }

        // Show global toast pop-up
        setActiveQaNotification({
          title,
          message: body,
          icon: '🏃'
        });

        // Dismiss after 6 seconds
        setTimeout(() => {
          setActiveQaNotification(null);
        }, 6000);
      }
    };

    navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleServiceWorkerMessage);
  }, [queryClient]);

  // Listen to local testing custom events dispatched by Settings section
  useEffect(() => {
    const handleQaNotification = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { action, type, title, message, icon, soundEnabled: payloadSoundEnabled } = customEvent.detail || {};

      // Determine sound enabled state: prioritize payload value (real-time toggle), then cache, defaulting to true
      const settings: any = queryClient.getQueryData(['settings']);
      const cachedSoundEnabled = settings?.notifications?.sound_alerts !== false;
      const soundEnabled = payloadSoundEnabled !== undefined ? payloadSoundEnabled : cachedSoundEnabled;

      const playChimeIfEnabled = (force = false) => {
        if (force || soundEnabled) {
          playChime();
        }
      };

      if (action === 'playChime') {
        playChimeIfEnabled(true); // Force play when explicitly clicking "Test Sound Alert"
      } else if (action === 'triggerBrowserNotification') {
        const showNotification = () => {
          const options = {
            body: message || 'Your next break starts in 10 minutes.',
            icon: '/favicon.svg',
            badge: '/favicon.svg'
          };

          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.ready
              .then((registration) => {
                registration.showNotification(title || 'MicroMove Test Notification', options);
                playChimeIfEnabled();
              })
              .catch(() => {
                new Notification(title || 'MicroMove Test Notification', options);
                playChimeIfEnabled();
              });
          } else {
            new Notification(title || 'MicroMove Test Notification', options);
            playChimeIfEnabled();
          }
        };

        if (Notification.permission === 'granted') {
          showNotification();
        } else if (Notification.permission !== 'denied') {
          Notification.requestPermission().then((permission) => {
            if (permission === 'granted') {
              showNotification();
            }
          });
        }
      } else if (type === 'success') {
        setShowSuccessModal(true);
        playChimeIfEnabled();
      } else if (type === 'badge') {
        setShowBadgeModal(true);
        playChimeIfEnabled();
      } else if (type === 'widget') {
        setShowFloatingWidget(true);
        playChimeIfEnabled();
        setTimeout(() => {
          setShowFloatingWidget(false);
        }, 10000);
      } else {
        // Show slide-in toast notification
        setActiveQaNotification({ title, message, icon });
        playChimeIfEnabled();
        setTimeout(() => {
          setActiveQaNotification(null);
        }, 5000);
      }
    };

    window.addEventListener('trigger-qa-notification', handleQaNotification);
    return () => window.removeEventListener('trigger-qa-notification', handleQaNotification);
  }, []);

  const activeSession = dashboardData?.today_schedule?.find((s: any) => s.status === 'in_progress');

  return (
    <div className="dashboard-layout">
      <Cursor enabled={settings?.accessibility?.custom_cursor !== false} />
      <Sidebar streakDays={streakDays} displayName={displayName} plan={plan} />
      <main className="dash-main">
        <Topbar displayName={displayName} scheduleCount={scheduleCount} />
        <div className="dash-content">
          <Outlet />
        </div>
      </main>

      {/* ─── Simulated Floating Toast Notification ─── */}
      {activeQaNotification && (
        <div className="qa-toast-notification">
          <div className="qa-toast-icon">{activeQaNotification.icon}</div>
          <div className="qa-toast-content">
            <div className="qa-toast-title">{activeQaNotification.title}</div>
            <div className="qa-toast-msg">{activeQaNotification.message}</div>
          </div>
          <button className="qa-toast-close" onClick={() => setActiveQaNotification(null)}>✕</button>
        </div>
      )}

      {/* ─── Simulated Pulsing Floating Ball Widget ─── */}
      {showFloatingWidget && (
        <div className="qa-floating-widget-ball" onClick={() => setShowFloatingWidget(false)}>
          <div className="qw-icon">🏃</div>
          <div className="qw-text">
            <strong>Stretch Time</strong>
            <span>Click to start break (Auto-dismisses)</span>
          </div>
        </div>
      )}

      {/* ─── Simulated Badge Unlock Modal ─── */}
      {showBadgeModal && (
        <div className="confirm-ov open" style={{ zIndex: 10000 }} onClick={() => setShowBadgeModal(false)}>
          <div className="confirm-box" style={{ padding: '32px', textAlign: 'center', maxWidth: '380px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: '3rem', animation: 'float 3s ease-in-out infinite' }}>🏆</div>
            <div className="cb-title" style={{ marginTop: '16px' }}>Badge Unlocked!</div>
            <div className="cb-sub" style={{ margin: '8px 0 24px', fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent)' }}>First Step</div>
            <button className="tb-btn primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setShowBadgeModal(false)}>Awesome!</button>
          </div>
        </div>
      )}

      {/* ─── Simulated Success Modal ─── */}
      {showSuccessModal && (
        <div className="confirm-ov open" style={{ zIndex: 10000 }} onClick={() => setShowSuccessModal(false)}>
          <div className="confirm-box" style={{ padding: '32px', textAlign: 'center', maxWidth: '380px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: '3rem' }}>🎉</div>
            <div className="cb-title" style={{ marginTop: '16px' }}>Great Job!</div>
            <div className="cb-sub" style={{ margin: '8px 0 24px' }}>Exercise completed successfully.</div>
            <button className="tb-btn primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setShowSuccessModal(false)}>Continue</button>
          </div>
        </div>
      )}

      {activeSession && (
        <BreakModal
          session={{
            id: activeSession.id,
            title: activeSession.exercise,
            description: activeSession.exercise,
            duration_min: activeSession.duration_secs / 60,
            scheduled_at: new Date().toISOString(),
          } as any}
          isOpen={true}
          onClose={() => {
            api.patch(ROUTES.DASH.completeSession(activeSession.id), { mood_after: null })
              .then(() => {
                queryClient.invalidateQueries({ queryKey: ['dashboard'] });
              });
          }}
          onNext={() => {
            api.patch(ROUTES.DASH.completeSession(activeSession.id), { mood_after: null })
              .then(() => {
                queryClient.invalidateQueries({ queryKey: ['dashboard'] });
              });
          }}
        />
      )}
    </div>
  );
}
