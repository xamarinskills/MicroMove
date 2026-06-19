// src/components/Navbar.jsx
import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav>
      <div className="nav-logo">Micro<span>Move</span></div>
      <ul className="nav-links">
        <li><a href="#features">Features</a></li>
        <li><a href="#exercises">Exercises</a></li>
        <li><a href="#pricing">Pricing</a></li>
        <li><a href="#teams">For Teams</a></li>
      </ul>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <Link to="/login" style={{ color: 'var(--text)', fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none' }}>Log in</Link>
        <Link to="/signup" className="nav-cta" style={{ textDecoration: 'none' }}>
          Start Free →
        </Link>
      </div>
    </nav>
  );
}
