/**
 * Sidebar.tsx — MicroMove Premium Glassmorphism Sidebar
 * Self-contained single file. Accepts `activeRoute` prop.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useAuthStore } from '../store/auth.store';
import ExitPortalLogout from './auth/ExitPortalLogout';


// ─── Types ────────────────────────────────────────────────────────────────────

interface NavItem {
  emoji: string;
  label: string;
  href: string;
  comingSoon?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

interface SidebarProps {
  activeRoute?: string;
  streakDays?: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const COLLAPSED_W = 72;
const EXPANDED_W = 280;
const MOBILE_BP = 1024;

const SPRING_SIDEBAR = { type: 'spring' as const, stiffness: 300, damping: 30 };
const SPRING_ITEM = { type: 'spring' as const, stiffness: 400, damping: 25 };
const SPRING_NOTCH = { type: 'spring' as const, stiffness: 380, damping: 30 };

// ─── Nav Data ─────────────────────────────────────────────────────────────────

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Main',
    items: [
      { emoji: '🏠', label: 'Dashboard', href: '/dashboard' },
      { emoji: '📚', label: 'Exercise Library', href: '/exercises' },
      { emoji: '📅', label: 'Schedule', href: '/schedule' },
      { emoji: '📊', label: 'Progress', href: '/progress' },
      { emoji: '🩺', label: 'Pain Conditions', href: '/pain-conditions' },
    ],
  },
  {
    title: 'Engagement',
    items: [
      { emoji: '🏆', label: 'Challenges', href: '/challenges' },
      { emoji: '🎖', label: 'Badges', href: '/badges' },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { emoji: '👥', label: 'Team Admin', href: '/team' },
      { emoji: '🔧', label: 'Team Setup', href: '/team/setup' },
      { emoji: '👤', label: 'My Profile', href: '/profile' },
      { emoji: '⚙️', label: 'Settings', href: '/settings' },
    ],
  },
];

// ─── Injected CSS ─────────────────────────────────────────────────────────────

const INJECTED_CSS = `
@keyframes mm-ambient-drift {
  0%   { background-position: 0% 50%;   opacity: 0.18; }
  33%  { background-position: 60% 30%;  opacity: 0.22; }
  66%  { background-position: 100% 70%; opacity: 0.16; }
  100% { background-position: 0% 50%;   opacity: 0.18; }
}
@keyframes mm-pulse-emoji {
  0%, 100% { transform: scale(1);    }
  50%       { transform: scale(1.08); }
}
@keyframes mm-orbit {
  0%   { transform: rotate(0deg)   scale(1);    }
  50%  { transform: rotate(180deg) scale(1.06); }
  100% { transform: rotate(360deg) scale(1);    }
}
.mm-sidebar-scroll::-webkit-scrollbar        { width: 4px; }
.mm-sidebar-scroll::-webkit-scrollbar-track  { background: rgba(255,255,255,0.04); border-radius: 4px; }
.mm-sidebar-scroll::-webkit-scrollbar-thumb  { background: rgba(var(--accent-rgb, 200, 241, 53), 0.4); border-radius: 4px; }
.mm-sidebar-scroll                           { scrollbar-width: thin; scrollbar-color: rgba(var(--accent-rgb, 200, 241, 53), 0.4) rgba(255,255,255,0.04); }
.mm-coming-soon-emoji                        { animation: mm-pulse-emoji 3s ease-in-out infinite; display: inline-block; }
.mm-avatar-orbit {
  position: absolute; inset: -4px; border-radius: 50%;
  border: 1px solid rgba(var(--accent-rgb, 200, 241, 53), 0.2);
  animation: mm-orbit 8s linear infinite;
  pointer-events: none;
}
.mm-active-notch-el {
  position: absolute; right: -1px; top: 50%; transform: translateY(-50%);
  width: 18px; height: 36px; pointer-events: none; z-index: 10; overflow: hidden;
}
.mm-active-notch-el::before {
  content: ''; position: absolute; inset: 0;
  background: var(--mm-notch-bg, #0a0a0e);
  border-radius: 0 50% 50% 0 / 0 18px 18px 0;
}
.floating-ember-spark {
  position: absolute;
  width: 3.5px;
  height: 3.5px;
  border-radius: 50%;
  background: #ff6b35;
  box-shadow: 0 0 4px #ff6b35, 0 0 8px #ff9f1c;
  pointer-events: none;
}
@keyframes fireShake {
  0%, 100% { transform: rotate(-4deg) scale(1); filter: drop-shadow(0 0 6px rgba(255, 107, 53, 0.6)); }
  50%       { transform: rotate(5deg) scale(1.12); filter: drop-shadow(0 0 12px rgba(255, 160, 20, 0.8)); }
}
@media (prefers-reduced-motion: reduce) {
  .mm-coming-soon-emoji { animation: none; }
  .mm-avatar-orbit      { animation: none; }
  .floating-ember-spark { display: none; }
}
`;

// ─── Sub-components ───────────────────────────────────────────────────────────

function UserAvatar({ initials }: { initials: string }) {
  return (
    <div style={{
      width: '40px', height: '40px', borderRadius: '50%',
      background: 'linear-gradient(135deg, rgba(var(--accent-rgb, 200, 241, 53), 0.25), rgba(var(--accent-rgb, 200, 241, 53), 0.08))',
      border: '2px solid var(--accent)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: '15px', fontWeight: 700, color: 'var(--accent)',
      flexShrink: 0, boxShadow: '0 0 12px rgba(var(--accent-rgb, 200, 241, 53), 0.2)',
      position: 'relative',
    }}>
      {initials}
      <span className="mm-avatar-orbit" />
    </div>
  );
}

function SectionHeader({ title, isCollapsed }: { title: string; isCollapsed: boolean }) {
  return (
    <AnimatePresence>
      {!isCollapsed && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="sidebar-section-header"
          style={{
            fontSize: '10px', fontWeight: 600, letterSpacing: '0.12em',
            textTransform: 'uppercase', color: 'var(--muted, rgba(255,255,255,0.35))',
            padding: '24px 20px 8px', overflow: 'hidden',
          }}
        >
          {title}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function NavItemRow({
  item, isActive, isCollapsed, index,
}: { item: NavItem; isActive: boolean; isCollapsed: boolean; index: number }) {
  const prefersReduced = useReducedMotion();

  const labelVariants = {
    expanded: { opacity: 1, x: 0, width: 'auto', transition: { delay: index * 0.03, duration: 0.2, ease: [0.25, 1, 0.5, 1] as const } },
    collapsed: { opacity: 0, x: -10, width: 0, transition: { duration: 0.15, ease: 'easeIn' as const } },
  };

  const badgeVariants = {
    expanded: { opacity: 1, transition: { delay: index * 0.03 + 0.1, duration: 0.2 } },
    collapsed: { opacity: 0, transition: { duration: 0.1 } },
  };

  return (
    <motion.div
      style={{ position: 'relative', margin: '2px 12px' }}
      whileHover={item.comingSoon || prefersReduced ? {} : { scale: 1.02, transition: SPRING_ITEM }}
      whileTap={item.comingSoon || prefersReduced ? {} : { scale: 0.96, transition: { duration: 0.08 } }}
    >
      {/* Active tint bg */}
      {isActive && (
        <motion.div
          layoutId="mm-active-bg"
          transition={SPRING_NOTCH}
          style={{
            position: 'absolute', inset: 0, borderRadius: '14px',
            background: 'rgba(var(--accent-rgb, 200, 241, 53), 0.12)',
            boxShadow: '0 0 20px rgba(var(--accent-rgb, 200, 241, 53), 0.08)',
          }}
        />
      )}

      {/* Left accent bar */}
      {isActive && (
        <motion.div
          layoutId="mm-active-accent"
          transition={SPRING_NOTCH}
          style={{
            position: 'absolute', left: 0, top: '20%', bottom: '20%',
            width: '3px', borderRadius: '0 3px 3px 0',
            background: 'var(--accent)', zIndex: 5,
          }}
        />
      )}


      {/* Nav link */}
      <Link
        to={item.comingSoon ? '#' : item.href}
        onClick={e => item.comingSoon && e.preventDefault()}
        style={{ textDecoration: 'none', display: 'block' }}
      >
        <motion.div
          style={{
            display: 'flex', alignItems: 'center', height: '42px',
            padding: isCollapsed ? '0' : '0 16px',
            borderRadius: '14px',
            justifyContent: isCollapsed ? 'center' : 'flex-start',
            cursor: item.comingSoon ? 'default' : 'pointer',
            position: 'relative', zIndex: 2,
            opacity: item.comingSoon ? 0.45 : 1,
          }}
        >
          {/* Hover overlay */}
          {!isActive && !item.comingSoon && (
            <motion.div
              style={{ position: 'absolute', inset: 0, borderRadius: '14px', background: 'rgba(255,255,255,0)' }}
              whileHover={{ background: 'rgba(255,255,255,0.04)', transition: { duration: 0.2 } }}
            />
          )}

          {/* Emoji */}
          <span
            className={item.comingSoon ? 'mm-coming-soon-emoji' : undefined}
            title={isCollapsed ? item.label : undefined}
            style={{
              fontSize: '20px', lineHeight: 1, flexShrink: 0,
              marginRight: isCollapsed ? 0 : '12px',
              transition: 'margin 0.2s ease', position: 'relative', zIndex: 1,
              filter: isActive ? 'drop-shadow(0 0 4px rgba(var(--accent-rgb, 200, 241, 53), 0.6))' : undefined,
            }}
          >
            {item.emoji}
          </span>

          {/* Label */}
          <motion.div
            variants={labelVariants}
            animate={isCollapsed ? 'collapsed' : 'expanded'}
            initial={false}
            style={{
              overflow: 'hidden', whiteSpace: 'nowrap',
              display: 'flex', alignItems: 'baseline', gap: '6px',
              position: 'relative', zIndex: 1,
            }}
          >
            <span
              className="sidebar-nav-label"
              style={{
                fontSize: '14px', fontWeight: 500,
                color: isActive ? 'var(--accent)' : 'var(--muted, rgba(255,255,255,0.65))',
                transition: 'color 0.2s ease',
              }}
            >
              {item.label}
            </span>
            {item.comingSoon && (
              <motion.span variants={badgeVariants} style={{
                fontSize: '11px', fontWeight: 400,
                color: 'rgba(255,255,255,0.3)', whiteSpace: 'nowrap', flexShrink: 0,
              }}>
                (Coming soon)
              </motion.span>
            )}
          </motion.div>
        </motion.div>
      </Link>
    </motion.div>
  );
}

function ToggleBtn({ isCollapsed, onClick }: { isCollapsed: boolean; onClick: () => void }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.1, backgroundColor: 'rgba(var(--accent-rgb, 200, 241, 53), 0.16)' }}
      whileTap={{ scale: 0.93 }}
      transition={SPRING_ITEM}
      style={{
        width: '32px', height: '32px', borderRadius: '10px',
        border: '1px solid var(--border, rgba(255,255,255,0.08))',
        background: 'var(--card2, rgba(255,255,255,0.04))',
        color: 'var(--text)',
        cursor: 'pointer', display: 'flex', alignItems: 'center',
        justifyContent: 'center', flexShrink: 0, outline: 'none',
      }}
      className="sidebar-toggle-btn"
      aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      {/* Right chevron (expand) when collapsed, Left chevron (collapse) when expanded */}
      <svg
        width="16" height="16" viewBox="0 0 24 24"
        fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        style={{ transform: isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)', transition: 'transform 0.3s ease' }}
      >
        <polyline points="9 18 15 12 9 6" />
      </svg>
    </motion.button>
  );
}

// ─── Panel Body (reused for desktop & mobile) ─────────────────────────────────

function SidebarBody({
  isOpen, pathname, displayName, planLabel, initials, streakDays,
  onClose, onToggle,
}: {
  isOpen: boolean; pathname: string;
  displayName: string; planLabel: string; initials: string;
  streakDays: number;
  onClose?: () => void;
  onToggle?: () => void;
}) {
  const prefersReduced = useReducedMotion();


  return (
    <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Ambient glow */}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0,
        background: 'radial-gradient(ellipse 120% 80% at 30% 20%, rgba(var(--accent-rgb, 200, 241, 53), 0.10) 0%, transparent 65%), radial-gradient(ellipse 80% 60% at 70% 80%, rgba(var(--accent-rgb, 200, 241, 53), 0.05) 0%, transparent 60%)',
        backgroundSize: '200% 200%',
        animation: prefersReduced ? 'none' : 'mm-ambient-drift 20s ease-in-out infinite',
      }} />

      {/* Header row: logo + toggle/close button */}
      <div style={{
        display: 'flex', alignItems: 'center',
        justifyContent: isOpen ? 'space-between' : 'center',
        padding: '20px 16px 16px', flexShrink: 0, position: 'relative', zIndex: 1,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img
            src="/favicon-32x32.png"
            alt="MicroMove"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '7px',
              objectFit: 'cover',
              flexShrink: 0,
              boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
            }}
          />
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
                className="sidebar-logo-text"
                style={{ fontFamily: 'var(--font-display, "Inter", sans-serif)', fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.03em', color: 'var(--text, #ffffff)', whiteSpace: 'nowrap' }}
              >
                Micro<span style={{ color: 'var(--accent)' }}>Move</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Desktop toggle button (inside header) */}
        {onToggle && (
          <ToggleBtn isCollapsed={!isOpen} onClick={onToggle} />
        )}

        {/* Mobile close button */}
        {onClose && (
          <motion.button onClick={onClose} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.93 }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '6px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </motion.button>
        )}
      </div>

      {/* Divider */}
      <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '0 16px 8px', flexShrink: 0, position: 'relative', zIndex: 1 }} />

      {/* Day Streak banner */}
      <AnimatePresence>
        {isOpen && streakDays >= 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, height: 'auto', marginBottom: '4px' }}
            exit={{ opacity: 0, height: 0, marginBottom: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            style={{ overflow: 'hidden', position: 'relative', zIndex: 1, padding: '0 12px' }}
          >
            <motion.div
              whileHover={{ scale: 1.02, y: -1, borderColor: 'rgba(var(--accent-rgb, 200, 241, 53), 0.35)', boxShadow: '0 8px 20px rgba(var(--accent-rgb, 200, 241, 53), 0.06)' }}
              transition={SPRING_ITEM}
              style={{
                background: 'linear-gradient(135deg, rgba(var(--accent-rgb, 200, 241, 53), 0.10), rgba(var(--accent-rgb, 200, 241, 53), 0.04))',
                border: '1px solid rgba(var(--accent-rgb, 200, 241, 53), 0.2)',
                borderRadius: '12px', padding: '10px 12px',
                display: 'flex', alignItems: 'center', gap: '10px',
              }}
            >
              {/* Flame container with bioluminescent floating-ember-sparks */}
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: '28px', height: '28px' }}>
                <span style={{ fontSize: '1.4rem', lineHeight: 1, animation: 'fireShake 1.5s ease-in-out infinite', display: 'inline-block', position: 'relative', zIndex: 2 }}>🔥</span>

                {/* Radiant flame glow aura behind emoji */}
                <div
                  style={{
                    position: 'absolute',
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(255, 107, 53, 0.4) 0%, rgba(255, 160, 20, 0.15) 60%, transparent 100%)',
                    filter: 'blur(3px)',
                    animation: 'mm-pulse-emoji 2s ease-in-out infinite',
                    zIndex: 1,
                    pointerEvents: 'none',
                  }}
                />

                {/* Bioluminescent floating ember sparks */}
                {[...Array(4)].map((_, i) => (
                  <motion.span
                    key={i}
                    className="floating-ember-spark"
                    initial={{ y: 2, x: 0, opacity: 0.9, scale: 1 }}
                    animate={{
                      y: -18 - (i % 2 === 0 ? 6 : 10),
                      x: (i % 2 === 0 ? 1 : -1) * (4 + i * 3),
                      opacity: 0,
                      scale: 0.3,
                    }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.2 + i * 0.25,
                      delay: i * 0.25,
                      ease: 'easeOut',
                    }}
                    style={{
                      left: '50%',
                      bottom: '18px',
                      zIndex: 3,
                    }}
                  />
                ))}
              </div>

              <div>
                <div style={{ fontFamily: 'var(--font-display, "Inter", sans-serif)', fontSize: '1.3rem', fontWeight: 800, letterSpacing: '-0.04em', color: 'var(--accent)', lineHeight: 1 }}>{streakDays}</div>
                <div className="sidebar-subtext" style={{ fontSize: '0.68rem', color: 'var(--muted, rgba(255,255,255,0.5))', marginTop: '2px' }}>Day Streak</div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scrollable nav */}
      <div className="mm-sidebar-scroll" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', paddingBottom: '8px', position: 'relative', zIndex: 1 }}>
        {NAV_SECTIONS.map(section => (
          <div key={section.title}>
            <SectionHeader title={section.title} isCollapsed={!isOpen} />
            {section.items.map((item, i) => (
              <NavItemRow
                key={item.href}
                item={item}
                isActive={
                  !item.comingSoon &&
                  item.href !== '#' &&
                  (pathname === item.href ||
                    (item.href !== '/team' && pathname.startsWith(item.href + '/')))
                }
                isCollapsed={!isOpen}
                index={i}
              />
            ))}
          </div>
        ))}


      </div>

      {/* Profile card */}
      <div style={{ padding: '12px 16px 16px', flexShrink: 0, position: 'relative', zIndex: 1 }}>
        <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', marginBottom: '12px' }} />
        <motion.div
          whileHover={{ y: -2, scale: 1.01, transition: SPRING_ITEM }}
          className="sidebar-profile-card"
          style={{
            background: 'var(--card2, rgba(255,255,255,0.03))', border: '1px solid var(--border, rgba(255,255,255,0.05))',
            borderRadius: '16px', padding: isOpen ? '12px' : '10px 6px',
            display: 'flex', alignItems: 'center', gap: '10px',
            cursor: 'default', overflow: 'visible',
            justifyContent: isOpen ? 'flex-start' : 'center',
            transition: 'padding 0.2s ease',
            position: 'relative',
          }}
        >
          <UserAvatar initials={initials} />
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, x: -8, width: 0 }}
                animate={{ opacity: 1, x: 0, width: 'auto' }}
                exit={{ opacity: 0, x: -8, width: 0 }}
                transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
                style={{ overflow: 'hidden', whiteSpace: 'nowrap', minWidth: 0, flex: 1 }}
              >
                <div className="sidebar-profile-name" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text, #ffffff)', lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {displayName}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent)', flexShrink: 0, boxShadow: '0 0 6px rgba(var(--accent-rgb, 200, 241, 53), 0.6)', display: 'inline-block' }} />
                  <span style={{ fontSize: '11px', fontWeight: 500, color: 'rgba(var(--accent-rgb, 200, 241, 53), 0.9)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {planLabel} ✦
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* MicroMove Cinematic Exit Portal Logout Control */}
          <ExitPortalLogout isSidebarCollapsed={!isOpen} />
        </motion.div>
      </div>
    </div>
  );
}

// ─── Glassmorphism surface styles ─────────────────────────────────────────────

const GLASS_STYLES: React.CSSProperties = {
  backdropFilter: 'blur(24px) saturate(180%)',
  WebkitBackdropFilter: 'blur(24px) saturate(180%)',
};

// ─── Main Export ──────────────────────────────────────────────────────────────

export default function Sidebar({ activeRoute, streakDays }: SidebarProps) {
  const location = useLocation();
  const { user } = useAuthStore();

  const pathname = activeRoute ?? location.pathname;
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  // User info
  const displayName = user?.display_name || 'User';
  const plan = user?.plan || 'free';
  const initials = displayName.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
  const planLabel = plan ? plan.charAt(0).toUpperCase() + plan.slice(1) + ' Plan' : 'Free Plan';

  // Responsive
  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < MOBILE_BP;
      setIsMobile(mobile);
      if (mobile) { setIsCollapsed(true); setDrawerOpen(false); }
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Close drawer on navigation
  useEffect(() => { if (isMobile) setDrawerOpen(false); }, [pathname, isMobile]);

  const handleOverlayClick = useCallback((e: React.MouseEvent) => {
    if (e.target === overlayRef.current) setDrawerOpen(false);
  }, []);

  const isOpen = isMobile ? drawerOpen : !isCollapsed;

  // Sync --sidebar-w CSS var on BOTH .dashboard-layout and :root
  // so every page (Dashboard, Settings, Schedule…) responds to collapse/expand
  useEffect(() => {
    const w = isMobile ? '0px' : (isOpen ? `${EXPANDED_W}px` : `${COLLAPSED_W}px`);
    // .dashboard-layout drives dash-main margin on inner pages
    const layout = document.querySelector('.dashboard-layout') as HTMLElement | null;
    if (layout) layout.style.setProperty('--sidebar-w', w);
    // :root drives Settings page (.settings-wrapper) and any other fixed panels
    document.documentElement.style.setProperty('--sidebar-w', w);
  }, [isOpen, isMobile]);

  const bodyProps = { isOpen, pathname, displayName, planLabel, initials, streakDays: streakDays ?? 0 };

  return (
    <>
      <style>{INJECTED_CSS}</style>

      {/* ── MOBILE: hamburger + overlay drawer ── */}
      {isMobile && (
        <>
          {/* Hamburger button */}
          <motion.button
            onClick={() => setDrawerOpen(v => !v)}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_ITEM}
            style={{
              position: 'fixed', top: '16px', left: '16px', zIndex: 300,
              width: '44px', height: '44px', borderRadius: '12px',
              background: 'rgba(10,10,14,0.85)', backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.08)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              outline: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
            }}
            aria-label="Toggle navigation"
          >
            {drawerOpen
              ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
            }
          </motion.button>

          {/* Backdrop */}
          <AnimatePresence>
            {drawerOpen && (
              <motion.div
                ref={overlayRef}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={handleOverlayClick}
                style={{ position: 'fixed', inset: 0, zIndex: 199, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)' }}
              />
            )}
          </AnimatePresence>

          {/* Drawer */}
          <AnimatePresence>
            {drawerOpen && (
              <motion.aside
                initial={{ x: -EXPANDED_W }} animate={{ x: 0 }} exit={{ x: -EXPANDED_W }}
                transition={SPRING_SIDEBAR}
                style={{ position: 'fixed', top: 0, left: 0, bottom: 0, width: EXPANDED_W, zIndex: 200, ...GLASS_STYLES }}
              >
                <SidebarBody {...bodyProps} onClose={() => setDrawerOpen(false)} />
              </motion.aside>
            )}
          </AnimatePresence>
        </>
      )}

      {/* ── DESKTOP: fixed collapsible sidebar ── */}
      {!isMobile && (
        <motion.aside
          className="sidebar"
          animate={{ width: isOpen ? EXPANDED_W : COLLAPSED_W }}
          transition={SPRING_SIDEBAR}
          style={{ position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 50, minHeight: '100vh', overflow: 'hidden', willChange: 'width', ...GLASS_STYLES }}
        >
          <SidebarBody
            {...bodyProps}
            onToggle={() => setIsCollapsed(v => !v)}
          />
        </motion.aside>
      )}
    </>
  );
}
