// src/components/AuthModal.jsx
// Sign up / Sign in modal. Opens when any "Start Free" button is clicked.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signUp, signIn } from '../services/authService';
import './AuthModal.css';

export default function AuthModal({ onClose }) {
  const [mode, setMode]       = useState('signup'); // 'signup' | 'signin'
  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        if (!name.trim()) { setError('Please enter your name.'); setLoading(false); return; }
        if (password.length < 6) { setError('Password must be at least 6 characters.'); setLoading(false); return; }
        await signUp({ email: email.trim(), password, fullName: name.trim() });
        // After signup Supabase sends a confirmation email in production.
        // For dev (email confirm disabled) the session is available immediately.
        onClose();
        navigate('/onboarding');
      } else {
        await signIn({ email: email.trim(), password });
        onClose();
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Close on overlay click
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="auth-overlay" onClick={handleOverlayClick}>
      <div className="auth-modal">
        <button className="auth-close" onClick={onClose} aria-label="Close">✕</button>

        <div className="auth-logo">Micro<span>Move</span></div>

        {mode === 'signup' ? (
          <>
            <div className="auth-title">Start for Free 🚀</div>
            <div className="auth-sub">
              Build your personalised daily movement routine in 60 seconds.
            </div>
            <div className="auth-benefit">
              <span>✓</span> Free forever · no credit card needed
              <span>✓</span> 2-min setup
            </div>
          </>
        ) : (
          <>
            <div className="auth-title">Welcome back 👋</div>
            <div className="auth-sub">Sign in to continue your streak.</div>
          </>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="auth-field">
              <label>Your Name</label>
              <input
                type="text"
                placeholder="Alex Johnson"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                autoFocus
              />
            </div>
          )}

          <div className="auth-field">
            <label>Email</label>
            <input
              type="email"
              placeholder="alex@company.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoFocus={mode === 'signin'}
            />
          </div>

          <div className="auth-field">
            <label>Password</label>
            <input
              type="password"
              placeholder={mode === 'signup' ? 'Min. 6 characters' : '········'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <div className="auth-error">⚠️ {error}</div>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? (
              <><div className="auth-spinner" />{mode === 'signup' ? 'Creating account…' : 'Signing in…'}</>
            ) : (
              mode === 'signup' ? 'Create Account & Continue →' : 'Sign In →'
            )}
          </button>
        </form>

        <div className="auth-toggle">
          {mode === 'signup' ? (
            <>Already have an account?{' '}
              <button onClick={() => { setMode('signin'); setError(''); }}>Sign in</button>
            </>
          ) : (
            <>Don't have an account?{' '}
              <button onClick={() => { setMode('signup'); setError(''); }}>Start free</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
