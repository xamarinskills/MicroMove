// src/pages/Auth/VerifyEmail.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useLocation, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import { api, ROUTES, ApiError } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/auth.store';
import './Auth.css';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const email = location.state?.email || searchParams.get('email') || '';

  const [errorObj, setErrorObj] = useState<{ type: string; msg: string } | null>(null);
  const [resendTimer, setResendTimer] = useState(0);
  const canResend = resendTimer === 0;

  // Listen for login from another tab (when user clicks magic link)
  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        // Simple heuristic for new user vs returning
        const isNew = session.user.created_at === session.user.last_sign_in_at;
        useAuthStore.getState().refreshSession().then(() => {
          navigate(isNew ? '/onboarding' : '/dashboard');
        });
      }
    });
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  useEffect(() => {
    let timer: any;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const { mutate: resend, isPending: isResending } = useMutation({
    mutationFn: () => api.post(ROUTES.AUTH.resendVerification, { email }),
    onSuccess: () => {
      setResendTimer(60);
      setErrorObj(null);
    },
    onError: (err: any) => {
      setErrorObj({ type: 'resend', msg: err.message || 'Failed to resend link.' });
    }
  });

  const handleResend = () => {
    if (!canResend || !email) return;
    resend();
  };

  const getEmailProviderLink = () => {
    if (email.endsWith('@gmail.com')) return 'https://mail.google.com';
    if (email.endsWith('@yahoo.com')) return 'https://mail.yahoo.com';
    if (email.endsWith('@outlook.com') || email.endsWith('@hotmail.com')) return 'https://outlook.live.com';
    return null;
  };
  const providerLink = getEmailProviderLink();

  return (
    <AuthCardLayout stepsCurrent={2} stepsTotal={3}>
      {/* Animated envelope icon */}
      <div className="envelope-wrap">
        <div className="envelope">✉️</div>
        <div className="env-badge">1</div>
      </div>

      <h2 className="card-title">Check your email</h2>
      <p className="card-sub">
        We've sent a secure magic link to
      </p>
      <div className="email-display">{email}</div>

      <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <p style={{ textAlign: 'center', color: 'var(--text-sub)', fontSize: '14px', lineHeight: '1.5' }}>
          Click the link in the email to securely sign in.<br />
          This window will automatically update.
        </p>

        {providerLink && (
          <a 
            href={providerLink} 
            target="_blank" 
            rel="noopener noreferrer"
            className="btn-submit"
            style={{ textDecoration: 'none', textAlign: 'center' }}
          >
            Open Mail
          </a>
        )}
      </div>

      {errorObj && (
        <div className="alert error-box show" style={{ justifyContent: 'center', marginTop: '20px' }}>
          {errorObj.msg}
        </div>
      )}

      {/* Tips card */}
      <div className="check-email-tip" style={{ marginTop: '32px' }}>
        <div className="tip-head">💡 Can't find the email?</div>
        <ul className="tip-list">
          <li>Check your spam / junk folder</li>
          <li>Allow emails from hello@micromove.app</li>
        </ul>
      </div>

      {/* Resend + wrong email links */}
      <div className="resend-row" style={{ marginTop: '24px' }}>
        <span>Didn't receive it?</span>
        <button
          type="button"
          className={`resend-btn${canResend && !isResending ? ' active' : ''}`}
          onClick={handleResend}
          disabled={!canResend || isResending}
        >
          {isResending ? 'Resending...' : canResend ? 'Resend link' : `Resend in ${resendTimer}s`}
        </button>
      </div>

      <div className="wrong-email-row">
        <Link to="/signup" className="wrong-email-link">
          ← Wrong email? Go back and change it
        </Link>
      </div>
    </AuthCardLayout>
  );
}
