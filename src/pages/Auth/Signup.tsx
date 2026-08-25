// src/pages/Auth/Signup.tsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import AuthSplitLayout from '../../components/auth/AuthSplitLayout';
import InputField from '../../components/auth/InputField';
import SubmitButton from '../../components/auth/SubmitButton';
import SocialButtons from '../../components/auth/SocialButtons';
import PasswordStrength from '../../components/auth/PasswordStrength';
import { supabase } from '../../lib/supabase';
import ParticleBackground from '../../components/auth/ParticleBackground';
import gsap from 'gsap';
import SplitType from 'split-type';
import './Auth.css';

export default function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm_password: '',
    accept_terms: false
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<React.ReactNode>('');

  const [isSuccess, setIsSuccess] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // States for Left Panel Stats Count-Up
  const [stat1, setStat1] = useState(0);
  const [stat2, setStat2] = useState(0);
  const [stat3, setStat3] = useState(0.0);

  // Check prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, []);

  // Entrance animations using GSAP
  useEffect(() => {
    if (reducedMotion) {
      // Fallback values for stats when animation is disabled
      setStat1(41);
      setStat2(94);
      setStat3(7.4);
      return;
    }

    // Split text using SplitType
    const titles = document.querySelectorAll('.left-title, .form-title');
    const splits = Array.from(titles).map(
      (title) => new SplitType(title as HTMLElement, { types: 'chars' })
    );

    const tl = gsap.timeline();

    // 1. Background canvas fades in
    tl.fromTo('.auth-split-left canvas', 
      { opacity: 0 }, 
      { opacity: 1, duration: 1.2, ease: 'power2.out' }
    );

    // 2. Left panel content slides in from left
    tl.fromTo('.left-body', 
      { x: -60, opacity: 0 }, 
      { x: 0, opacity: 1, duration: 0.9, ease: 'power3.out' },
      '-=1.0'
    );

    // 3. Headline text reveals with SplitText character stagger
    const chars = document.querySelectorAll('.left-title .char, .form-title .char');
    if (chars.length > 0) {
      tl.fromTo(chars,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.02, ease: 'back.out(1.7)', duration: 0.6 },
        '-=0.7'
      );
    }

    // 4. Subtitle fades up
    tl.fromTo('.left-sub, .form-sub',
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7 },
      '-=0.4'
    );

    // 5. Form container slides up and in from right
    tl.fromTo('.form-wrap',
      { x: 40, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out' },
      '-=0.8'
    );

    tl.fromTo('.auth-form',
      { y: 50, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' },
      '-=0.5'
    );

    // 6. Form fields stagger in
    tl.fromTo('.auth-form .field',
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, stagger: 0.08, duration: 0.5, ease: 'power2.out' },
      '-=0.6'
    );

    // 7. Social auth buttons slide in from sides
    tl.fromTo('.social-btn',
      (index: number) => ({ x: index % 2 === 0 ? -30 : 30, opacity: 0 }),

      { x: 0, opacity: 1, stagger: 0.1, duration: 0.6, ease: 'power2.out' },
      '-=0.5'
    );

    // 8. Submit button scales up with bounce
    tl.fromTo('.btn-submit',
      { scale: 0.8, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' },
      '-=0.4'
    );

    // Left Panel checkmark draw in and feature text fade-in
    tl.fromTo('.feat-checkmark path',
      { strokeDashoffset: 30 },
      { strokeDashoffset: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out' },
      '-=1.2'
    );

    tl.fromTo('.feat-text',
      { opacity: 0, x: -10 },
      { opacity: 1, x: 0, duration: 0.4, stagger: 0.1, ease: 'power2.out' },
      '-=0.8'
    );

    // Count up stats cards
    const statsObj = { val1: 0, val2: 0, val3: 0.0 };
    tl.to(statsObj, {
      val1: 41,
      val2: 94,
      val3: 7.4,
      duration: 1.5,
      ease: 'power2.out',
      onUpdate: () => {
        setStat1(Math.floor(statsObj.val1));
        setStat2(Math.floor(statsObj.val2));
        setStat3(Number(statsObj.val3.toFixed(1)));
      }
    }, '-=1.5');

    // Blob parallax scroll listener (left panel depth)
    const handleScroll = () => {
      const scrollContainer = document.querySelector('.auth-split-right');
      const scrollTop = scrollContainer ? scrollContainer.scrollTop : window.scrollY;
      gsap.to('.blob.b1', { y: -scrollTop * 0.3, overwrite: 'auto' });
      gsap.to('.blob.b2', { y: -scrollTop * 0.3, overwrite: 'auto' });
    };

    const container = document.querySelector('.auth-split-right') || window;
    container.addEventListener('scroll', handleScroll);

    return () => {
      tl.kill();
      splits.forEach((s) => s.revert());
      container.removeEventListener('scroll', handleScroll);
    };
  }, [reducedMotion]);

  // Slide-out navigation transition
  const handleNavigation = (to: string) => {
    if (reducedMotion) {
      navigate(to);
      return;
    }
    gsap.to('.form-wrap', {
      x: -40,
      opacity: 0,
      duration: 0.4,
      ease: 'power3.inOut',
      onComplete: () => {
        navigate(to);
      }
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    if (globalError) setGlobalError('');
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.first_name.trim()) newErrors.first_name = 'Required';
    if (!formData.last_name.trim()) newErrors.last_name = 'Required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid email';
    
    // Password constraints
    if (formData.password.length < 8) {
      newErrors.password = 'Must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Requires uppercase, lowercase, and digit';
    }

    if (formData.password !== formData.confirm_password) newErrors.confirm_password = 'Passwords do not match';
    if (!formData.accept_terms) newErrors.accept_terms = 'Please agree to the Terms of Service';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const { mutate: signup, isPending } = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            first_name: formData.first_name.trim(),
            last_name: formData.last_name.trim(),
            display_name: `${formData.first_name.trim()} ${formData.last_name.trim()}`,
          },
          emailRedirectTo: `${window.location.origin}/auth/verify-email`,
        },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      setIsSuccess(true);

      // Delay redirect to show morph and glow burst
      await new Promise((resolve) => setTimeout(resolve, 800));

      navigate('/verify-email', { state: { email: formData.email } });
    },
    onError: (err: any) => {
      const msg: string = err?.message?.toLowerCase() ?? '';

      if (msg.includes('already registered') || msg.includes('user already exists') || msg.includes('email address is already')) {
        setGlobalError(
          <span>
            This email is already registered.{' '}
            <button
              type="button"
              onClick={() => handleNavigation('/login')}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                fontWeight: 700,
                textDecoration: 'underline',
                cursor: 'pointer',
                padding: 0,
                fontSize: 'inherit'
              }}
            >
              Sign in
            </button>
            {' '}or{' '}
            <button
              type="button"
              onClick={() => handleNavigation('/forgot-password')}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                fontWeight: 700,
                textDecoration: 'underline',
                cursor: 'pointer',
                padding: 0,
                fontSize: 'inherit'
              }}
            >
              reset your password
            </button>
            .
          </span>
        );
      } else if (msg.includes('password') && (msg.includes('short') || msg.includes('weak') || msg.includes('characters'))) {
        setErrors({ password: err.message });
      } else if (msg.includes('too many') || err?.status === 429) {
        setGlobalError('Too many attempts. Please wait a while and try again.');
      } else {
        setGlobalError(err?.message || 'Signup failed. Please try again.');
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    signup();
  };

  // Compute initials from name input
  const initials = [formData.first_name[0], formData.last_name[0]].filter(Boolean).join('').toUpperCase() || 'AJ';

  const signupLeftPanel = (
    <>
      <ParticleBackground reducedMotion={reducedMotion} />
      <div className="left-body">
        <div className="left-eyebrow">🌱 Free forever · No credit card</div>
        {/* issue 5: left panel lacks a CTA — add a direct scroll-to-form anchor */}
        <a
          href="#signup-form"
          className="left-cta-btn"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('signup-form')?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          Start free — no credit card →
        </a>
        <h1 className="left-title">Join 12,000+<br/>desk warriors<br/>moving <span style={{ color: 'var(--ac)' }}>pain-free.</span></h1>
        <p className="left-sub">90-second breaks, every 45 minutes. Your body will thank you by Friday.</p>

        <div className="stats-row">
          <div className="stat stat-ac">
            <div className="stat-v">{stat1}<span className="stat-pct">%</span></div>
            <div className="stat-l">avg pain reduction</div>
          </div>
          <div className="stat stat-a2">
            <div className="stat-v" style={{ color: 'var(--a2)' }}>{stat2}<span className="stat-pct">%</span></div>
            <div className="stat-l">users feel better</div>
          </div>
          <div className="stat stat-a4">
            <div className="stat-v" style={{ color: 'var(--a4)' }}>{stat3}</div>
            <div className="stat-l">avg daily breaks</div>
          </div>
        </div>

        <div className="features">
          {[
            '15 exercises free forever — no paywall',
            'Smart break scheduler during work hours',
            'Daily streak & badge rewards',
            'Pain body map + condition guide',
            'Cancel / downgrade anytime, instantly'
          ].map((text, i) => (
            <div className="feat" key={i}>
              <div className="feat-ico">
                <svg className="feat-checkmark" viewBox="0 0 24 24">
                  <path d="M20 6L9 17L4 12" />
                </svg>
              </div>
              <span className="feat-text">{text}</span>
            </div>
          ))}
        </div>

        <div className="testi testi-float">
          <div className="testi-q">
            "I had chronic neck pain for 3 years. After <strong>6 weeks of MicroMove</strong>, I'm off painkillers. My posture is genuinely better."
          </div>
          <div className="testi-author">
            <div className="testi-av">SR</div>
            <div>
              <div className="testi-name">Sarah Reynolds</div>
              <div className="testi-role">Software Engineer · 4.5-month streak 🔥</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <AuthSplitLayout leftPanel={signupLeftPanel}>
      <div className="form-wrap">

        {/* Step progress dots */}
        <div className="step-row">
          <div className="step-dot on" />
          <div className="step-dot" />
          <div className="step-dot" />
        </div>

        <div className="form-header">
          <h2 className="form-title">Create your account</h2>
          <p className="form-sub">
            Already have one?{' '}
            <button
              type="button"
              onClick={() => handleNavigation('/login')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent)',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: 'inherit',
                padding: 0,
                textDecoration: 'underline'
              }}
            >
              Sign in →
            </button>
          </p>
        </div>

        {/* Social buttons — no divider */}
        <SocialButtons />

        {/* issue 9/10: all InputFields already use the floating-label pattern
            (label-text lifts on focus/has-value). The form element gets an id
            so the left panel CTA anchor can jump directly to it. */}
        <form id="signup-form" onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="name-row">
            <InputField
              id="f-first"
              label="First name"
              name="first_name"
              placeholder="Alex"
              value={formData.first_name}
              onChange={handleChange}
              error={errors.first_name}
              autoFocus
            />
            <InputField
              id="f-last"
              label="Last name"
              name="last_name"
              placeholder="Johnson"
              value={formData.last_name}
              onChange={handleChange}
              error={errors.last_name}
            />
          </div>

          <InputField
            id="f-email"
            label="Work email"
            name="email"
            type="email"
            placeholder="alex@company.com"
            value={formData.email}
            onChange={handleChange}
            error={errors.email}
          />

          <InputField
            id="f-pass"
            label="Password"
            name="password"
            type="password"
            placeholder="Min. 8 characters"
            value={formData.password}
            onChange={handleChange}
            error={errors.password}
          />

          <PasswordStrength password={formData.password} />

          <InputField
            id="f-confirm"
            label="Confirm password"
            name="confirm_password"
            type="password"
            placeholder="Repeat password"
            value={formData.confirm_password}
            onChange={handleChange}
            error={errors.confirm_password}
          />

          <div className="check-row">
            <input
              type="checkbox"
              name="accept_terms"
              id="terms"
              checked={formData.accept_terms}
              onChange={handleChange}
            />
            <label htmlFor="terms">
              I agree to the <Link to="#">Terms of Service</Link> and <Link to="#">Privacy Policy</Link>. I understand my data is used to personalise my wellness experience.
            </label>
          </div>
          {errors.accept_terms && <div className="field-error">{errors.accept_terms}</div>}

          {globalError && (
            <div className="alert error-box show" style={{ marginTop: '1rem' }}>
              <span>⚠️</span> <span>{globalError}</span>
            </div>
          )}

          <SubmitButton loading={isPending} success={isSuccess}>
            Create Free Account →
          </SubmitButton>

          {/* issue 4/8: Avatar was unlabelled; now carries explicit context so
              users know it represents their own account-in-progress initials,
              not a referral or existing session. */}
          <div className="signup-bottom-row" aria-label="Your account initials">
            <div
              className="signup-user-avatar"
              aria-hidden="true"
              title="Your initials"
            >
              {initials}
            </div>
            <div className="signup-bottom-txt">
              Have a team licence?{' '}
              <button type="button" onClick={() => handleNavigation('/login')} className="inline-link">
                Sign in here
              </button>
            </div>
          </div>
        </form>
      </div>
    </AuthSplitLayout>
  );
}

