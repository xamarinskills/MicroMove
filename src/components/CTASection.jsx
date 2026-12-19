// src/components/CTASection.jsx
import { useNavigate } from 'react-router-dom';

export default function CTASection() {
  const navigate = useNavigate();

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
        <button className="btn-large" onClick={() => navigate('/signup')}>
          Get MicroMove Free →
        </button>
        <button className="btn-outline" onClick={() => navigate('/pricing')}>
          For Teams &amp; Companies
        </button>
      </div>
    </section>
  );
}
