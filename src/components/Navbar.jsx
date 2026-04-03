// src/components/Navbar.jsx

import { useState } from 'react';
import AuthModal from './AuthModal';

export default function Navbar() {
  const [showAuth, setShowAuth] = useState(false);

  return (
    <>
      <nav>
        <div className="nav-logo">Micro<span>Move</span></div>
        <ul className="nav-links">
          <li><a href="#features">Features</a></li>
          <li><a href="#exercises">Exercises</a></li>
          <li><a href="#pricing">Pricing</a></li>
          <li><a href="#teams">For Teams</a></li>
        </ul>
        <button className="nav-cta" onClick={() => setShowAuth(true)}>
          Start Free →
        </button>
      </nav>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </>
  );
}
