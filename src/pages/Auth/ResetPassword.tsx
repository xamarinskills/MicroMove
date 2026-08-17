// src/pages/Auth/ResetPassword.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import InputField from '../../components/auth/InputField';
import SubmitButton from '../../components/auth/SubmitButton';
import PasswordStrength from '../../components/auth/PasswordStrength';
import { api, ROUTES, ApiError } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import './Auth.css';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<{ message: string; expired?: boolean } | null>(null);
  
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(3);
  
  // Track if we have a valid recovery session
  const [hasRecoverySession, setHasRecoverySession] = useState(false);

  useEffect(() => {
    // Only the PASSWORD_RECOVERY event signals a valid password-reset flow.
    // getSession() cannot distinguish a recovery session from a regular session,
    // so we intentionally omit it here.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && session) {
        setHasRecoverySession(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (password.length < 8) newErrors.password = 'Must be at least 8 characters';
    if (password !== confirm) newErrors.confirm = 'Passwords do not match';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const { mutate: resetPassword, isPending } = useMutation({
    mutationFn: async () => {
      try {
        return await api.patch(ROUTES.AUTH.resetPassword, { 
          new_password: password, 
          confirm_password: confirm 
        });
      } catch (err: any) {
        // Fallback to direct Supabase Auth SDK if API server is unreachable/offline
        const { data, error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        return data;
      }
    },
    onSuccess: async () => {
      setSuccess(true);
      // Ensure we clear the recovery session locally
      await supabase.auth.signOut();
    },
    onError: (err: any) => {
      if (err instanceof ApiError) {
        if (err.status === 400 && err.details) {
          const fieldErrors: Record<string, string> = {};
          err.details.forEach((d: any) => {
            fieldErrors[d.field] = d.message;
          });
          setErrors(fieldErrors);
        } else if (err.status === 401) {
          setGlobalError({ message: 'Reset link expired. Request a new one.', expired: true });
        } else {
          setGlobalError({ message: err.message || 'Failed to reset password.' });
        }
      } else {
        setGlobalError({ message: 'An unexpected error occurred.' });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setGlobalError(null);
    resetPassword();
  };

  useEffect(() => {
    let timer: any;
    if (success) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            navigate('/login');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [success, navigate]);

  return (
    <AuthCardLayout 
      navActionLabel={!success ? "Cancel" : null}
      navActionTo="/login"
    >
      {!success ? (
        <>
          <h2 className="card-title">Create new password</h2>
          <p className="card-sub" style={{ marginBottom: '28px' }}>
            Your new password must be unique from those previously used.
          </p>

          <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
            <InputField
              id="f-pass"
              label="New Password"
              name="password"
              type="password"
              placeholder="Min. 8 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors(prev => ({...prev, password: ''}));
              }}
              error={errors.password}
              autoFocus
            />

            <PasswordStrength password={password} />

            <InputField
              id="f-confirm"
              label="Confirm New Password"
              name="confirm"
              type="password"
              placeholder="Repeat password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                setErrors(prev => ({...prev, confirm: ''}));
              }}
              error={errors.confirm}
            />

            {globalError && (
              <div className="alert error-box show" style={{ marginTop: '1rem' }}>
                <span>⚠️</span> 
                <span>
                  {globalError.message}
                  {globalError.expired && (
                    <> <Link to="/forgot-password" style={{ color: 'var(--ac)', textDecoration: 'underline' }}>Request a new one</Link></>
                  )}
                </span>
              </div>
            )}

            <SubmitButton 
              loading={isPending} 
              success={success}
              style={{ marginTop: '24px' }}
              disabled={!hasRecoverySession && !isPending} // Disable if no valid token
            >
              {!hasRecoverySession ? 'Waiting for secure link...' : 'Reset Password & Sign In'}
            </SubmitButton>

          </form>
        </>
      ) : (
        <>
          <div className="envelope-wrap" style={{ margin: '0 auto 24px', animation: 'none' }}>
            <div style={{ width: '80px', height: '80px', background: 'rgba(53,241,200,0.1)', border: '1.5px solid rgba(53,241,200,0.4)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem' }}>
              ✓
            </div>
          </div>
          <h2 className="card-title">Success!</h2>
          <p className="card-sub" style={{ marginBottom: '28px' }}>
            Password updated! Other sessions signed out.
          </p>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            Redirecting to login in <span style={{ color: 'var(--accent)', fontWeight: '700' }}>{countdown}</span> seconds...
          </div>
        </>
      )}
    </AuthCardLayout>
  );
}
