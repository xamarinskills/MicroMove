import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import {
  Check,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { useCheckout } from '../../hooks/useCheckout';
import './Pricing.css';

interface PricingTierData {
  id: string;
  levelTag: string;
  name: string;
  desc: string;
  monthly: number;
  annualEquivalent: number;
  noteMonthly: string;
  noteAnnual: string;
  ctaText: string;
  ctaLink: string;
  btnClass: string;
  isRecommended?: boolean;
  badge?: string;
  badgeClass?: string;
  summaryEyebrow: string;
  features: {
    text: string;
    isBold?: boolean;
    isHighlighted?: boolean;
    hasAiTag?: boolean;
    iconType?: 'check' | 'check-a2' | 'dim';
  }[];
}

const PRD_PRICING: PricingTierData[] = [
  {
    id: 'free',
    levelTag: 'Tier 0 · Habit Starter',
    name: 'Free',
    desc: 'Start building healthier workday habits with essential micro-breaks.',
    monthly: 0,
    annualEquivalent: 0,
    noteMonthly: 'Free forever · No card required',
    noteAnnual: 'Free forever · No card required',
    ctaText: 'Get Started',
    ctaLink: '/signup',
    btnClass: 'btn-secondary-outline',
    summaryEyebrow: 'Includes:',
    features: [
      { text: '3 exercise breaks / day', isHighlighted: true, iconType: 'check' },
      { text: '5 exercise categories', isHighlighted: true, iconType: 'check' },
      { text: 'Smart scheduling & nudges', isHighlighted: true, iconType: 'check' },
      { text: 'Daily streak tracking', isHighlighted: true, iconType: 'check' },
      { text: 'Hydration & focus logs', iconType: 'check' },
      { text: 'Core badges, XP & levels', iconType: 'check' },
      { text: '7-day activity history', iconType: 'check' },
    ],
  },
  {
    id: 'basic',
    levelTag: 'Tier 1 · Momentum',
    name: 'Basic',
    desc: 'Structured movement routines with deeper progress tracking.',
    monthly: 4.99,
    annualEquivalent: 3.99,
    noteMonthly: 'Billed monthly · 14-day trial',
    noteAnnual: '$47.88 billed yearly · Save 20%',
    ctaText: 'Start 14-Day Trial',
    ctaLink: '/signup?plan=basic',
    btnClass: 'btn-secondary-outline',
    summaryEyebrow: 'Everything in Free, plus:',
    features: [
      { text: '6 breaks / day', isBold: true, isHighlighted: true, iconType: 'check-a2' },
      { text: '7 exercise categories', isHighlighted: true, iconType: 'check-a2' },
      { text: 'Weekly progress stats', isHighlighted: true, iconType: 'check-a2' },
      { text: 'Daily health score', isHighlighted: true, iconType: 'check-a2' },
      { text: '30-day activity history', iconType: 'check-a2' },
      { text: 'Ad-free experience', iconType: 'check-a2' },
      { text: 'Email support', iconType: 'check-a2' },
    ],
  },
  {
    id: 'basic_plus',
    levelTag: 'Tier 1.5 · Desk Relief',
    name: 'Basic Plus',
    desc: 'Targeted support for neck, back, wrists, and desk discomfort.',
    monthly: 6.99,
    annualEquivalent: 5.99,
    noteMonthly: 'Billed monthly · 14-day trial',
    noteAnnual: '$71.88 billed yearly · Save 14%',
    ctaText: 'Start 14-Day Trial',
    ctaLink: '/signup?plan=basic_plus',
    btnClass: 'btn-accent-outline',
    badge: 'Targeted Support',
    badgeClass: 'subtle-badge',
    summaryEyebrow: 'Everything in Basic, plus:',
    features: [
      { text: '8 breaks / day', isBold: true, isHighlighted: true, iconType: 'check-a2' },
      { text: '8 exercise categories', isHighlighted: true, iconType: 'check-a2' },
      { text: 'Pain condition targeting', isBold: true, isHighlighted: true, iconType: 'check-a2' },
      { text: 'Pain trend & recovery charts', isHighlighted: true, iconType: 'check-a2' },
      { text: 'Desk ergonomics guides', iconType: 'check-a2' },
      { text: 'AI health insight widget', iconType: 'check-a2' },
      { text: '90-day activity history', iconType: 'check-a2' },
    ],
  },
  {
    id: 'pro',
    levelTag: 'Tier 2 · Full Power',
    name: 'Pro',
    desc: 'The complete MicroMove experience for dedicated desk professionals.',
    monthly: 9.99,
    annualEquivalent: 5.99,
    noteMonthly: 'Billed monthly · 14-day trial',
    noteAnnual: '$71.88 billed yearly · Save 40%',
    ctaText: 'Start 14-Day Trial →',
    ctaLink: '/signup?plan=pro',
    btnClass: 'btn-primary-glow',
    isRecommended: true,
    badge: 'Most Popular · Save 40%',
    summaryEyebrow: 'Everything in Basic Plus, plus:',
    features: [
      { text: 'Unlimited daily breaks', isBold: true, isHighlighted: true, iconType: 'check' },
      { text: 'All 10 exercise categories', isBold: true, isHighlighted: true, iconType: 'check' },
      { text: 'Custom durations & intervals', isHighlighted: true, iconType: 'check' },
      { text: 'Adaptive AI coaching', isBold: true, isHighlighted: true, hasAiTag: true, iconType: 'check' },
      { text: 'Dynamic fatigue detection', isHighlighted: true, iconType: 'check' },
      { text: 'Personalized exercise plans', iconType: 'check' },
      { text: 'All 58 badges & missions', iconType: 'check' },
      { text: '1-year history & priority support', iconType: 'check' },
    ],
  },
];

interface ComparisonGroup {
  id: string;
  title: string;
  items: {
    capability: string;
    sub?: string;
    v: Array<{ type: 'val' | 'check' | 'check-new' | 'dash' | 'coming'; text?: string; color?: string }>;
  }[];
}

const COMPARISON_CATEGORIES: ComparisonGroup[] = [
  {
    id: 'grp-sched',
    title: '1. Exercise & Scheduling',
    items: [
      {
        capability: 'Daily break limit',
        v: [
          { type: 'val', text: '3 breaks' },
          { type: 'val', text: '6 breaks', color: 'c-val-teal' },
          { type: 'val', text: '8 breaks' },
          { type: 'val', text: 'Unlimited', color: 'c-val-lime' },
          { type: 'val', text: 'Unlimited', color: 'c-val-lime' },
        ],
      },
      {
        capability: 'Exercise categories',
        sub: 'Neck, Back, Posture, Eyes, Legs, etc.',
        v: [
          { type: 'val', text: '5 categories' },
          { type: 'val', text: '7 categories' },
          { type: 'val', text: '8 categories' },
          { type: 'val', text: 'All 10 categories', color: 'c-val-lime' },
          { type: 'val', text: 'All 10 categories', color: 'c-val-lime' },
        ],
      },
      {
        capability: 'Smart break scheduling',
        v: [{ type: 'check' }, { type: 'check' }, { type: 'check' }, { type: 'check' }, { type: 'check' }],
      },
      {
        capability: 'Custom break intervals & durations',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'check-new' }, { type: 'check' }],
      },
      {
        capability: 'Micro-break snooze limit',
        v: [
          { type: 'val', text: '2× per break' },
          { type: 'val', text: '3× per break' },
          { type: 'val', text: '4× per break' },
          { type: 'val', text: 'Unlimited', color: 'c-val-lime' },
          { type: 'val', text: 'Unlimited', color: 'c-val-lime' },
        ],
      },
    ],
  },
  {
    id: 'grp-analytics',
    title: '2. Analytics & Health Tracking',
    items: [
      {
        capability: 'Activity history depth',
        v: [
          { type: 'val', text: '7 days' },
          { type: 'val', text: '30 days' },
          { type: 'val', text: '90 days' },
          { type: 'val', text: '1 Year', color: 'c-val-lime' },
          { type: 'val', text: 'Unlimited', color: 'c-val-lime' },
        ],
      },
      {
        capability: 'Daily streak tracking & freeze',
        v: [{ type: 'check' }, { type: 'check' }, { type: 'check' }, { type: 'check' }, { type: 'check' }],
      },
      {
        capability: 'Hydration & focus logs',
        v: [{ type: 'check' }, { type: 'check' }, { type: 'check' }, { type: 'check' }, { type: 'check' }],
      },
      {
        capability: 'Weekly progress breakdown',
        v: [{ type: 'dash' }, { type: 'check-new' }, { type: 'check' }, { type: 'check' }, { type: 'check' }],
      },
      {
        capability: 'Daily Health Score',
        v: [{ type: 'dash' }, { type: 'check-new' }, { type: 'check' }, { type: 'check' }, { type: 'check' }],
      },
      {
        capability: 'Deep body recovery mapping',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'coming', text: 'COMING' }],
      },
    ],
  },
  {
    id: 'grp-pain',
    title: '3. Pain Condition Management',
    items: [
      {
        capability: 'Pain condition targeting',
        sub: 'Focus on neck, lower back, carpal tunnel',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'check-new' }, { type: 'check' }, { type: 'check' }],
      },
      {
        capability: 'Pain trend & recovery charts',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'check-new' }, { type: 'check' }, { type: 'check' }],
      },
      {
        capability: 'Desk ergonomics guide',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'check-new' }, { type: 'check' }, { type: 'check' }],
      },
    ],
  },
  {
    id: 'grp-ai',
    title: '4. AI & Intelligent Coaching',
    items: [
      {
        capability: 'AI Health Insight Widget',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'check-new' }, { type: 'check' }, { type: 'check' }],
      },
      {
        capability: 'Adaptive AI coaching engine',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'check-new' }, { type: 'check' }],
      },
      {
        capability: 'Dynamic fatigue detection',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'check-new' }, { type: 'check' }],
      },
      {
        capability: 'Personalized exercise prescription',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'check-new' }, { type: 'check' }],
      },
    ],
  },
  {
    id: 'grp-gamify',
    title: '5. Badges, XP & Gamification',
    items: [
      {
        capability: 'Badges catalog',
        v: [
          { type: 'val', text: 'Core (12)' },
          { type: 'val', text: 'Extended (28)' },
          { type: 'val', text: 'Advanced (40)' },
          { type: 'val', text: 'All 58 Badges', color: 'c-val-lime' },
          { type: 'val', text: 'All 58 Badges' },
        ],
      },
      {
        capability: 'Daily & weekly missions',
        v: [
          { type: 'val', text: 'Basic' },
          { type: 'val', text: 'Basic' },
          { type: 'val', text: 'Extended' },
          { type: 'val', text: 'All Missions', color: 'c-val-lime' },
          { type: 'val', text: 'All Missions' },
        ],
      },
      {
        capability: 'Community leaderboards',
        v: [{ type: 'check' }, { type: 'check' }, { type: 'check' }, { type: 'check' }, { type: 'check' }],
      },
    ],
  },
  {
    id: 'grp-export',
    title: '6. Reporting & Data Exports',
    items: [
      {
        capability: 'Monthly wellness digest',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'coming', text: 'COMING' }],
      },
      {
        capability: 'PDF wellness report',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'coming', text: 'COMING' }],
      },
      {
        capability: 'CSV data export',
        v: [{ type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'dash' }, { type: 'coming', text: 'COMING' }],
      },
    ],
  },
  {
    id: 'grp-support',
    title: '7. Experience & Support',
    items: [
      {
        capability: 'Ad-free experience',
        v: [{ type: 'dash' }, { type: 'check' }, { type: 'check' }, { type: 'check' }, { type: 'check' }],
      },
      {
        capability: 'Support level',
        v: [
          { type: 'val', text: 'Self-serve' },
          { type: 'val', text: 'Email' },
          { type: 'val', text: 'Email' },
          { type: 'val', text: 'Priority Chat', color: 'c-val-lime' },
          { type: 'val', text: 'Priority Chat' },
        ],
      },
    ],
  },
];

const FAQ_DATA = [
  {
    q: 'How does the 14-day free trial work?',
    a: "You get complete, unrestricted access to your chosen tier (Basic, Basic Plus, or Pro) for 14 full days. If you decide it's not for you, cancel anytime with zero friction. You won't be charged before your trial concludes.",
  },
  {
    q: 'What makes Basic Plus different from Basic?',
    a: 'Basic Plus is built specifically for users experiencing physical desk strain. It unlocks pain-condition targeting (neck, lumbar, wrists), recovery trend tracking, ergonomic workstation recommendations, and 8 daily breaks.',
  },
  {
    q: 'Can I upgrade or switch between plans later?',
    a: 'Yes. You can switch between Monthly and Annual, or upgrade tiers at any time from your Account Settings. Any remaining balance is automatically prorated.',
  },
  {
    q: 'When will Pro Plus and Team plans become available?',
    a: 'Pro Plus is currently in internal alpha testing. Team & Enterprise features are scheduled on our roadmap for later this year. Individual subscribers will be notified as soon as beta invites open.',
  },
];

export default function Pricing() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [isAnnual, setIsAnnual] = useState(false);
  const { startCheckout, isLoading: checkoutLoading, isIndianUser, checkoutError } = useCheckout();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    'grp-sched': true,
    'grp-analytics': true,
    'grp-pain': true,
    'grp-ai': true,
    'grp-gamify': false,
    'grp-export': false,
    'grp-support': false,
  });
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Scroll tracking
  useEffect(() => {
    const handleScroll = () => {
      const h = document.documentElement;
      const total = h.scrollHeight - h.clientHeight;
      const current = total > 0 ? (h.scrollTop / total) * 100 : 0;
      setScrollProgress(current);
      setIsScrolled(h.scrollTop > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const showToast = (msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const toggleCategory = (groupId: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const scrollToComparison = () => {
    const el = document.getElementById('comparison-section');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  // Show checkout errors in the toast system
  useEffect(() => {
    if (checkoutError) showToast(`⚠️ ${checkoutError}`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutError]);

  const handlePaidPlanCTA = (planId: string) => {
    if (!user) {
      navigate(`/signup?plan=${planId}`);
      return;
    }
    startCheckout({
      planSlug: planId,
      billingCycle: isAnnual ? 'year' : 'month',
    });
  };

  return (
    <div className="pr-page">
      <div className="pr-grid-lines" />
      <div className="pr-noise" />

      {/* Scroll Progress Bar */}
      <div className="pr-scroll-progress" style={{ width: `${scrollProgress}%` }} />

      {/* ── NAVIGATION ── */}
      <nav className={`pr-nav ${isScrolled ? 'scrolled' : ''}`} aria-label="Main Navigation">
        <Link className="nav-logo" to="/">
          Micro<span>Move</span>
        </Link>
        <div className="nav-links">
          <Link className="nl" to="/">Home</Link>
          <Link className="nl" to="/dashboard">Dashboard</Link>
          <Link className="nl" to="/exercises">Exercises</Link>
          <Link className="nl" to="/pain-conditions">Pain Guide</Link>
          <Link className="nl active" to="/pricing" aria-current="page">Pricing</Link>
          <Link className="nl" to="/team">For Teams</Link>
        </div>
        <Link
          className="nav-cta"
          to={user ? '/dashboard' : '/signup'}
          id="nav-cta-btn"
        >
          {user ? 'Go to Dashboard →' : 'Start Free Habit →'}
        </Link>
      </nav>

      {/* ── HERO SECTION ── */}
      <header className="pr-hero">
        <div className="pr-hero-glow-1" aria-hidden="true" />
        <div className="pr-hero-glow-2" aria-hidden="true" />

        <div className="pr-hero-eyebrow">
          <div className="pr-hero-eyebrow-dot" />
          MicroMove Plans &amp; Habit Tiers
        </div>

        <h1 className="pr-hero-title">
          Small breaks.<br />
          <span className="highlight">A better workday.</span>
        </h1>

        <p className="pr-hero-sub">
          Choose how much movement belongs in your workday. Start free, build your routine, and unlock intelligent guidance when your body is ready for more.
        </p>

        {/* Visual Movement Journey Bar */}
        <div className="journey-strip" aria-hidden="true">
          <div className="journey-step active"><span className="journey-dot" /> Free</div>
          <span className="journey-arrow">→</span>
          <div className="journey-step"><span className="journey-dot" /> Basic</div>
          <span className="journey-arrow">→</span>
          <div className="journey-step"><span className="journey-dot" /> Basic Plus</div>
          <span className="journey-arrow">→</span>
          <div className="journey-step highlight"><span className="journey-dot" /> Pro (Recommended)</div>
          <span className="journey-arrow">→</span>
          <div className="journey-step"><span className="journey-dot" /> Pro Plus</div>
          <span className="journey-arrow">→</span>
          <div className="journey-step"><span className="journey-dot" /> Team</div>
        </div>

        {/* Billing Toggle */}
        <div className="billing-section">
          <div className="billing-toggle-container">
            <button
              type="button"
              className={`billing-label ${!isAnnual ? 'active' : ''}`}
              onClick={() => setIsAnnual(false)}
            >
              Monthly
            </button>
            <button
              type="button"
              className="switch-control"
              role="switch"
              aria-checked={isAnnual}
              aria-label="Toggle Annual Billing"
              onClick={() => setIsAnnual(!isAnnual)}
            >
              <span className="switch-knob" />
            </button>
            <button
              type="button"
              className={`billing-label ${isAnnual ? 'active' : ''}`}
              onClick={() => setIsAnnual(true)}
            >
              Annual Billing
            </button>
            <span className={`savings-badge ${!isAnnual ? 'dormant' : ''}`}>
              Save up to 40%
            </span>
          </div>
        </div>
      </header>

      {/* ── MAIN CONTENT ── */}
      <main>
        {/* ── CORE 4 TIERS PRICING GRID ── */}
        <div className="pricing-grid-wrap">
          <div className="pricing-grid">
            {PRD_PRICING.map((plan) => {
              const price = isAnnual ? plan.annualEquivalent : plan.monthly;
              const formattedPrice = plan.id === 'free' ? '0' : price.toFixed(2);
              const unitText = plan.id === 'free'
                ? '/ month'
                : isAnnual
                ? '/ mo (billed yearly)'
                : '/ month';
              const detailNote = isAnnual ? plan.noteAnnual : plan.noteMonthly;
              const barClass = `bar-${plan.id.replace('_', '-')}`;

              return (
                <article
                  key={plan.id}
                  className={`plan-card ${plan.isRecommended ? 'recommended' : ''}`}
                  id={`card-${plan.id}`}
                >
                  <div className={`plan-card-top-bar ${barClass}`} />

                  {plan.badge && (
                    <div className={`card-floating-badge ${plan.badgeClass || ''}`}>
                      {plan.badge}
                    </div>
                  )}

                  <div className="plan-card-body">
                    <div
                      className="plan-level-tag"
                      style={{ color: plan.isRecommended ? 'var(--ac)' : undefined }}
                    >
                      {plan.levelTag}
                    </div>
                    <h2 className={`plan-name ${plan.id === 'pro' ? 'pro-title' : plan.id === 'basic_plus' ? 'basic-plus-title' : ''}`}>
                      {plan.name}
                    </h2>
                    <p className="plan-desc">{plan.desc}</p>

                    <div className="price-container">
                      <div className="price-main-row">
                        <span className="currency-symbol">$</span>
                        <span
                          className="price-num"
                          style={{ color: plan.isRecommended ? 'var(--ac)' : undefined }}
                        >
                          {formattedPrice}
                        </span>
                        <span className="price-unit">{unitText}</span>
                      </div>
                      <div className="billing-detail-note">{detailNote}</div>
                    </div>

                    {/* CTA Button — paid plans use checkout, free uses Link */}
                    {plan.id === 'free' ? (
                      <Link
                        to={plan.ctaLink}
                        className={`plan-cta-button ${plan.btnClass}`}
                        id={`cta-${plan.id.replace('_', '-')}`}
                      >
                        {plan.ctaText}
                      </Link>
                    ) : (
                      <>
                        <button
                          type="button"
                          data-testid={`cta-${plan.id.replace('_', '-')}`}
                          id={`cta-${plan.id.replace('_', '-')}`}
                          className={`plan-cta-button ${plan.btnClass}`}
                          disabled={checkoutLoading}
                          onClick={() => handlePaidPlanCTA(plan.id)}
                        >
                          {checkoutLoading ? 'Loading…' : plan.ctaText}
                        </button>
                        {isIndianUser && (
                          <div className="upi-badge">
                            🇮🇳 UPI &amp; Indian Cards accepted
                          </div>
                        )}
                      </>
                    )}

                    <div className="card-divider" />
                    <div
                      className="feature-summary-eyebrow"
                      style={{ color: plan.isRecommended ? 'var(--ac)' : undefined }}
                    >
                      {plan.summaryEyebrow}
                    </div>

                    <ul className="plan-feature-list">
                      {plan.features.map((feat, idx) => (
                        <li
                          key={idx}
                          className={`feat-item ${feat.isHighlighted ? 'highlighted' : ''}`}
                        >
                          <span
                            className={`feat-icon ${
                              feat.iconType === 'check'
                                ? 'icon-check'
                                : feat.iconType === 'check-a2'
                                ? 'icon-check-a2'
                                : 'icon-dim'
                            }`}
                          >
                            ✓
                          </span>
                          <span>
                            {feat.isBold ? <strong>{feat.text}</strong> : feat.text}
                            {feat.hasAiTag && <span className="feat-tag-new">AI</span>}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      className="view-all-feats-btn"
                      onClick={scrollToComparison}
                    >
                      Compare in matrix →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* ── ROADMAP: PRO PLUS (UNDER DEVELOPMENT) ── */}
        <div className="roadmap-section-wrap">
          <div className="pro-plus-card" id="card-pro-plus">
            <div>
              <div className="roadmap-status-pill">Roadmap · Under Development</div>
              <h3 className="pro-plus-title">Pro Plus</h3>
              <p className="pro-plus-sub">
                Advanced recovery intelligence, wearable telemetry sync, and exportable wellness reports are currently in active development.
              </p>
            </div>

            <div className="pro-plus-features">
              <div className="pro-plus-feat-item"><span className="lock-icon">✦</span> Deep body recovery mapping</div>
              <div className="pro-plus-feat-item"><span className="lock-icon">✦</span> PDF &amp; CSV export reports</div>
              <div className="pro-plus-feat-item"><span className="lock-icon">✦</span> Unlimited activity archive</div>
              <div className="pro-plus-feat-item"><span className="lock-icon">✦</span> Monthly wellness digest</div>
            </div>

            <div className="pro-plus-cta-box">
              <button
                type="button"
                className="btn-in-dev"
                onClick={() => showToast("You're on the Pro Plus waitlist — we'll email you when it's ready.")}
              >
                In Development
              </button>
              <span className="pro-plus-price-target">Targeting $14.99 / mo</span>
            </div>
          </div>
        </div>

        {/* ── BUILT FOR TEAMS & ENTERPRISE (COMING SOON BANNER) ── */}
        <section className="team-enterprise-section" aria-labelledby="team-heading">
          <div className="team-banner">
            <div>
              <div className="team-eyebrow">Built for Organizations</div>
              <h2 className="team-title" id="team-heading">
                Healthy work habits scale across your whole team.
              </h2>
              <p className="team-desc">
                Bring structured movement, team challenges, anonymized HR wellness analytics, and SSO admin controls to your company.
              </p>

              <div className="team-action-row">
                <button
                  type="button"
                  className="btn-coming-soon"
                  onClick={() => showToast("You're on the Team early-access list — invites go out before public launch.")}
                >
                  Team Plans Coming Soon
                </button>
                <span className="team-note">Initial launch starting at $49.99/mo (25 seats)</span>
              </div>
            </div>

            <div className="team-grid-pills">
              <div className="team-pill"><span className="team-pill-icon">👥</span> Team Admin Dashboard</div>
              <div className="team-pill"><span className="team-pill-icon">📊</span> HR Anonymized Analytics</div>
              <div className="team-pill"><span className="team-pill-icon">🏆</span> Company Leaderboards</div>
              <div className="team-pill"><span className="team-pill-icon">⚡</span> Group Movement Challenges</div>
              <div className="team-pill"><span className="team-pill-icon">🔒</span> Enterprise SAML / SSO</div>
              <div className="team-pill"><span className="team-pill-icon">🧩</span> Bulk CSV Onboarding</div>
            </div>
          </div>
        </section>

        {/* ── "WHY UPGRADE?" PROGRESSION STORY ── */}
        <section className="story-section" aria-labelledby="story-heading">
          <div className="section-header-center">
            <div className="section-header-eyebrow">The Habit Progression</div>
            <h2 className="section-header-title" id="story-heading">
              More than features. Real workday momentum.
            </h2>
            <p className="section-header-sub">
              Each MicroMove tier is designed to support a concrete stage of your workday health transformation.
            </p>
          </div>

          <div className="story-grid">
            <div className="story-card">
              <span className="story-step-num">STAGE 01</span>
              <h3 className="story-card-title">Build the habit</h3>
              <span className="story-plan-badge">Free Plan</span>
              <p className="story-card-desc">
                Overcome static desk inertia with gentle 90-second break reminders and essential streaks.
              </p>
            </div>

            <div className="story-card">
              <span className="story-step-num">STAGE 02</span>
              <h3 className="story-card-title">Understand progress</h3>
              <span className="story-plan-badge">Basic Plan</span>
              <p className="story-card-desc">
                See the patterns behind your consistency with 30-day health stats and structured routines.
              </p>
            </div>

            <div className="story-card">
              <span className="story-step-num">STAGE 03</span>
              <h3 className="story-card-title">Move with intention</h3>
              <span className="story-plan-badge">Basic Plus</span>
              <p className="story-card-desc">
                Address specific discomfort zones like neck stiffness, lower back tension, and wrist fatigue.
              </p>
            </div>

            <div className="story-card">
              <span className="story-step-num">STAGE 04</span>
              <h3 className="story-card-title">Let MicroMove adapt</h3>
              <span className="story-plan-badge" style={{ color: 'var(--ac)' }}>Pro Plan</span>
              <p className="story-card-desc">
                Unlock AI coaching that dynamically changes break intensity based on your workday fatigue.
              </p>
            </div>
          </div>
        </section>

        {/* ── FULL FEATURE COMPARISON TABLE ── */}
        <section className="comparison-section" id="comparison-section" aria-labelledby="comp-heading">
          <div className="section-header-center">
            <div className="section-header-eyebrow">Detailed Entitlements</div>
            <h2 className="section-header-title" id="comp-heading">Compare every plan entitlement</h2>
            <p className="section-header-sub">Full transparency across all capabilities in the MicroMove platform.</p>
          </div>

          <div className="comparison-table-wrap">
            <div className="comparison-scroll">
              <table className="comp-table">
                <thead>
                  <tr>
                    <th scope="col">Platform Capabilities</th>
                    <th
                      scope="col"
                      className={`th-free ${hoveredCol === 0 ? 'th-highlight' : ''}`}
                      onMouseEnter={() => setHoveredCol(0)}
                      onMouseLeave={() => setHoveredCol(null)}
                    >
                      <div className="th-plan-name">Free</div>
                      <div className="th-plan-price">$0</div>
                    </th>
                    <th
                      scope="col"
                      className={`th-basic ${hoveredCol === 1 ? 'th-highlight' : ''}`}
                      onMouseEnter={() => setHoveredCol(1)}
                      onMouseLeave={() => setHoveredCol(null)}
                    >
                      <div className="th-plan-name">Basic</div>
                      <div className="th-plan-price">{isAnnual ? '$3.99/mo' : '$4.99/mo'}</div>
                    </th>
                    <th
                      scope="col"
                      className={`th-basic-plus ${hoveredCol === 2 ? 'th-highlight' : ''}`}
                      onMouseEnter={() => setHoveredCol(2)}
                      onMouseLeave={() => setHoveredCol(null)}
                    >
                      <div className="th-plan-name">Basic Plus</div>
                      <div className="th-plan-price">{isAnnual ? '$5.99/mo' : '$6.99/mo'}</div>
                    </th>
                    <th
                      scope="col"
                      className={`th-pro ${hoveredCol === 3 ? 'th-highlight' : ''}`}
                      onMouseEnter={() => setHoveredCol(3)}
                      onMouseLeave={() => setHoveredCol(null)}
                    >
                      <div className="th-plan-name">Pro ⭐</div>
                      <div className="th-plan-price">{isAnnual ? '$5.99/mo' : '$9.99/mo'}</div>
                    </th>
                    <th
                      scope="col"
                      className={`th-pro-plus ${hoveredCol === 4 ? 'th-highlight' : ''}`}
                      onMouseEnter={() => setHoveredCol(4)}
                      onMouseLeave={() => setHoveredCol(null)}
                    >
                      <div className="th-plan-name">Pro Plus</div>
                      <div className="th-plan-price">Roadmap</div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_CATEGORIES.map((cat) => {
                    const isOpen = openCategories[cat.id] ?? false;
                    return (
                      <React.Fragment key={cat.id}>
                        <tr
                          className={`category-row ${isOpen ? 'open' : ''}`}
                          onClick={() => toggleCategory(cat.id)}
                        >
                          <td colSpan={6}>
                            <div className="category-header-cell">
                              <span>{cat.title}</span>
                              <span className="category-chevron">▼</span>
                            </div>
                          </td>
                        </tr>
                        {cat.items.map((item, iIdx) => (
                          <tr
                            key={iIdx}
                            className={`data-row ${cat.id} ${isOpen ? '' : 'collapsed'}`}
                          >
                            <td>
                              {item.capability}
                              {item.sub && (
                                <span className="feat-detail-sub">{item.sub}</span>
                              )}
                            </td>
                            {item.v.map((val, colIdx) => {
                              const isHighlight = hoveredCol === colIdx;
                              return (
                                <td
                                  key={colIdx}
                                  className={isHighlight ? 'col-highlight' : ''}
                                  onMouseEnter={() => setHoveredCol(colIdx)}
                                  onMouseLeave={() => setHoveredCol(null)}
                                >
                                  {val.type === 'check' ? (
                                    <span className="c-check">✓</span>
                                  ) : val.type === 'check-new' ? (
                                    <span className="c-check-new">✓ NEW</span>
                                  ) : val.type === 'dash' ? (
                                    <span className="c-dash">—</span>
                                  ) : val.type === 'coming' ? (
                                    <span className="c-coming">{val.text}</span>
                                  ) : (
                                    <span className={`c-val ${val.color || ''}`}>
                                      {val.text}
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── FAQ SECTION ── */}
        <section className="faq-section" aria-labelledby="faq-heading">
          <div className="section-header-center">
            <div className="section-header-eyebrow">Got Questions?</div>
            <h2 className="section-header-title" id="faq-heading">Frequently Asked Questions</h2>
            <p className="section-header-sub">Clear answers on trials, billing flexibility, and habit plans.</p>
          </div>

          <div className="faq-list">
            {FAQ_DATA.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className={`faq-card ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="faq-btn"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <span className="faq-chevron-icon">▼</span>
                  </button>
                  <div className="faq-content">
                    <p>{item.a}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── BOTTOM CONVERSION BANNER ── */}
        <section className="bottom-cta">
          <div className="bottom-cta-glow" aria-hidden="true" />
          <h2 className="bottom-cta-title">Your next healthy break is 90 seconds away.</h2>
          <p className="bottom-cta-sub">
            Join thousands of desk professionals taking small movements to feel energized all workday long.
          </p>
          <div className="bottom-cta-actions">
            <Link
              to="/signup"
              className="plan-cta-button btn-primary-glow"
              style={{ width: 'auto', padding: '14px 34px' }}
            >
              Get Started Free →
            </Link>
            <Link
              to="/team"
              className="plan-cta-button btn-secondary-outline"
              style={{ width: 'auto', padding: '14px 28px' }}
            >
              Explore Organization Features
            </Link>
          </div>
        </section>
      </main>

      {/* ── FOOTER ── */}
      <footer className="pr-footer">
        <Link className="f-logo" to="/">
          Micro<span>Move</span>
        </Link>
        <div className="f-nav">
          <Link to="/">Home</Link>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/exercises">Exercises</Link>
          <Link to="/pain-conditions">Pain Guide</Link>
          <Link to="/team">For Teams</Link>
          <Link to="/settings">Settings</Link>
        </div>
        <div className="f-copy">© 2026 MicroMove. Move more. Sit less. Work better.</div>
      </footer>

      {/* ── TOAST ── */}
      <div className={`pr-toast ${toastMessage ? 'show' : ''}`}>
        <CheckCircle2 size={18} />
        <span>{toastMessage}</span>
      </div>
    </div>
  );
}
