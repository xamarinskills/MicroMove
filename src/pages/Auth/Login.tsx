// src/pages/Auth/Login.tsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import AuthSplitLayout from '../../components/auth/AuthSplitLayout';
import InputField from '../../components/auth/InputField';
import SubmitButton from '../../components/auth/SubmitButton';
import SocialButtons from '../../components/auth/SocialButtons';
import { api, ROUTES, ApiError } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/auth.store';
import './Auth.css';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const { mutate: signin, isPending } = useMutation({
    mutationFn: () => api.post(ROUTES.AUTH.signin, { email, password }),
    onSuccess: async (data: any) => {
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
  );

  return (
    <AuthSplitLayout leftPanel={loginLeftPanel}>
      <div className="form-wrap">
        <div className="form-header">
          <h2 className="form-title">Sign in</h2>
          <p className="form-sub">New to MicroMove? <Link to="/signup">Create a free account →</Link></p>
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
            extraLabelText={<Link to="/auth/forgot-password">Forgot password?</Link>}
          />

          <div className="check-remember">
            <input type="checkbox" id="remember" />
            <label htmlFor="remember">Keep me signed in for 30 days</label>
          </div>

          {error && error === 'EMAIL_NOT_VERIFIED' ? (
            <div className="alert error-box show">
              <span>⚠️</span> 
              <span>
                Please verify your email.{' '}
                <Link to={`/verify-email?email=${encodeURIComponent(email)}`} style={{ color: 'var(--ac)', textDecoration: 'underline' }}>
                  Resend verification
                </Link>
              </span>
            </div>
          ) : error ? (
            <div className="alert error-box show">
              <span>⚠️</span> <span>{error}</span>
            </div>
          ) : null}

          <SubmitButton loading={isPending}>
            Sign In →
          </SubmitButton>
        </form>

        <div className="signin-link" style={{ textAlign: 'center', marginTop: '18px', fontSize: '.8rem', color: 'var(--mu2)' }}>
          Forgot your email? <Link to="#" style={{ color: 'var(--ac)', textDecoration: 'none', fontWeight: 600 }}>Contact support</Link>
        </div>
      </div>
    </AuthSplitLayout>
  );
}
