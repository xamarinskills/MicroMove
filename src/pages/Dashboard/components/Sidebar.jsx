import { Link } from 'react-router-dom';

const navMain = [
  { icon: '📊', label: 'Dashboard', href: '/dashboard', active: true },
  { icon: '🏃', label: 'Exercises', href: '/exercises', badge: '50+' },
  { icon: '📅', label: 'Schedule', href: '#' },
  { icon: '📈', label: 'Progress', href: '#' },
];

const navWellness = [
  { icon: '😣', label: 'Pain Tracker', href: '#' },
  { icon: '🏅', label: 'Badges', href: '#' },
  { icon: '👥', label: 'Team', href: '#' },
];

const navAccount = [
  { icon: '⚙️', label: 'Settings', href: '#' },
  { icon: '💎', label: 'Upgrade', href: '#' },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <Link to="/" className="sb-logo" style={{ textDecoration: 'none', color: 'inherit' }}>
        Micro<span>Move</span>
      </Link>

      <div className="sb-streak-banner">
        <div className="sb-streak-fire">🔥</div>
        <div>
          <div className="sb-streak-num">14</div>
          <div className="sb-streak-label">Day Streak</div>
        </div>
      </div>

      <NavSection label="Main" items={navMain} />
      <NavSection label="Wellness" items={navWellness} />
      <NavSection label="Account" items={navAccount} />

      <div className="sb-bottom">
        <div className="sb-user">
          <div className="sb-avatar">AK</div>
          <div>
            <div className="sb-user-name">Alex Kim</div>
            <div className="sb-user-plan">Pro Plan ✦</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function NavSection({ label, items }) {
  return (
    <>
      <div className="sb-section-label">{label}</div>
      <ul className="sb-nav">
        {items.map((item) => (
          <li key={item.label}>
            <Link to={item.href} className={item.active ? 'active' : ''}>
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
