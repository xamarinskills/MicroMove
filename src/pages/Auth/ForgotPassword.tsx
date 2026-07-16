// src/pages/Auth/ForgotPassword.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import InputField from '../../components/auth/InputField';
import SubmitButton from '../../components/auth/SubmitButton';
import { api, ROUTES } from '../../lib/api';
import './Auth.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [success, setSuccess] = useState(false);

  const { mutate: forgotPassword, isPending } = useMutation({
    mutationFn: () => api.post(ROUTES.AUTH.forgotPassword, { email }),
    onSettled: () => {
      // ALWAYS onSuccess (even 400), backend always returns 200, 
      // show success state regardless of response.
      setSuccess(true);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    forgotPassword();
  };

  return (
    <AuthCardLayout navActionLabel="← Back to sign in" navActionTo="/login">

      {/* Animated ripple icon circle */}
      <div className="icon-circle">
        <div className="icon-ripple" />
        <div className="icon-ripple ripple-2" />
        <span className="icon-glyph">🔐</span>
      </div>

      {!success ? (
        <>
          <h2 className="card-title">Forgot your password?</h2>
          <p className="card-sub" style={{ marginBottom: '28px' }}>
            No worries! Enter your email and we'll send you a reset link.
          </p>

          {/* Token expiry notice */}
          <div className="token-warning">
            <span>⚠️</span>
            <span>Reset links expire after <strong>15 minutes</strong> for security.</span>
          </div>

          <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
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
            <SubmitButton loading={isPending} success={success} style={{ marginTop: '24px' }}>
              Send Reset Link
            </SubmitButton>

          </form>

          <Link to="/login" className="back-link">← Back to sign in</Link>
        </>
      ) : (
        <>
          <h2 className="card-title">Check your email</h2>
          <p className="card-sub" style={{ marginBottom: '28px' }}>
            If this email is registered, a reset link has been sent.
          </p>

          <div className="tip-card-green">
            <div className="tip-head-green">💡 Tip</div>
            If you don't see the email in your inbox within a few minutes, please check your spam folder or try resending.
          </div>

          <Link
            to="/login"
            className="btn-submit"
            style={{ textDecoration: 'none', display: 'flex', marginBottom: '16px' }}
          >
            Return to sign in
          </Link>

          <div style={{ fontSize: '0.8rem', color: 'var(--mu2)' }}>
            Didn't receive the email?{' '}
            <button
              onClick={() => setSuccess(false)}
              style={{ background: 'none', border: 'none', color: 'var(--ac)', fontWeight: 600, cursor: 'pointer', padding: 0 }}
            >
              Try again
            </button>
          </div>
        </>
      )}
    </AuthCardLayout>
  );
}
