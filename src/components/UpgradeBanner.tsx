import React from 'react';
import { Link } from 'react-router-dom';

interface UpgradeBannerProps {
  featureName: string;
  requiredPlan: 'basic' | 'basic_plus' | 'pro' | 'team' | 'plus';
}

export default function UpgradeBanner({ featureName, requiredPlan }: UpgradeBannerProps) {
  const planName = requiredPlan === 'basic_plus' ? 'Basic+' : requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1);

  return (
    <div style={{
      position: 'absolute',
      top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(10, 10, 10, 0.6)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10,
      borderRadius: 'inherit'
    }}>
      <div style={{
        background: 'rgba(20, 20, 20, 0.9)',
        border: '1px solid rgba(53, 241, 200, 0.2)',
        borderRadius: '16px',
        padding: '32px',
        textAlign: 'center',
        maxWidth: '360px',
        boxShadow: '0 24px 48px rgba(0,0,0,0.4)',
        fontFamily: 'Inter, sans-serif'
      }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>💎</div>
        <h3 style={{ fontSize: '1.25rem', color: '#fff', marginBottom: '8px', fontWeight: 600 }}>
          Unlock {featureName}
        </h3>
        <p style={{ fontSize: '0.95rem', color: 'rgba(255,255,255,0.6)', marginBottom: '24px', lineHeight: 1.5 }}>
          This feature requires the {planName} plan. Upgrade your account to gain full access.
        </p>
        <Link 
          to="/settings?tab=billing"
          style={{
            display: 'inline-block',
            background: 'var(--ac, #35F1C8)',
            color: '#000',
            padding: '12px 24px',
            borderRadius: '8px',
            fontWeight: 600,
            textDecoration: 'none',
            transition: 'opacity 0.2s'
          }}
        >
          View Plans
        </Link>
      </div>
    </div>
  );
}
