// src/pages/Auth/Login.tsx
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import AuthSplitLayout from '../../components/auth/AuthSplitLayout';
import InputField from '../../components/auth/InputField';
import SubmitButton from '../../components/auth/SubmitButton';
import SocialButtons from '../../components/auth/SocialButtons';
import { api, ROUTES, ApiError } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/auth.store';
import ParticleBackground from '../../components/auth/ParticleBackground';
import gsap from 'gsap';
import SplitType from 'split-type';
import './Auth.css';

const RESEND_COOLDOWN_S = 60;

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // ── Resend-verification cooldown (for EMAIL_NOT_VERIFIED state) ─────────────
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendSent, setResendSent] = useState(false);
  const [resendError, setResendError] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    cooldownRef.current = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) { clearInterval(cooldownRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => { if (cooldownRef.current) clearInterval(cooldownRef.current); };
  }, [resendCooldown]);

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
    if (reducedMotion) return;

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

    return () => {
      tl.kill();
      splits.forEach((s) => s.revert());
    };
  }, [reducedMotion]);

  // Handle slide-out navigation transition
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

  async function handleResendVerification() {
    if (resendCooldown > 0 || resendLoading || !email) return;
    setResendLoading(true);
    setResendError('');
    setResendSent(false);

    const { error: resendErr } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/verify-email` },
    });

    setResendLoading(false);
    if (resendErr) {
      setResendError(
        resendErr.message.toLowerCase().includes('rate')
          ? 'Rate limit reached. Please wait a few minutes.'
          : resendErr.message || 'Failed to resend. Try again.',
      );
    } else {
      setResendSent(true);
      setResendCooldown(RESEND_COOLDOWN_S);
      setTimeout(() => setResendSent(false), 5000);
    }
  }

  const { mutate: signin, isPending } = useMutation({
    mutationFn: () => api.post(ROUTES.AUTH.signin, { email, password }),
    onSuccess: async (data: any) => {
      setIsSuccess(true);
      
      // Delay navigation to show success morph checkmark and glow burst
      await new Promise((resolve) => setTimeout(resolve, 800));

      useAuthStore.getState().setUser(data.user);
      
      // Supabase session set automatically via supabase.auth.setSession
      await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token
      });
      
      navigate('/dashboard');
    },
    onError: (err: any) => {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError('Email or password is incorrect');
        } else if (err.status === 403 && err.details?.code === 'EMAIL_NOT_VERIFIED') {
          setError('EMAIL_NOT_VERIFIED');
          // Reset resend state for fresh attempt
          setResendSent(false);
          setResendError('');
        } else if (err.status === 403 && err.details?.code === 'ACCOUNT_SUSPENDED') {
          setError('Your account has been suspended. Contact support.');
        } else if (err.status === 429) {
          setError('Too many login attempts. Wait 15 minutes.');
        } else {
          setError(err.message || 'Login failed. Please try again.');
        }
      } else {
        setError('An unexpected error occurred.');
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setError('');
    signin();
  };

  const loginLeftPanel = (
    <>
      <ParticleBackground reducedMotion={reducedMotion} />
      <div className="left-body">
        <div className="left-eyebrow">🔥 Welcome back</div>
        <h1 className="left-title">Your streak is<br/>waiting for <span className="a2">you.</span></h1>
        <p className="left-sub">Every break adds up. Sign back in and keep building the habit that changes everything.</p>

        <div className="streak-card">
          <div className="sc-top">
            <div className="sc-name">Alex Kim's Streak</div>
            <div className="sc-badge">🏆 Top 3%</div>
          </div>
          <div className="streak-num">14</div>
          <div className="streak-label">consecutive days · 267 breaks total</div>
          <div className="week-dots">
            <div className="wd done">M</div>
            <div className="wd done">T</div>
            <div className="wd done">W</div>
            <div className="wd done">T</div>
            <div className="wd done">F</div>
            <div className="wd done">S</div>
            <div className="wd today">S</div>
          </div>
        </div>

        <div className="activity-list">
          <div className="act-item">
            <div className="act-ico">🏅</div>
            <div className="act-body">
              <div className="act-t">Fortnight Force badge unlocked</div>
              <div className="act-s">14-day streak achieved</div>
            </div>
            <div className="act-time">Today</div>
          </div>
          <div className="act-item">
            <div className="act-ico">🧘</div>
            <div className="act-body">
              <div className="act-t">Seated Cat-Cow completed</div>
              <div className="act-s">60 sec · Back &amp; Core</div>
            </div>
            <div className="act-time">9:47 AM</div>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <AuthSplitLayout leftPanel={loginLeftPanel}>
      <div className="form-wrap">
        <div className="form-header">
          <h2 className="form-title">Sign in</h2>
          <p className="form-sub">
            New to MicroMove?{' '}
            <button
              onClick={() => handleNavigation('/signup')}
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
              Create a free account →
            </button>
          </p>
        </div>

        {/* Social buttons — no divider text */}
        <SocialButtons />

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <InputField
            id="f-email"
            label="Email address"
            type="email"
            placeholder="alex@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />

          <InputField
            id="f-pass"
            label="Password"
            type="password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            extraLabelText={
              <button
                type="button"
                onClick={() => handleNavigation('/auth/forgot-password')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  cursor: 'pointer',
                  fontSize: 'inherit',
                  padding: 0
                }}
              >
                Forgot password?
              </button>
            }
          />

          <div className="check-remember">
            <input type="checkbox" id="remember" />
            <label htmlFor="remember">Keep me signed in for 30 days</label>
          </div>

          {error && error === 'EMAIL_NOT_VERIFIED' ? (
            <div style={{
              background: 'rgba(255, 107, 107, 0.08)',
              border: '1px solid rgba(255, 107, 107, 0.25)',
              borderRadius: 10,
              padding: '14px 16px',
              marginBottom: 4,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 16 }}>📧</span>
                <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--fg)' }}>
                  Email not confirmed yet
                </span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--mu2)', margin: '0 0 10px', lineHeight: 1.5 }}>
                We sent a verification link to <strong style={{ color: 'var(--fg)' }}>{email}</strong>.
                Check your inbox and click the link to activate your account.
              </p>

              {resendSent && (
                <div style={{
                  background: 'rgba(0, 200, 100, 0.1)',
                  border: '1px solid rgba(0, 200, 100, 0.3)',
                  borderRadius: 6,
                  padding: '7px 12px',
                  color: '#00c864',
                  fontSize: '0.8rem',
                  marginBottom: 8,
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <span>✅</span> <span>New link sent! Check your inbox.</span>
                </div>
              )}

              {resendError && (
                <div style={{
                  color: '#ff6b6b',
                  fontSize: '0.78rem',
                  marginBottom: 8,
                }}>
                  ⚠️ {resendError}
                </div>
              )}

              <button
                type="button"
                id="login-resend-verify-btn"
                onClick={handleResendVerification}
                disabled={resendCooldown > 0 || resendLoading}
                style={{
                  background: resendCooldown > 0 ? 'transparent' : 'var(--ac)',
                  border: '1px solid var(--ac)',
                  borderRadius: 7,
                  color: resendCooldown > 0 ? 'var(--mu2)' : '#fff',
                  cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  padding: '7px 14px',
                  opacity: resendCooldown > 0 ? 0.65 : 1,
                  transition: 'all 0.2s',
                  fontFamily: 'inherit',
                }}
              >
                {resendLoading
                  ? 'Sending…'
                  : resendCooldown > 0
                    ? `Resend in ${resendCooldown}s`
                    : '📧 Resend verification email'}
              </button>
            </div>
          ) : error ? (
            <div className="alert error-box show">
              <span>⚠️</span> <span>{error}</span>
            </div>
          ) : null}

          <SubmitButton loading={isPending} success={isSuccess}>
            Sign In →
          </SubmitButton>
        </form>

        <div className="signin-link" style={{ textAlign: 'center', marginTop: '18px', fontSize: '.8rem', color: 'var(--mu2)' }}>
          Forgot your email?{' '}
          <button
            type="button"
            onClick={() => handleNavigation('#')}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ac)',
              cursor: 'pointer',
              fontWeight: 600,
              fontFamily: 'inherit',
              fontSize: 'inherit',
              padding: 0
            }}
          >
            Contact support
          </button>
        </div>
      </div>
    </AuthSplitLayout>
  );
}

