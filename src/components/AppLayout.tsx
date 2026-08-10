import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion, Variants } from 'framer-motion';
import { springToken, transitionFast } from '../lib/motionTokens';
import { useAuthStore } from '../store/auth.store';
import { api, ROUTES } from '../lib/api';
import Cursor from './Cursor';
import AriaAnnouncer from './ui/AriaAnnouncer';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useDashboardRealtime } from '../hooks/useDashboardRealtime';
import PrintableReport from './PrintableReport';
import PremiumSidebar from './Sidebar';
import { slugifyExerciseName } from '../utils/slugify';
import { hexToRgb } from '../utils/hexToRgb';

const MotionLink = motion(Link);

/* ── Nested Topbar Motion Variants ── */
const exportButtonVariants: Variants = {
  initial: { scale: 1, y: 0, boxShadow: '0 0 0 rgba(255,255,255,0)' },
  hover: (reduce: boolean) => reduce ? {} : {
    scale: 1.03,
    y: -1,
    boxShadow: '0 4px 15px rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.2)'
  }
};
const exportIconVariants: Variants = {
  initial: { y: 0 },
  hover: (reduce: boolean) => reduce ? {} : { y: -3, transition: springToken }
};

const startBreakButtonVariants: Variants = {
  initial: { scale: 1, y: 0, boxShadow: '0 0 0 rgba(200,241,53,0)' },
  hover: (reduce: boolean) => reduce ? {} : {
    scale: 1.04,
    y: -4,
    boxShadow: '0 12px 28px rgba(200,241,53,0.4), 0 0 15px rgba(200,241,53,0.2)',
    borderColor: 'rgba(200, 241, 53, 0.6)'
  }
};
const startBreakIconVariants: Variants = {
  initial: { x: 0 },
  hover: (reduce: boolean) => reduce ? {} : { x: 4, transition: springToken }
};

const bellContainerVariants: Variants = {
  initial: { scale: 1 },
  hover: (reduce: boolean) => reduce ? {} : { scale: 1.08, transition: springToken }
};
const bellIconVariants: Variants = {
  initial: { rotate: 0 },
  hover: (reduce: boolean) => reduce ? {} : {
    rotate: [0, -15, 12, -10, 8, -4, 0],
    transition: { duration: 0.5, ease: "easeOut" as const }
  }
};
const badgeVariants: Variants = {
  initial: { scale: 0, boxShadow: '0 0 0 rgba(241,53,140,0)' },
  animate: (reduce: boolean) => reduce ? { scale: 1 } : { scale: 1, boxShadow: '0 0 8px rgba(241,53,140,0.6)' },
  hover: (reduce: boolean) => reduce ? {} : { scale: 1.15, boxShadow: '0 0 14px rgba(241,53,140,0.95)', transition: springToken }
};

const NAV_MAIN = [
  { icon: '📊', label: 'Dashboard', href: '/dashboard' },
  { icon: '🏃', label: 'Exercises', href: '/exercises', badge: '50+' },
  { icon: '📅', label: 'Schedule', href: '/schedule' },
  { icon: '📈', label: 'Progress', href: '/progress' },
];
const NAV_WELLNESS = [
  { icon: '😣', label: 'Pain Conditions', href: '/pain-conditions' },
  { icon: '🏅', label: 'Badges', href: '/badges' },
  { icon: '🏆', label: 'Challenges', href: '/challenges' },
  { icon: '👥', label: 'Team', href: '/team' },
];
const NAV_ACCOUNT = [
  { icon: '⚙️', label: 'Settings', href: '/settings' },
  { icon: '💎', label: 'Upgrade', href: '/settings?tab=billing' },
];

const PAGE_HEADERS: Record<string, { title: string; sub: string }> = {
  '/schedule': { title: 'Schedule & Notifications', sub: 'Control exactly when, how, and how often MicroMove reminds you' },
  '/exercises': { title: 'Exercise Library', sub: '50+ exercises · stretch, strengthen, recover' },
  '/progress': { title: 'Progress', sub: 'Track your momentum and milestones' },
  '/badges': { title: 'Badges', sub: 'Your achievement collection' },
  '/challenges': { title: 'Challenges', sub: 'Push yourself further' },
  '/settings': { title: 'Settings', sub: 'Manage your account and preferences' },
  '/notifications': { title: 'Notifications', sub: 'Your activity feed' },
  '/team': { title: 'Team Admin', sub: 'Manage your team' },
};

function NavSection({ label, items }: { label: string; items: typeof NAV_MAIN }) {
  const { pathname } = useLocation();
  return (
    <>
      <div className="sb-section-label">{label}</div>
      <ul className="sb-nav">
        {items.map(item => (
          <li key={item.label}>
            <MotionLink
              to={item.href}
              className={pathname.startsWith(item.href) ? 'active' : ''}
              whileHover={{ x: 4, background: 'rgba(200,241,53,0.08)' }}
              whileTap={{ scale: 0.98 }}
              transition={springToken}
              style={{ position: 'relative' }}
            >
              {pathname.startsWith(item.href) && (
                <motion.div
                  layoutId="activeSidebarIndicator"
                  className="active-sidebar-line"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="nav-icon" style={{ position: 'relative', zIndex: 1 }}>{item.icon}</span>
              <span style={{ position: 'relative', zIndex: 1 }}>{item.label}</span>
              {item.badge && <span className="nav-badge" style={{ position: 'relative', zIndex: 1 }}>{item.badge}</span>}
            </MotionLink>
          </li>
        ))}
      </ul>
    </>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function LegacySidebar({ streakDays, displayName, plan }: {
  streakDays: number; displayName: string; plan: string
}) {
  const initials = displayName ? displayName.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : 'U';
  const planLabel = plan ? plan.charAt(0).toUpperCase() + plan.slice(1) + ' Plan' : 'Free Plan';

  return (
    <aside className="sidebar">
      <MotionLink
        to="/"
        className="sb-logo"
        style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={transitionFast}
      >
        Micro<span>Move</span>
      </MotionLink>

      <motion.div
        className="sb-streak-banner"
        whileHover={{ scale: 1.02, y: -2, borderColor: 'rgba(200,241,53,0.35)', boxShadow: '0 8px 20px rgba(200,241,53,0.06)' }}
        transition={springToken}
      >
        <div className="sb-streak-fire-container">
          <div className="sb-streak-fire">🔥</div>
          <span className="fire-ember ember-1"></span>
          <span className="fire-ember ember-2"></span>
          <span className="fire-ember ember-3"></span>
          <span className="fire-ember ember-4"></span>
        </div>
        <div>
          <div className="sb-streak-num streak-n">{streakDays}</div>
          <div className="sb-streak-label">Day Streak</div>
        </div>
      </motion.div>

      <NavSection label="Main" items={NAV_MAIN} />
      <NavSection label="Wellness" items={NAV_WELLNESS} />
      <NavSection label="Account" items={NAV_ACCOUNT} />

      <div className="sb-bottom">
        <motion.div
          className="sb-user sb-user-premium"
          whileHover={{ y: -2, scale: 1.01 }}
          transition={springToken}
        >
          <motion.div
            className="sb-avatar sb-av"
            whileHover={{ scale: 1.1, rotate: 5 }}
            transition={springToken}
          >
            {initials}
          </motion.div>
          <div>
            <div className="sb-user-name sb-un">{displayName}</div>
            <div className="sb-user-plan">{planLabel} ✦</div>
          </div>
        </motion.div>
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

function getHourInTimezone(timezone?: string): number {
  if (!timezone) return new Date().getHours();
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      timeZone: timezone,
    });
    const parts = formatter.formatToParts(new Date());
    const hourPart = parts.find(part => part.type === 'hour');
    if (hourPart) {
      return parseInt(hourPart.value, 10);
    }
  } catch (e) {
    // Fallback silently to browser local hours
  }
  return new Date().getHours();
}

function Topbar({ displayName, scheduleCount, timezone }: { displayName: string; scheduleCount: number; timezone?: string }) {
  const location = useLocation();
  if (location.pathname.startsWith('/settings')) {
    return null;
  }
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const h = getHourInTimezone(timezone);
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

  const [isBellHovered, setIsBellHovered] = useState(false);

  if (location.pathname === '/pain-conditions') {
    return (
      <div className="topbar">
        <div className="topbar-left">
          <h1>Pain Conditions</h1>
          <p>30 desk-related conditions · causes, risk levels & targeted exercise fixes</p>
        </div>
        <div className="topbar-right">
          <motion.button
            className="tb-btn tb-btn-premium"
            onClick={handleExport}
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.97 }}
            transition={transitionFast}
          >
            <motion.span whileHover={{ y: -2 }} transition={springToken} style={{ fontSize: '.9rem', marginRight: '6px', display: 'inline-block' }}>📋</motion.span> Export My Pain Report
          </motion.button>
          <motion.button
            className="tb-btn primary tb-btn-premium"
            onClick={() => navigate('/schedule')}
            whileHover={{ scale: 1.03, y: -1, boxShadow: '0 8px 24px rgba(200,241,53,0.35)' }}
            whileTap={{ scale: 0.97 }}
            transition={transitionFast}
          >
            <motion.span
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              style={{ marginRight: '6px', display: 'inline-block' }}
            >
              ✨
            </motion.span> Build My Relief Plan
          </motion.button>
        </div>
      </div>
    );
  }

  const pageHeader = Object.entries(PAGE_HEADERS).find(([path]) =>
    location.pathname.startsWith(path)
  )?.[1];

  const isDashboard = location.pathname === '/dashboard' || location.pathname === '/dashboard/';
  const isExercises = location.pathname.startsWith('/exercises');
  const searchQuery = searchParams.get('search') ?? '';

  const isProgress = location.pathname.startsWith('/progress');

  return (
    <div className={`topbar ${isDashboard ? 'transparent-topbar' : ''} ${isProgress ? 'progress-topbar-flat' : ''}`}>
      <div className="topbar-left" style={{ overflow: 'hidden', flex: isExercises ? '0 0 auto' : undefined }}>
        <motion.div
          key={location.pathname}
          initial={shouldReduceMotion ? {} : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          style={{ width: '100%', display: 'flex', flexDirection: 'column' }}
        >
          {isProgress ? (
            <>
              <motion.h1
                initial={shouldReduceMotion ? {} : { opacity: 0, y: 10, filter: 'blur(2px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
                style={{ fontSize: '20px', fontWeight: 600, color: '#ffffff', margin: 0, lineHeight: 1.2 }}
              >
                Progress Analytics
              </motion.h1>
              <motion.p
                initial={shouldReduceMotion ? {} : { opacity: 0, y: 6, filter: 'blur(2px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
                style={{ fontSize: '13px', color: '#9CA3AF', margin: '3px 0 0', fontWeight: 400 }}
              >
                Track your health journey, movement habits and wellness improvements.
              </motion.p>
            </>
          ) : pageHeader ? (
            <>
              <motion.h1
                initial={shouldReduceMotion ? {} : { opacity: 0, y: 12, filter: 'blur(3px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
              >
                {pageHeader.title}
              </motion.h1>
              <motion.p
                initial={shouldReduceMotion ? {} : { opacity: 0, y: 8, filter: 'blur(2px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
              >
                {pageHeader.sub}
              </motion.p>
            </>
          ) : (
            <>
              <motion.h1
                initial={shouldReduceMotion ? {} : { opacity: 0, y: 12, filter: 'blur(3px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
              >
                {greeting}, {displayName.split(' ')[0]}! 👋
              </motion.h1>
              <motion.p
                initial={shouldReduceMotion ? {} : { opacity: 0, y: 8, filter: 'blur(2px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
              >
                {dateStr} • You've got this!
              </motion.p>
            </>
          )}
        </motion.div>
      </div>



      <div className="topbar-right">
        {isExercises ? (
          <motion.button
            className="tb-btn primary tb-btn-premium"
            onClick={() => window.dispatchEvent(new CustomEvent('trigger-random-break'))}
            initial="initial"
            whileHover="hover"
            whileTap={{ scale: 0.94 }}
            variants={startBreakButtonVariants}
            custom={shouldReduceMotion}
            transition={springToken}
          >
            <motion.span
              custom={shouldReduceMotion}
              variants={startBreakIconVariants}
              style={{ display: 'inline-block', marginRight: '6px' }}
            >
              🎲
            </motion.span>{' '}
            Random Break
          </motion.button>
        ) : isProgress ? (
          <>
            {/* Export Report */}
            <motion.button
              className="tb-btn tb-pill-dark"
              onClick={handleExport}
              whileHover={{ borderColor: '#3A4055' }}
              whileTap={{ scale: 0.97 }}
              transition={transitionFast}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px', flexShrink: 0 }}>
                <rect x="18" y="3" width="3" height="18" rx="1" /><rect x="10.5" y="8" width="3" height="13" rx="1" /><rect x="3" y="13" width="3" height="8" rx="1" />
              </svg>
              Export Report
            </motion.button>

            {/* Download PDF */}
            <motion.button
              className="tb-btn tb-pill-dark"
              onClick={handleExport}
              whileHover={{ borderColor: '#3A4055' }}
              whileTap={{ scale: 0.97 }}
              transition={transitionFast}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px', flexShrink: 0 }}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="12" y1="12" x2="12" y2="18" /><polyline points="9 15 12 18 15 15" />
              </svg>
              Download PDF
            </motion.button>

            {/* This Week Dropdown */}
            <motion.button
              className="tb-btn tb-pill-dark"
              whileHover={{ borderColor: '#3A4055', backgroundColor: 'rgba(58,64,85,0.4)' }}
              whileTap={{ scale: 0.97 }}
              transition={transitionFast}
              style={{ gap: '6px' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              This Week
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.6 }}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </motion.button>
          </>
        ) : (
          <>
            <motion.button
              className="tb-btn tb-btn-premium"
              onClick={handleExport}
              initial="initial"
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              variants={exportButtonVariants}
              custom={shouldReduceMotion}
              transition={transitionFast}
            >
              <motion.span custom={shouldReduceMotion} variants={exportIconVariants} style={{ display: 'inline-block', marginRight: '6px' }}>📤</motion.span> Export Report
            </motion.button>

            <motion.button
              className="tb-btn primary tb-btn-premium"
              onClick={handleStartBreak}
              initial="initial"
              whileHover="hover"
              whileTap={{ scale: 0.94 }}
              variants={startBreakButtonVariants}
              custom={shouldReduceMotion}
              transition={springToken}
            >
              <motion.span
                custom={shouldReduceMotion}
                variants={startBreakIconVariants}
                style={{ display: 'inline-block', marginRight: '6px' }}
              >
                ▶
              </motion.span>{' '}
              Start Break Now
            </motion.button>
          </>
        )}

        <div className="tb-notif-container" ref={dropdownRef}>
          <motion.div
            className="tb-notif"
            onClick={() => setShowDropdown(!showDropdown)}
            style={{ cursor: 'pointer' }}
            initial="initial"
            whileHover="hover"
            whileTap={{ scale: 0.95 }}
            variants={bellContainerVariants}
            custom={shouldReduceMotion}
            onHoverStart={() => setIsBellHovered(true)}
            onHoverEnd={() => setIsBellHovered(false)}
          >
            <motion.span
              style={{ display: 'inline-block' }}
              variants={bellIconVariants}
              custom={shouldReduceMotion}
            >
              🔔
            </motion.span>
            {unreadCount > 0 && (
              isProgress ? (
                <div className="tb-bell-ping-badge">
                  <span className="bell-ping-ring"></span>
                  <span className="bell-ping-dot"></span>
                </div>
              ) : (
                <motion.span
                  className="tb-notif-badge"
                  variants={badgeVariants}
                  initial="initial"
                  animate="animate"
                  custom={shouldReduceMotion}
                >
                  {unreadCount}
                </motion.span>
              )
            )}
          </motion.div>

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

        {/* Start Break Now CTA — progress page only, appears after bell */}
        {isProgress && (
          <motion.button
            className="tb-btn tb-cta-lime"
            onClick={handleStartBreak}
            whileHover={{ backgroundColor: '#D4F55A' }}
            whileTap={{ scale: 0.95 }}
            transition={transitionFast}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '6px', flexShrink: 0 }}>
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Start Break Now
          </motion.button>
        )}
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { pathname } = useLocation();
  useDashboardRealtime();
  const { user } = useAuthStore();
  const displayName = user?.display_name || '';
  const plan = user?.plan || 'free';
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [showFloatingWidget, setShowFloatingWidget] = useState(false);
  const [showBreakAlertModal, setShowBreakAlertModal] = useState(false);
  const [breakAlertData, setBreakAlertData] = useState<{
    exerciseName: string;
    message: string;
    duration: string;
    slug: string;
  } | null>(null);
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
    const colorBlind = accessibility.color_blind ?? false;
    const screenReader = accessibility.screen_reader ?? false;

    const root = document.documentElement;

    // 1. Accent Color
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-rgb', hexToRgb(accent));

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

    // 6. Colour-Blind Safe Mode
    if (colorBlind) {
      root.classList.add('color-blind-safe');
    } else {
      root.classList.remove('color-blind-safe');
    }

    // 7. Screen Reader Enhanced Mode
    if (screenReader) {
      root.classList.add('screen-reader-mode');
    } else {
      root.classList.remove('screen-reader-mode');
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
      } else if (type === 'break_alert' || action === 'triggerBreakAlert' || (title && title.includes('BREAK ALERT'))) {
        setBreakAlertData({
          exerciseName: customEvent.detail?.exerciseName || 'Physiological Sigh',
          message: customEvent.detail?.message || 'Break is starting now! Take 90 seconds to stretch & recharge.',
          duration: customEvent.detail?.exerciseDuration || '90s',
          slug: customEvent.detail?.exerciseSlug || slugifyExerciseName(customEvent.detail?.exerciseName || 'Physiological Sigh'),
        });
        setShowBreakAlertModal(true);
        playChimeIfEnabled();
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
        setActiveQaNotification({ title, message, icon, type });
        playChimeIfEnabled();
        setTimeout(() => {
          setActiveQaNotification(null);
        }, 5000);
      }
    };

    window.addEventListener('trigger-qa-notification', handleQaNotification);
    return () => window.removeEventListener('trigger-qa-notification', handleQaNotification);
  }, []);

  // ── Automatic Break Alert Monitor (15m, 5m, 2m, and 0m before next break) ──
  const triggeredAlertsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const todaySchedule = dashboardData?.today_schedule || [];

    // A4.3: Guard — no alerts on rest days or when schedule is complete
    if (todaySchedule.length === 0) return;

    const nextSession =
      dashboardData?.next_session ||
      todaySchedule.find((s: any) => s.status === 'scheduled' || s.status === 'current' || s.status === 'in_progress');

    if (!nextSession?.scheduled_at) return;

    const sessionId = nextSession.id || nextSession.exercise_slug || 'next';
    const rawScheduledAt = String(nextSession.scheduled_at).replace(' ', 'T');
    const targetTime = new Date(rawScheduledAt).getTime();

    if (isNaN(targetTime)) return;

    const checkInterval = setInterval(() => {
      const now = Date.now();
      const diffMs = targetTime - now;
      const diffSec = Math.floor(diffMs / 1000);

      const exerciseName =
        nextSession.exercise_name ||
        nextSession.title ||
        nextSession.exercise ||
        'Physiological Sigh';
      const slug = nextSession.exercise_slug || nextSession.slug || slugifyExerciseName(exerciseName);
      const duration = `${nextSession.duration_sec || 90}s`;

      const triggerAlert = (milestoneKey: string, alertMessage: string) => {
        if (triggeredAlertsRef.current.has(milestoneKey)) return;
        triggeredAlertsRef.current.add(milestoneKey);

        setBreakAlertData({
          exerciseName,
          message: alertMessage,
          duration,
          slug,
        });
        setShowBreakAlertModal(true);

        const cachedSoundEnabled = settings?.notifications?.sound_alerts !== false;
        if (cachedSoundEnabled) {
          playChime();
        }
      };

      // 1. 15-Minute Alert (between 14m 30s and 15m 30s)
      if (diffSec >= 870 && diffSec <= 930) {
        triggerAlert(
          `${sessionId}_15m`,
          `Upcoming break in 15 minutes! Get ready to stretch & recharge.`
        );
      }
      // 2. 5-Minute Alert (between 4m 30s and 5m 30s)
      else if (diffSec >= 270 && diffSec <= 330) {
        triggerAlert(
          `${sessionId}_5m`,
          `Upcoming break in 5 minutes! Get ready for your movement break.`
        );
      }
      // 3. 2-Minute Alert (between 1m 30s and 2m 30s)
      else if (diffSec >= 90 && diffSec <= 150) {
        triggerAlert(
          `${sessionId}_2m`,
          `Upcoming break in 2 minutes! Almost time for your 90-second stretch.`
        );
      }
      // 4. 0-Minute / Starting Now Alert (between -30s and 30s)
      else if (diffSec >= -30 && diffSec <= 30) {
        triggerAlert(
          `${sessionId}_0m`,
          `Break is starting now! Take 90 seconds to stretch & recharge.`
        );
      }
    }, 1000);

    return () => clearInterval(checkInterval);
  }, [dashboardData, settings]);


  return (
    <div className="dashboard-layout">
      <AriaAnnouncer />
      <Cursor enabled={settings?.accessibility?.custom_cursor !== false} />
      <PremiumSidebar streakDays={streakDays} />
      <main className="dash-main">
        <Topbar displayName={displayName} scheduleCount={scheduleCount} timezone={settings?.profile?.timezone} />
        <div className="dash-content">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            style={{ width: '100%', minHeight: '100%' }}
          >
            <Outlet />
          </motion.div>
        </div>
      </main>

      {/* ─── Simulated Floating Toast Notification ─── */}
      {activeQaNotification && (
        <div className={`qa-toast-notification${activeQaNotification.type === 'critical' ? ' critical' : ''}`}>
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

      {/* ─── Simulated Micromove Break Alert Floating Popup (Bottom Right) ─── */}
      {showBreakAlertModal && (
        <div
          className="break-alert-floating-card"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 10000,
            padding: '22px 24px',
            textAlign: 'left',
            width: '420px',
            maxWidth: 'calc(100vw - 32px)',
            background: 'rgba(14, 21, 33, 0.94)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: '20px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65), 0 0 30px rgba(200, 241, 53, 0.1)',
            animation: 'slideUpFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        >
          {/* Header row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.15rem' }}>⏰</span>
              <span style={{
                color: 'var(--accent, #c8f135)',
                fontSize: '0.78rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase'
              }}>
                MICROMOVE BREAK ALERT
              </span>
            </div>
            <button
              onClick={() => setShowBreakAlertModal(false)}
              style={{
                background: 'none',
                border: 'none',
                color: 'rgba(255, 255, 255, 0.6)',
                fontSize: '1.2rem',
                cursor: 'pointer',
                padding: '2px 6px',
                borderRadius: '6px',
                lineHeight: 1,
                transition: 'color 0.15s'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255, 255, 255, 0.6)')}
            >
              ✕
            </button>
          </div>

          {/* Title */}
          <h3 style={{
            fontSize: '1.4rem',
            fontWeight: 700,
            color: '#ffffff',
            margin: '0 0 6px 0',
            lineHeight: 1.25
          }}>
            {breakAlertData?.exerciseName || 'Physiological Sigh'}
          </h3>

          {/* Message */}
          <p style={{
            fontSize: '0.88rem',
            color: 'rgba(255, 255, 255, 0.72)',
            lineHeight: 1.5,
            margin: '0 0 22px 0'
          }}>
            {breakAlertData?.message || 'Break is starting now! Take 90 seconds to stretch & recharge.'}
          </p>

          {/* Actions row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => {
                setShowBreakAlertModal(false);
                const targetSlug = breakAlertData?.slug || slugifyExerciseName(breakAlertData?.exerciseName || 'seated-cat-cow');
                navigate(`/exercise/${targetSlug}/start`);
              }}
              style={{
                flex: 1,
                background: 'var(--accent, #c8f135)',
                color: '#0a0f1d',
                fontSize: '0.88rem',
                fontWeight: 700,
                padding: '11px 18px',
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                boxShadow: '0 4px 16px rgba(200, 241, 53, 0.35)',
                transition: 'transform 0.15s, box-shadow 0.15s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 6px 22px rgba(200, 241, 53, 0.5)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 16px rgba(200, 241, 53, 0.35)';
              }}
            >
              🏃 Start Break Now ({breakAlertData?.duration || '90s'})
            </button>

            <button
              onClick={async () => {
                setShowBreakAlertModal(false);
                const nextSess =
                  dashboardData?.next_session ||
                  (dashboardData?.today_schedule || []).find(
                    (s: any) => s.status === 'scheduled' || s.status === 'current'
                  );
                if (nextSess?.id) {
                  try {
                    // A4.1: Use the correct /api/schedule endpoint (not /api/dashboard)
                    await api.patch(`/api/schedule/sessions/${nextSess.id}/snooze`, {
                      snooze_min: 10,
                    });
                    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
                  } catch (err) {
                    console.error('Failed to snooze break alert:', err);
                  }
                }
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                color: '#f1f5f9',
                fontSize: '0.88rem',
                fontWeight: 600,
                padding: '11px 20px',
                borderRadius: '9999px',
                cursor: 'pointer',
                transition: 'background 0.15s'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)')}
            >
              Snooze
            </button>
          </div>
        </div>
      )}

      {/* Hidden printable wellness report matching attached designs */}
      <PrintableReport dashboardData={dashboardData} />
    </div>
  );
}
