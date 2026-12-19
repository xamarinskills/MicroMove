// src/components/Navbar.jsx
import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav>
      <Link to="/" className="nav-logo" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
        <img src="/favicon-32x32.png" alt="MicroMove" style={{ width: '28px', height: '28px', borderRadius: '7px', objectFit: 'cover' }} />
        <span>Micro<span>Move</span></span>
      </Link>
      <ul className="nav-links">
        <li><a href="#features">Features</a></li>
        <li><a href="#exercises">Exercises</a></li>
        <li><Link to="/pricing">Pricing</Link></li>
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
