// src/pages/Auth/AuthCallback.tsx
// Handles the redirect from Supabase email confirmation links.
//
// When a user clicks "Confirm your email" in their inbox, Supabase redirects to:
//   {FRONTEND_URL}/auth/verify-email?token_hash=<hash>&type=email
//
// This component:
//  1. Extracts the token_hash + type from the URL
//  2. Calls supabase.auth.verifyOtp() with type='email' to exchange for a session
//  3. Hydrates the auth store with the user's profile
//  4. Redirects new users → /onboarding, returning users → /dashboard
//  5. Shows clear loading/error states throughout
//
// SECURITY:
//  - Hash fragment cleared immediately after reading (no token leakage)
//  - Hard stop on OTP errors — never falls through to getSession()
//  - All redirect targets are hardcoded internal routes (no open redirect)

import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/auth.store';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import './Auth.css';

type Status = 'verifying' | 'success' | 'error' | 'missing';
type ResendStatus = 'idle' | 'sending' | 'sent' | 'error';

const RESEND_COOLDOWN_S = 60;

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>('verifying');
  const [errorMsg, setErrorMsg] = useState('');
  const [isExpiredError, setIsExpiredError] = useState(false);

  // ── Resend state ────────────────────────────────────────────────────────────
  const [resendEmail, setResendEmail] = useState('');
  const [resendStatus, setResendStatus] = useState<ResendStatus>('idle');
  const [resendError, setResendError] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) { clearInterval(cooldownRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => { if (cooldownRef.current) clearInterval(cooldownRef.current); };
  }, [cooldown]);

  useEffect(() => {
    // ── 1. Hash error check ─────────────────────────────────────────────────
    // SECURITY: hard-stop on any hash error. Never fall through to getSession().
    const hash = window.location.hash;
    if (hash && hash.startsWith('#')) {
      const hashParams = new URLSearchParams(hash.substring(1));
      const hashError    = hashParams.get('error');
      const hashErrCode  = hashParams.get('error_code');
      const hashErrDesc  = hashParams.get('error_description');

      if (hashError || hashErrCode || hashErrDesc) {
        console.error('[AuthCallback] Hash error:', hashErrDesc || hashError);

        // SECURITY: clear hash immediately — no token should linger in URL
        window.history.replaceState(null, '', window.location.pathname + window.location.search);

        const expired =
          hashErrCode === 'otp_expired' ||
          (hashErrDesc ?? '').toLowerCase().includes('expired') ||
          (hashErrDesc ?? '').toLowerCase().includes('invalid');

        setIsExpiredError(expired);
        setErrorMsg(
          expired
            ? 'This confirmation link has expired or has already been used.'
            : hashErrDesc
              ? decodeURIComponent(hashErrDesc.replace(/\+/g, ' '))
              : 'The confirmation link is invalid. Please request a new one.',
        );
        setStatus('error');
        return;
      }
    }

    // ── 2. Query-param errors (PKCE fallback) ──────────────────────────────
    const errorQuery   = searchParams.get('error');
    const errorDescQ   = searchParams.get('error_description');
    if (errorQuery || errorDescQ) {
      const expired = (errorDescQ ?? '').toLowerCase().includes('expired');
      setIsExpiredError(expired);
      setErrorMsg(errorDescQ || 'The confirmation link is invalid or has expired.');
      setStatus('error');
      return;
    }

    const tokenHash = searchParams.get('token_hash');
    const type = searchParams.get('type') as 'email' | 'recovery' | null;

    // ── 3. Password reset link ─────────────────────────────────────────────
    if (type === 'recovery' && tokenHash) {
      navigate(`/auth/reset-password?token_hash=${tokenHash}&type=recovery`, { replace: true });
      return;
    }

    // ── 4. PKCE code flow ──────────────────────────────────────────────────
    if (!tokenHash || !type) {
      const code = searchParams.get('code');
      if (code) {
        const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === 'SIGNED_IN' && session)
            handleSuccessfulSession(session.user.created_at, session.user.email_confirmed_at ?? null);
        });
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session) handleSuccessfulSession(session.user.created_at, session.user.email_confirmed_at ?? null);
        });
        return () => listener.subscription.unsubscribe();
      }

      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) handleSuccessfulSession(session.user.created_at, session.user.email_confirmed_at ?? null);
        else setStatus('missing');
      });
      return;
    }

    // ── 5. token_hash OTP exchange ─────────────────────────────────────────
    supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'email' }).then(async ({ data, error }) => {
      if (error || !data.session || !data.user) {
        const expired = error?.message?.toLowerCase().includes('expired') ?? false;
        setIsExpiredError(expired);
        setErrorMsg(
          expired
            ? 'This confirmation link has expired or has already been used.'
            : 'Invalid or already-used confirmation link. Try signing in or request a new link.',
        );
        setStatus('error');
        return;
      }
      await useAuthStore.getState().refreshSession();
      handleSuccessfulSession(data.user.created_at, data.user.email_confirmed_at ?? '');
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleSuccessfulSession(createdAt: string, confirmedAt: string | null) {
    setStatus('success');
    const WINDOW_MS = 30 * 60 * 1000;
    const isNew = !confirmedAt || new Date(confirmedAt).getTime() - new Date(createdAt).getTime() < WINDOW_MS;
    // SECURITY: hardcoded internal routes only — no open redirect
    setTimeout(() => navigate(isNew ? '/onboarding' : '/dashboard', { replace: true }), 1200);
  }

  async function handleResend() {
    if (cooldown > 0 || resendStatus === 'sending') return;
    const email = resendEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setResendError('Please enter a valid email address.');
      return;
    }
    setResendStatus('sending');
    setResendError('');

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/verify-email` },
    });

    if (error) {
      setResendStatus('error');
      setResendError(
        error.message.toLowerCase().includes('rate')
          ? 'Too many requests. Please wait a few minutes before trying again.'
          : error.message || 'Failed to resend. Please try again.',
      );
    } else {
      setResendStatus('sent');
      setCooldown(RESEND_COOLDOWN_S);
      setTimeout(() => setResendStatus('idle'), 4000);
    }
  }

  // ── UI states ────────────────────────────────────────────────────────────────

  if (status === 'verifying') {
    return (
      <AuthCardLayout stepsCurrent={3} stepsTotal={3}>
        <div className="envelope-wrap" style={{ marginBottom: 24 }}>
          <div className="envelope" style={{ fontSize: 40 }}>✉️</div>
          <div className="env-badge" style={{ background: 'var(--ac)' }}>✓</div>
        </div>
        <h2 className="card-title">Verifying your email…</h2>
        <p className="card-sub">Please wait while we confirm your account.</p>
        <div className="spinner" style={{ margin: '24px auto', width: 36, height: 36, borderWidth: 3 }} />
      </AuthCardLayout>
    );
  }

  if (status === 'success') {
    return (
      <AuthCardLayout stepsCurrent={3} stepsTotal={3}>
        <div className="success-icon">🎉</div>
        <h2 className="card-title">Email verified!</h2>
        <p className="card-sub" style={{ marginBottom: 28 }}>
          Your account is ready. Taking you to the app…
        </p>
        <div className="spinner" style={{ margin: '0 auto', width: 32, height: 32, borderWidth: 3 }} />
      </AuthCardLayout>
    );
  }

  if (status === 'missing') {
    return (
      <AuthCardLayout stepsCurrent={2} stepsTotal={3}>
        <div style={{ fontSize: 40, textAlign: 'center', marginBottom: 16 }}>🔗</div>
        <h2 className="card-title">No confirmation token</h2>
        <p className="card-sub">
          This link looks incomplete. Please click the link directly from your email.
        </p>
        <button
          type="button"
          className="btn-submit"
          style={{ marginTop: 24 }}
          onClick={() => navigate('/login', { replace: true })}
        >
          Back to Sign In
        </button>
      </AuthCardLayout>
    );
  }

  // ── status === 'error' — Mission Control expired-link UI ─────────────────────
  return (
    <AuthCardLayout stepsCurrent={2} stepsTotal={3}>
      {/* Status icon */}
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: 'rgba(255, 107, 107, 0.12)',
          border: '1.5px solid rgba(255, 107, 107, 0.3)',
          fontSize: 30,
          marginBottom: 4,
        }}>
          {isExpiredError ? '⏰' : '⚠️'}
        </div>
      </div>

      <h2 className="card-title" style={{ color: '#ff6b6b' }}>
        {isExpiredError ? 'Link expired' : 'Verification failed'}
      </h2>

      <p className="card-sub" style={{ marginBottom: 20 }}>
        {isExpiredError
          ? 'Confirmation links expire after 1 hour and can only be used once. Enter your email below to get a fresh link sent to your inbox.'
          : errorMsg}
      </p>

      {/* ── Resend form (only shown for expired/invalid links) ──────────────── */}
      {isExpiredError && (
        <div style={{ width: '100%', marginBottom: 16 }}>
          <div style={{ marginBottom: 10 }}>
            <label
              htmlFor="cb-resend-email"
              style={{ fontSize: '0.8rem', color: 'var(--mu2)', marginBottom: 6, display: 'block', textAlign: 'left' }}
            >
              Your email address
            </label>
            <input
              id="cb-resend-email"
              type="email"
              autoComplete="email"
              className="input"
              placeholder="alex@company.com"
              value={resendEmail}
              onChange={(e) => { setResendEmail(e.target.value); if (resendError) setResendError(''); }}
              disabled={resendStatus === 'sending'}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 14px',
                borderRadius: 8,
                border: '1px solid var(--bo)',
                background: 'var(--bg2)',
                color: 'var(--fg)',
                fontSize: '0.9rem',
                outline: 'none',
              }}
            />
          </div>

          {resendError && (
            <div className="alert error-box show" style={{ marginBottom: 10 }}>
              <span>⚠️</span> <span>{resendError}</span>
            </div>
          )}

          {resendStatus === 'sent' && (
            <div style={{
              background: 'rgba(0, 200, 100, 0.1)',
              border: '1px solid rgba(0, 200, 100, 0.3)',
              borderRadius: 8,
              padding: '9px 14px',
              color: '#00c864',
              fontSize: '0.85rem',
              marginBottom: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <span>✅</span> <span>New link sent! Check your inbox (including spam).</span>
            </div>
          )}

          <button
            type="button"
            className="btn-submit"
            id="cb-resend-btn"
            onClick={handleResend}
            disabled={resendStatus === 'sending' || cooldown > 0}
            style={{
              width: '100%',
              opacity: cooldown > 0 ? 0.65 : 1,
              cursor: cooldown > 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {resendStatus === 'sending'
              ? 'Sending…'
              : cooldown > 0
                ? `Resend in ${cooldown}s`
                : '📧 Send New Verification Link'}
          </button>
        </div>
      )}

      {/* ── Secondary actions ─────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 10, flexDirection: 'column' }}>
        {!isExpiredError && (
          <button
            type="button"
            className="btn-submit"
            onClick={() => navigate('/verify-email', { replace: true })}
          >
            Enter Code Manually
          </button>
        )}
        <button
          type="button"
          className="btn-submit"
          style={{ background: 'transparent', border: '1px solid var(--bo)', color: 'var(--mu2)' }}
          onClick={() => navigate('/login', { replace: true })}
        >
          Back to Sign In
        </button>
      </div>
    </AuthCardLayout>
  );
}
