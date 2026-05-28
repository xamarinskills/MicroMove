// src/pages/Auth/ResendVerificationPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import InputField from '../../components/auth/InputField';
import SubmitButton from '../../components/auth/SubmitButton';
import './Auth.css';

export default function ResendVerificationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get('email') || '';

  const [useManual, setUseManual] = useState(!initialEmail);
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [sent, setSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [errorObj, setErrorObj] = useState(null);

  const MAX_ATTEMPTS = 3;
  const isLimited = attempts >= MAX_ATTEMPTS;

  // Countdown bar after send
  useEffect(() => {
    let t;
    if (countdown > 0) t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleResend = (e) => {
    e?.preventDefault();
    setErrorObj(null);
    if (isLimited) {
      setErrorObj({ type: 'limit', msg: "You've reached the maximum resend attempts. Please contact support." });
      return;
    }
    if (!email) {
      setErrorObj({ type: 'email', msg: 'Please enter a valid email address.' });
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setAttempts(prev => prev + 1);
      setSent(true);
      setCountdown(60);
      setLoading(false);
    }, 1200);
  };

  // Percentage of countdown bar remaining
  const barPct = countdown > 0 ? Math.round((countdown / 60) * 100) : 0;

  return (
    <AuthCardLayout navActionLabel="← Back to sign in" navActionTo="/login">

      {/* Animated icon */}
      <div className="resend-icon-wrap">
        <div className="resend-anim-icon">
          <span>📬</span>
          <div className="resend-badge">!</div>
        </div>
      </div>

      <h2 className="card-title">Resend Verification</h2>
      <p className="card-sub">
        {sent
          ? 'A new verification code has been sent.'
          : "Didn't receive the email? We'll send you a new 6-digit code."}
      </p>

      {/* Rate limit warning */}
      {isLimited && (
        <div className="alert error-box show" style={{ marginBottom: '20px' }}>
          <span>🚫</span>
          <span>Maximum attempts reached. Please <Link to="#" style={{ color: 'var(--a3)', fontWeight: 600 }}>contact support</Link>.</span>
        </div>
      )}

      {/* Sender warning */}
      {attempts > 0 && !isLimited && (
        <div className="token-warning" style={{ marginBottom: '20px' }}>
          <span>⚠️</span>
          <span>Attempt {attempts} of {MAX_ATTEMPTS}. Check your spam folder too.</span>
        </div>
      )}

      {/* Email display or manual input */}
      {!useManual ? (
        <div className="current-email-box">
          <div className="ceb-label">SENDING TO</div>
          <div className="ceb-email">{email}</div>
          <button type="button" className="ceb-change" onClick={() => setUseManual(true)}>
            Not your email? Use a different address →
          </button>
        </div>
      ) : (
        <form onSubmit={handleResend} style={{ textAlign: 'left', marginBottom: '8px' }}>
          <InputField
            id="f-email"
            label="Email address"
            type="email"
            placeholder="alex@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrorObj(null);
            }}
            error={errorObj?.type === 'email' ? errorObj.msg : ''}
            required
            autoFocus
          />
        </form>
      )}

      {/* Countdown bar after successful send */}
      {sent && countdown > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <div className="verify-bar">
            <div className="verify-fill resend-fill" style={{ width: `${barPct}%` }} />
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--mu2)', marginTop: '6px', textAlign: 'center' }}>
            Can resend again in <strong>{countdown}s</strong>
          </div>
        </div>
      )}

      <SubmitButton
        loading={loading}
        disabled={isLimited || (sent && countdown > 0)}
        onClick={useManual ? handleResend : handleResend}
        style={{ marginTop: '8px' }}
      >
        {sent ? 'Resend Again' : 'Resend Verification Email'}
      </SubmitButton>

      {/* Divider */}
      <div className="div-sep">
        <div className="div-line" />
        <div className="div-txt">other options</div>
        <div className="div-line" />
      </div>

      {/* Alternative action buttons */}
      <div className="alt-actions">
        <button
          type="button"
          className="alt-btn"
          onClick={() => navigate(`/verify-email?email=${encodeURIComponent(email)}`)}
        >
          <span>🔢</span> I have a code — Enter it now
        </button>
        <button
          type="button"
          className="alt-btn"
          onClick={() => navigate('/signup')}
        >
          <span>🔄</span> Start over with a new account
        </button>
        <button
          type="button"
          className="alt-btn"
          onClick={() => {}}
        >
          <span>💬</span> Contact support
        </button>
      </div>

    </AuthCardLayout>
  );
}
