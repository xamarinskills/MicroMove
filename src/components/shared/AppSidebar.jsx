import { Link, useLocation } from 'react-router-dom';

const navMain = [
  { icon: '📊', label: 'Dashboard', href: '/dashboard' },
  { icon: '🏃', label: 'Exercise Library', href: '/exercises', badge: '50+' },
  { icon: '📅', label: 'Schedule', href: '/schedule' },
  { icon: '📈', label: 'Progress', href: '/progress' },
  { icon: '🏅', label: 'Badges', href: '/badges', badge: '8' },
];

const navWellness = [
  { icon: '😣', label: 'Pain Conditions', href: '/pain-conditions' },
  { icon: '🏢', label: 'Team Admin', href: '/team', badge: 'HR' },
];

const navAccount = [
  { icon: '⚙️', label: 'Settings', href: '/settings' },
  { icon: '🚀', label: 'Onboarding', href: '/onboarding' },
];

import { useAuth } from '../../hooks/useAuth';

export default function AppSidebar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const displayName = user?.display_name || 'Alex Kim';
  const plan = user?.plan || 'pro';
  const formattedPlan = plan.charAt(0).toUpperCase() + plan.slice(1).replace('_', ' ');

  return (
    <aside className="sidebar">
      <Link to="/" className="sb-logo" style={{ textDecoration: 'none', color: 'inherit' }}>
        Micro<span>Move</span>
      </Link>

      <NavSection label="Main" items={navMain} pathname={pathname} />
      <NavSection label="Wellness" items={navWellness} pathname={pathname} />
      <NavSection label="Account" items={navAccount} pathname={pathname} />

      <div className="sb-bottom">
        <div className="sb-user">
          <div className="sb-avatar">{displayName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}</div>
          <div>
            <div className="sb-user-name">{displayName}</div>
            <div className="sb-user-plan">{formattedPlan} Plan ✦</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function NavSection({ label, items, pathname }) {
  return (
    <>
      <div className="sb-section-label">{label}</div>
      <ul className="sb-nav">
        {items.map((item) => {
          const isActive = item.href !== '#' && pathname.startsWith(item.href);
          return (
            <li key={item.label}>
              <Link to={item.href} className={isActive ? 'active' : ''}>
                <span className="nav-icon">{item.icon}</span>
                {item.label}
                {item.badge && <span className={`nav-badge ${item.badge === 'HR' ? 'nbr' : 'nbg'}`}>{item.badge}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
