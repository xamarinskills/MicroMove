// src/components/auth/SocialButtons.jsx
import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';

// Proper SVG icons for each provider
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

const AppleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.05 2.53.68 3.09.68.74 0 2-.69 3.39-.68 1.63.01 2.91.56 3.73 1.5-3.08 1.83-2.58 5.76.62 7.03-.78 1.95-1.85 3.5-2.83 4.44M12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.02 4.5-3.74 4.25z"/>
  </svg>
);

const MicrosoftIcon = () => (
  <svg width="18" height="18" viewBox="0 0 21 21">
    <rect x="1" y="1" width="9" height="9" fill="#F25022"/>
    <rect x="11" y="1" width="9" height="9" fill="#7FBA00"/>
    <rect x="1" y="11" width="9" height="9" fill="#00A4EF"/>
    <rect x="11" y="11" width="9" height="9" fill="#FFB900"/>
  </svg>
);

const PROVIDERS = [
  { id: 'google', oauthKey: 'google', label: 'Google', Icon: GoogleIcon, spinnerColor: '#4285F4' },
  { id: 'apple', oauthKey: 'apple', label: 'Apple', Icon: AppleIcon, spinnerColor: 'var(--text)' },
  { id: 'microsoft', oauthKey: 'azure', label: 'Microsoft', Icon: MicrosoftIcon, spinnerColor: '#00A4EF' },
];

/**
 * @param {{ showDivider?: boolean, dividerText?: string, enabledProviders?: string[] }} props
 */
export default function SocialButtons({
  showDivider = false,
  dividerText = 'or continue with email',
  enabledProviders = [],
}) {
  const [loadingProvider, setLoadingProvider] = useState(null);
  const [oauthError, setOauthError] = useState('');

  const handleSocial = async (provider) => {
    if (!enabledProviders.includes(provider.id)) return;
    setOauthError('');
    setLoadingProvider(provider.id);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider.oauthKey,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setOauthError(error.message || `${provider.label} sign-in is unavailable.`);
        setLoadingProvider(null);
      }
    } catch (err) {
      setOauthError(err?.message || `${provider.label} sign-in failed.`);
      setLoadingProvider(null);
    }
  };

  return (
    <>
      <div className="social-row" data-testid="social-auth-row">
        {PROVIDERS.map((provider) => {
          const isEnabled = enabledProviders.includes(provider.id);
          const { Icon } = provider;
          return (
            <button
              key={provider.id}
              type="button"
              className="social-btn"
              data-testid={`social-btn-${provider.id}`}
              onClick={() => handleSocial(provider)}
              disabled={!isEnabled || !!loadingProvider}
              aria-disabled={!isEnabled || !!loadingProvider}
              title={
                isEnabled
                  ? `Continue with ${provider.label}`
                  : `${provider.label} sign-in is coming soon — please use email below`
              }
              style={
                !isEnabled
                  ? { opacity: 0.55, cursor: 'not-allowed', position: 'relative' }
                  : undefined
              }
            >
              {loadingProvider === provider.id ? (
                <div
                  className="spinner"
                  style={{ borderTopColor: provider.spinnerColor, borderColor: 'rgba(255,255,255,0.2)' }}
                />
              ) : (
                <Icon />
              )}
              <span>{provider.label}</span>
              {!isEnabled && (
                <span
                  style={{
                    fontSize: '0.6rem',
                    fontWeight: 600,
                    padding: '1px 5px',
                    borderRadius: '4px',
                    background: 'rgba(255,255,255,0.08)',
                    color: 'var(--muted, #9aa0ae)',
                    marginLeft: '2px',
                  }}
                >
                  Soon
                </span>
              )}
            </button>
          );
        })}
      </div>

      {oauthError && (
        <div role="alert" style={{ color: '#f87171', fontSize: '0.78rem', marginTop: '8px', textAlign: 'center' }}>
          {oauthError}
        </div>
      )}

      {showDivider && (
        <div className="or-div">
          <div className="or-line" />
          <div className="or-txt">{dividerText}</div>
          <div className="or-line" />
        </div>
      )}
    </>
  );
}
