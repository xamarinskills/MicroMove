// src/pages/Auth/AuthCallback.tsx
// Handles the redirect from Supabase email confirmation links.
//
// When a user clicks "Confirm your mail" in their inbox, Supabase redirects to:
//   {FRONTEND_URL}/auth/verify-email?token_hash=<hash>&type=email
//
// This component:
//  1. Extracts the token_hash + type from the URL
//  2. Calls supabase.auth.verifyOtp() with type='email' to exchange for a session
//  3. Hydrates the auth store with the user's profile
//  4. Redirects new users → /onboarding, returning users → /dashboard
//  5. Shows clear loading/error states throughout

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/auth.store';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import './Auth.css';

type Status = 'verifying' | 'success' | 'error' | 'missing';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>('verifying');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    // 1. Check for errors in the hash fragment (e.g. #error=access_denied&error_code=otp_expired)
    //    SECURITY: if the hash has an error, we MUST hard-stop here.
    //    Never fall through to getSession() — an active session must NOT
    //    silently bypass a failed email verification (OTP expired / invalid link).
    const hash = window.location.hash;
    if (hash && hash.startsWith('#')) {
      const hashParams = new URLSearchParams(hash.substring(1));
      const hashError = hashParams.get('error');
      const hashErrorCode = hashParams.get('error_code');
      const hashErrorDesc = hashParams.get('error_description');

      if (hashError || hashErrorCode || hashErrorDesc) {
        console.error('[AuthCallback] Hash error — stopping auth flow:', hashErrorDesc || hashError);

        // Clear the hash from the browser URL so the user can't accidentally
        // refresh and re-trigger with stale/expired fragment.
        window.history.replaceState(null, '', window.location.pathname + window.location.search);

        const isExpired = hashErrorCode === 'otp_expired' || (hashErrorDesc ?? '').toLowerCase().includes('expired');
        setErrorMsg(
          isExpired
            ? 'Your confirmation link has expired. Please request a new one.'
            : hashErrorDesc
              ? decodeURIComponent(hashErrorDesc.replace(/\+/g, ' '))
              : 'The confirmation link is invalid. Please request a new one.'
        );
        setStatus('error');
        return; // ← hard stop: no session fallback
      }
    }

    // 2. Check for errors in the query parameters (PKCE flow error fallback)
    const errorQuery = searchParams.get('error');
    const errorDescQuery = searchParams.get('error_description');
    if (errorQuery || errorDescQuery) {
      console.error('[AuthCallback] Query contains error:', errorDescQuery || errorQuery);
      setErrorMsg(
        errorDescQuery || 'The confirmation link is invalid or has expired. Please try signing in again.'
      );
      setStatus('error');
      return;
    }

    const tokenHash = searchParams.get('token_hash');
    const type = searchParams.get('type') as 'email' | 'recovery' | null;

    // Handle password reset link (type=recovery) → send to reset-password page
    if (type === 'recovery' && tokenHash) {
      navigate(`/auth/reset-password?token_hash=${tokenHash}&type=recovery`, { replace: true });
      return;
    }

    if (!tokenHash || !type) {
      // With PKCE flow, Supabase appends ?code=... to the URL.
      // supabase-js automatically intercepts this and exchanges it for a session.
      // We listen to the auth state change to know when the exchange is complete.
      const code = searchParams.get('code');
      
      if (code) {
        const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === 'SIGNED_IN' && session) {
            handleSuccessfulSession(session.user.created_at, session.user.email_confirmed_at ?? null);
          }
        });
        
        // Also check if it's already done
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session) {
            handleSuccessfulSession(session.user.created_at, session.user.email_confirmed_at ?? null);
          }
        });

        return () => {
          authListener.subscription.unsubscribe();
        };
      }

      // No token params at all — check if Supabase already handled it via hash fragment
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          handleSuccessfulSession(session.user.created_at, session.user.email_confirmed_at ?? null);
        } else {
          setStatus('missing');
        }
      });
      return;
    }

    // Exchange token_hash for a live session
    supabase.auth
      .verifyOtp({ token_hash: tokenHash, type: 'email' })
      .then(async ({ data, error }) => {
        if (error || !data.session || !data.user) {
          console.error('[AuthCallback] verifyOtp failed:', error?.message);
          setErrorMsg(
            error?.message?.toLowerCase().includes('expired')
              ? 'Your confirmation link has expired. Please request a new one.'
              : 'Invalid or already-used confirmation link. Try signing in or request a new link.'
          );
          setStatus('error');
          return;
        }

        // Hydrate auth store
        await useAuthStore.getState().refreshSession();

        handleSuccessfulSession(data.user.created_at, data.user.email_confirmed_at ?? '');
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleSuccessfulSession(createdAt: string, confirmedAt: string | null) {
    setStatus('success');

    // Detect new user: confirmed within 30 min of signup → go to onboarding
    const WINDOW_MS = 30 * 60 * 1000;
    const isNew =
      !confirmedAt ||
      new Date(confirmedAt).getTime() - new Date(createdAt).getTime() < WINDOW_MS;

    setTimeout(() => {
      navigate(isNew ? '/onboarding' : '/dashboard', { replace: true });
    }, 1200);
  }

  // ── UI ───────────────────────────────────────────────────────────────────────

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

  // status === 'error'
  return (
    <AuthCardLayout stepsCurrent={2} stepsTotal={3}>
      <div style={{ fontSize: 40, textAlign: 'center', marginBottom: 16 }}>⚠️</div>
      <h2 className="card-title" style={{ color: '#ff6b6b' }}>Verification failed</h2>
      <p className="card-sub" style={{ marginBottom: 20 }}>{errorMsg}</p>

      <div style={{ display: 'flex', gap: 12, flexDirection: 'column' }}>
        <button
          type="button"
          className="btn-submit"
          onClick={() => navigate('/verify-email', { replace: true })}
        >
          Enter Code Manually
        </button>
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
