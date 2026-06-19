// src/pages/Auth/Signup.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import AuthSplitLayout from '../../components/auth/AuthSplitLayout';
import InputField from '../../components/auth/InputField';
import SubmitButton from '../../components/auth/SubmitButton';
import SocialButtons from '../../components/auth/SocialButtons';
import PasswordStrength from '../../components/auth/PasswordStrength';
import { api, ROUTES, ApiError } from '../../lib/api';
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
    mutationFn: () => api.post(ROUTES.AUTH.signup, {
      first_name: formData.first_name,
      last_name: formData.last_name,
      email: formData.email,
      password: formData.password,
      accept_terms: formData.accept_terms,
      // Tell the backend which origin to use in the Supabase confirmation email.
      // The backend strips localhost and falls back to the first non-localhost
      // FRONTEND_URL entry, so production emails always point to the right domain.
      redirectUrl: window.location.origin,
    }),
    onSuccess: () => {
      // DO NOT store any tokens, redirect to verify email
      // Route to the manual OTP entry page while user waits for the email.
      // When they click the Supabase magic link, AuthCallback at /auth/verify-email
      // will automatically exchange the token_hash and redirect to the dashboard.
      navigate('/verify-email', { state: { email: formData.email } });
    },
    onError: (err: any) => {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setGlobalError(
            <span>
              This email is already registered.{' '}
              <Link to="/login" style={{ color: 'inherit', fontWeight: 700, textDecoration: 'underline' }}>
                Sign in
              </Link>
              {' '}or{' '}
              <Link to="/forgot-password" style={{ color: 'inherit', fontWeight: 700, textDecoration: 'underline' }}>
                reset your password
              </Link>
              .
            </span>
          );
        } else if (err.status === 422 && err.details) {
          const fieldErrors: Record<string, string> = {};
          err.details.forEach((d: any) => {
            fieldErrors[d.field] = d.message;
          });
          setErrors(fieldErrors);
        } else if (err.status === 429) {
          // The backend returns a specific message that distinguishes:
          //  - Supabase email rate limit (2/hour on free plan) → actionable advice
          //  - Backend IP rate limit (authLimiter) → wait message
          setGlobalError(err.message || 'Too many attempts. Please wait a while and try again.');
        } else {
          setGlobalError(err.message || 'Signup failed. Please try again.');
        }
      } else if (err instanceof TypeError && err.message === 'Failed to fetch') {
        setGlobalError('Unable to reach the server. Please check your connection and try again.');
      } else {
        setGlobalError('An unexpected error occurred. Please try again.');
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
    <div className="left-body">
      <div className="left-eyebrow">🌱 Free forever · No credit card</div>
      <h1 className="left-title">Join 12,000+<br/>desk warriors<br/>moving <span style={{ color: 'var(--ac)' }}>pain-free.</span></h1>
      <p className="left-sub">90-second breaks, every 45 minutes. Your body will thank you by Friday.</p>

      <div className="stats-row">
        <div className="stat stat-ac">
          <div className="stat-v">41<span className="stat-pct">%</span></div>
          <div className="stat-l">avg pain reduction</div>
        </div>
        <div className="stat stat-a2">
          <div className="stat-v" style={{ color: 'var(--a2)' }}>94<span className="stat-pct">%</span></div>
          <div className="stat-l">users feel better</div>
        </div>
        <div className="stat stat-a4">
          <div className="stat-v" style={{ color: 'var(--a4)' }}>7.4</div>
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
            <div className="feat-ico">✓</div>
            {text}
          </div>
        ))}
      </div>

      <div className="testi">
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
          <p className="form-sub">Already have one? <Link to="/login">Sign in →</Link></p>
        </div>

        {/* Social buttons — no divider */}
        <SocialButtons />

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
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
              id="terms"
              name="accept_terms"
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

          <SubmitButton loading={isPending}>
            Create Free Account →
          </SubmitButton>

          {/* Bottom row: user avatar + "sign in here" link */}
          <div className="signup-bottom-row">
            <div className="signup-user-avatar">{initials}</div>
            <div className="signup-bottom-txt">
              Have a team licence?{' '}
              <button type="button" onClick={() => navigate('/login')} className="inline-link">
                Sign in here
              </button>
            </div>
          </div>
        </form>
      </div>
    </AuthSplitLayout>
  );
}
