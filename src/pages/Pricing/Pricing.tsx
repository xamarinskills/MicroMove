import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './Pricing.css';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    monthly: 0,
    annual: 0,
    tagline: 'Start moving. No card needed.',
    highlight: false,
    features: [
      '15 exercises free forever',
      'Smart break reminders',
      'Pain body map (read-only)',
      'Daily streak tracking',
      '1 scheduled break/day',
    ],
    cta: 'Get Started Free',
    ctaLink: '/signup',
  },
  {
    id: 'basic',
    name: 'Basic',
    monthly: 4.99,
    annual: 3.99,
    tagline: 'For the committed desk worker.',
    highlight: false,
    features: [
      'Everything in Free',
      '50+ exercises unlocked',
      'Full pain body map',
      'Unlimited break scheduling',
      'Weekly progress report',
      'Email support',
    ],
    cta: 'Start Basic',
    ctaLink: '/signup',
  },
  {
    id: 'pro',
    name: 'Pro',
    monthly: 9.99,
    annual: 7.99,
    tagline: 'For serious posture improvement.',
    highlight: true,
    badge: 'Most Popular',
    features: [
      'Everything in Basic',
      'AI posture analysis (camera)',
      'Custom exercise programs',
      'Condition-safe recommendations',
      'Team challenges',
      'Badges & leaderboard',
      'Priority support',
    ],
    cta: 'Start Pro',
    ctaLink: '/signup',
  },
  {
    id: 'team',
    name: 'Team',
    monthly: 6.99,
    annual: 5.99,
    tagline: 'Per seat. Billed for the team.',
    highlight: false,
    features: [
      'Everything in Pro',
      'Team admin dashboard',
      'Bulk onboarding',
      'Team-wide challenge creation',
      'Compliance & usage reports',
      'Dedicated account manager',
      'SSO support',
    ],
    cta: 'Contact Sales',
    ctaLink: 'mailto:hello@micromove.app',
  },
];

const FAQ = [
  { q: 'Can I cancel anytime?', a: 'Yes. Cancel or downgrade instantly from Settings. No lock-ins, no cancellation fees.' },
  { q: 'Is my card charged immediately?', a: 'Only when you upgrade to a paid plan. Free tier requires no payment info.' },
  { q: 'What happens to my data if I downgrade?', a: 'Your history is preserved. You simply lose access to premium features until you upgrade again.' },
  { q: 'Do you offer a student discount?', a: 'Yes — email us at hello@micromove.app with your .edu address for 40% off.' },
  { q: 'Is there an annual discount?', a: 'Yes — switch to annual billing and save up to 20%.' },
];

export default function Pricing() {
  const [annual, setAnnual] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="pricing-page">
      {/* Nav */}
      <nav className="pricing-nav">
        <Link to="/" className="pricing-logo">Micro<span>Move</span></Link>
        <div className="pricing-nav-links">
          <Link to="/login">Sign In</Link>
          <Link to="/signup" className="pricing-nav-cta">Get Started →</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="pricing-hero">
        <div className="pricing-eyebrow">Simple, transparent pricing</div>
        <h1 className="pricing-headline">Move more.<br />Pay less than a coffee.</h1>
        <p className="pricing-sub">Start free forever. Upgrade when you're ready.</p>

        {/* Toggle */}
        <div className="pricing-toggle">
          <span className={!annual ? 'active' : ''}>Monthly</span>
          <button
            className={`toggle-btn ${annual ? 'on' : ''}`}
            onClick={() => setAnnual(v => !v)}
            aria-label="Toggle annual billing"
          >
            <span className="toggle-thumb" />
          </button>
          <span className={annual ? 'active' : ''}>Annual <span className="save-badge">Save 20%</span></span>
        </div>
      </section>

      {/* Plans grid */}
      <section className="pricing-grid">
        {PLANS.map(plan => (
          <div key={plan.id} className={`plan-card ${plan.highlight ? 'highlighted' : ''}`}>
            {plan.badge && <div className="plan-badge">{plan.badge}</div>}
            <div className="plan-name">{plan.name}</div>
            <div className="plan-price">
              {plan.monthly === 0 ? (
                <><span className="plan-amount">$0</span><span className="plan-period">/mo</span></>
              ) : (
                <>
                  <span className="plan-amount">${annual ? plan.annual : plan.monthly}</span>
                  <span className="plan-period">/mo{annual ? ' · billed annually' : ''}</span>
                </>
              )}
            </div>
            <div className="plan-tagline">{plan.tagline}</div>
            <ul className="plan-features">
              {plan.features.map(f => (
                <li key={f}><span className="feat-check">✓</span>{f}</li>
              ))}
            </ul>
            <Link
              to={plan.ctaLink}
              className={`plan-cta ${plan.highlight ? 'plan-cta-primary' : 'plan-cta-secondary'}`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </section>

      {/* Social proof */}
      <section className="pricing-proof">
        <div className="proof-stat"><span className="proof-n">12,000+</span><span>active users</span></div>
        <div className="proof-stat"><span className="proof-n">41%</span><span>avg pain reduction</span></div>
        <div className="proof-stat"><span className="proof-n">94%</span><span>feel better in 4 weeks</span></div>
      </section>

      {/* FAQ */}
      <section className="pricing-faq">
        <h2>Frequently asked questions</h2>
        {FAQ.map((item, i) => (
          <div key={i} className="faq-item" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
            <div className="faq-q">
              {item.q}
              <span className={`faq-chevron ${openFaq === i ? 'open' : ''}`}>›</span>
            </div>
            {openFaq === i && <div className="faq-a">{item.a}</div>}
          </div>
        ))}
      </section>

      {/* Footer CTA */}
      <section className="pricing-footer-cta">
        <h2>Ready to move pain-free?</h2>
        <p>Join 12,000+ desk workers who already do.</p>
        <Link to="/signup" className="plan-cta plan-cta-primary" style={{ display: 'inline-block' }}>
          Start for free →
        </Link>
      </section>
    </div>
  );
}
