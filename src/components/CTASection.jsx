// src/components/CTASection.jsx

import { useState } from 'react';
import AuthModal from './AuthModal';

export default function CTASection() {
  const [showAuth, setShowAuth] = useState(false);

  return (
    <section className="cta-section">
      <div className="cta-glow" />
      <h2 className="cta-title reveal">
        Your body is<br />
        <span style={{ color: 'var(--accent)' }}>asking you to move.</span>
      </h2>
      <p className="cta-sub reveal reveal-delay-1">
        Free forever for individuals. Takes 60 seconds to set up. Start your first streak today.
      </p>
      <div className="cta-buttons reveal reveal-delay-2">
        <button className="btn-large" onClick={() => setShowAuth(true)}>
          Get MicroMove Free →
        </button>
        <button className="btn-outline">For Teams &amp; Companies</button>
      </div>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </section>
  );
}
