// src/components/auth/AuthCardLayout.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import AnimatedBackground from './AnimatedBackground';
import Cursor from '../Cursor';

/**
 * @param {Object} props
 * @param {React.ReactNode} props.children
 * @param {string|null} [props.navActionLabel]
 * @param {string} [props.navActionTo]
 * @param {number} [props.stepsCurrent]
 * @param {number} [props.stepsTotal]
 */
export default function AuthCardLayout({ 
  children, 
  navActionLabel, 
  navActionTo, 
  stepsCurrent, 
  stepsTotal 
}) {
  return (
    <div className="auth-layout-card">
      <Cursor />
      <AnimatedBackground variant="card" />

      {/* NAV */}
      <div className="card-nav">
        <Link className="nav-logo" to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <img src="/favicon-32x32.png" alt="MicroMove" style={{ width: '28px', height: '28px', borderRadius: '7px', objectFit: 'cover' }} />
          <span>Micro<span>Move</span></span>
        </Link>
        {navActionLabel && navActionTo && (
          <Link className="nav-link" to={navActionTo}>
            {navActionLabel}
          </Link>
        )}
        {stepsTotal > 0 && typeof stepsCurrent === 'number' && (
          <div className="nav-link accent" style={{ cursor: 'default' }}>
            Step {stepsCurrent} of {stepsTotal}
          </div>
        )}
      </div>

      {/* Progress Steps (if specified) */}
      {stepsTotal > 0 && (
        <div className="steps">
          {Array.from({ length: stepsTotal }).map((_, i) => {
            const num = i + 1;
            let className = 'step-bar';
            if (num < stepsCurrent) className += ' done';
            else if (num === stepsCurrent) className += ' active';
            return <div key={num} className={className}></div>;
          })}
        </div>
      )}

      {/* Card Wrapper */}
      <div className="card">
        {children}
      </div>
    </div>
  );
}
