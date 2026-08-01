import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard,
  Dumbbell,
  Calendar,
  TrendingUp,
  Trophy,
  Award,
  Users,
  User,
  Settings,
  ChevronLeft,
} from 'lucide-react';
import './Sidebar.css';

interface SidebarProps {
  streakDays?: number;
  displayName?: string;
  plan?: string;
}

interface NavItemData {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
  badge?: string;
  pulseBadge?: string;
}

const MENU_ITEMS: NavItemData[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Exercise Library', href: '/exercises', icon: Dumbbell, badge: '50+' },
  { label: 'Schedule', href: '/schedule', icon: Calendar },
  { label: 'Progress', href: '/progress', icon: TrendingUp },
];

const ENGAGEMENT_ITEMS: NavItemData[] = [
  { label: 'Challenges', href: '/challenges', icon: Trophy, pulseBadge: '3' },
  { label: 'Badges', href: '/badges', icon: Award },
];

const WORKSPACE_ITEMS: NavItemData[] = [
  { label: 'Team Admin', href: '/team', icon: Users },
  { label: 'My Profile', href: '/settings?tab=profile', icon: User },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export default function Sidebar({ streakDays = 0, displayName = 'User', plan = 'Pro' }: SidebarProps) {
  const location = useLocation();
  const reducedMotion = useReducedMotion();

  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('micromove_sidebar_collapsed') === 'true';
  });

  // Sync collapsed state to CSS variable --sidebar-w and localStorage
  useEffect(() => {
    localStorage.setItem('micromove_sidebar_collapsed', String(isCollapsed));
    const layout = document.querySelector('.dashboard-layout') as HTMLElement;
    if (layout) {
      layout.style.setProperty('--sidebar-w', isCollapsed ? '76px' : '240px');
    }
  }, [isCollapsed]);

  const initials = displayName
    ? displayName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  const planLabel = plan ? plan.charAt(0).toUpperCase() + plan.slice(1) : 'Pro';

  const sidebarVariants = {
    expanded: { width: 240 },
    collapsed: { width: 76 },
  };

  const transitionConfig = reducedMotion
    ? { duration: 0 }
    : { duration: 0.42, ease: [0.16, 1, 0.3, 1] as const };

  return (
    <motion.aside
      className={`sb-mission-control sidebar ${isCollapsed ? 'is-collapsed' : 'is-expanded'}`}
      initial={false}
      animate={isCollapsed ? 'collapsed' : 'expanded'}
      variants={sidebarVariants}
      transition={transitionConfig}
    >
      {/* ── 1. HEADER ── */}
      <div className="sb-header">
        <Link to="/dashboard" className="sb-brand-link">
          <div className="sb-logo-mark">
            <span>M</span>
          </div>
          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.div
                className="sb-brand-meta"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2 }}
              >
                <span className="sb-brand-title">
                  Micro<span>Move</span>
                </span>
                <span className="sb-brand-subtitle">MISSION CONTROL</span>
              </motion.div>
            )}
          </AnimatePresence>
        </Link>
      </div>

      {/* ── 2. NAV SECTIONS ── */}
      <div className="sb-nav-scroll">
        {/* MENU */}
        <NavSectionGroup
          label="MENU"
          ghostChar="M"
          items={MENU_ITEMS}
          isCollapsed={isCollapsed}
          currentPath={location.pathname + location.search}
          reducedMotion={!!reducedMotion}
        />

        <div className="sb-nav-divider" />

        {/* ENGAGEMENT */}
        <NavSectionGroup
          label="ENGAGEMENT"
          ghostChar="E"
          items={ENGAGEMENT_ITEMS}
          isCollapsed={isCollapsed}
          currentPath={location.pathname + location.search}
          reducedMotion={!!reducedMotion}
        />

        <div className="sb-nav-divider" />

        {/* WORKSPACE */}
        <NavSectionGroup
          label="WORKSPACE"
          ghostChar="W"
          items={WORKSPACE_ITEMS}
          isCollapsed={isCollapsed}
          currentPath={location.pathname + location.search}
          reducedMotion={!!reducedMotion}
        />
      </div>

      {/* ── 3. CONCAVE NOTCH COLLAPSE TOGGLE ── */}
      <div className="sb-notch-anchor">
        <svg width="24" height="72" viewBox="0 0 24 72" fill="none" className="sb-notch-svg">
          <path d="M0 0 C14 0 22 16 22 36 C22 56 14 72 0 72 Z" fill="#0C0F18" />
          <path
            d="M0 0 C14 0 22 16 22 36 C22 56 14 72 0 72"
            stroke="rgba(200, 241, 53, 0.16)"
            strokeWidth="1"
            fill="none"
          />
        </svg>
        <motion.button
          className="sb-notch-btn"
          onClick={() => setIsCollapsed(!isCollapsed)}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft
            size={14}
            className="sb-notch-arrow"
            style={{
              transform: isCollapsed ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: reducedMotion ? 'none' : 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </motion.button>
      </div>

      {/* ── 4. BOTTOM PROFILE CARD ── */}
      <div className="sb-profile-footer">
        <Link to="/settings?tab=profile" className="sb-profile-card">
          <div className="sb-avatar">
            <span>{initials}</span>
            <div className="sb-avatar-online" />
          </div>

          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.div
                className="sb-profile-details"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.18 }}
              >
                <div className="sb-profile-name">{displayName}</div>
                <div className="sb-profile-meta">
                  <span className="sb-profile-plan">{planLabel} Plan</span>
                  <span className="sb-profile-dot">•</span>
                  <span className="sb-profile-level">Level 3 🔥</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Link>
      </div>
    </motion.aside>
  );
}

/* ── NAV SECTION GROUP COMPONENT ── */
function NavSectionGroup({
  label,
  ghostChar,
  items,
  isCollapsed,
  currentPath,
  reducedMotion,
}: {
  label: string;
  ghostChar: string;
  items: NavItemData[];
  isCollapsed: boolean;
  currentPath: string;
  reducedMotion: boolean;
}) {
  return (
    <div className="sb-section">
      <div className="sb-section-label-row">
        <AnimatePresence mode="wait">
          {isCollapsed ? (
            <motion.span
              key="ghost"
              className="sb-ghost-label"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {ghostChar}
            </motion.span>
          ) : (
            <motion.span
              key="full"
              className="sb-full-label"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.15 }}
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <ul className="sb-nav-list">
        {items.map((item) => {
          const Icon = item.icon;
          let isActive = false;
          if (item.href.includes('tab=')) {
            isActive = currentPath.includes(item.href);
          } else {
            const basePath = currentPath.split('?')[0];
            isActive = basePath === item.href || (item.href !== '/dashboard' && basePath.startsWith(item.href));
          }

          return (
            <li key={item.label} className="sb-nav-item-wrap">
              <Link
                to={item.href}
                className={`sb-nav-row ${isActive ? 'active' : ''}`}
                title={isCollapsed ? item.label : undefined}
              >
                {/* Active Indicator Bar bleeding past sidebar right edge */}
                {isActive && (
                  <motion.div
                    layoutId="sidebarActiveBleedBar"
                    className="sb-active-bleed-bar"
                    transition={
                      reducedMotion
                        ? ({ duration: 0 } as any)
                        : { type: 'spring', stiffness: 380, damping: 30 }
                    }
                  />
                )}

                <span className="sb-nav-icon">
                  <Icon size={17} />
                </span>

                {!isCollapsed && (
                  <motion.span
                    className="sb-nav-label"
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -6 }}
                    transition={{ duration: 0.18 }}
                  >
                    {item.label}
                  </motion.span>
                )}

                {item.badge && !isCollapsed && (
                  <span className="sb-nav-badge static">{item.badge}</span>
                )}

                {item.pulseBadge && (
                  <span className={`sb-nav-badge pulse ${isCollapsed ? 'collapsed-badge' : ''}`}>
                    {item.pulseBadge}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
