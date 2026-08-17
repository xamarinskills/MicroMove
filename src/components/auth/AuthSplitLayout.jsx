// src/components/auth/AuthSplitLayout.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import AnimatedBackground from './AnimatedBackground';
import Cursor from '../Cursor';

export default function AuthSplitLayout({ children, leftPanel }) {
  return (
    <div className="auth-layout-split">
      <Cursor />
      {/* LEFT */}
      <div className="auth-split-left">
        <AnimatedBackground variant="split" />
        
        <Link className="left-logo" to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img src="/favicon-32x32.png" alt="MicroMove" style={{ width: '28px', height: '28px', borderRadius: '7px', objectFit: 'cover' }} />
          <span>Micro<span>Move</span></span>
        </Link>
        
        {leftPanel}
      </div>

      {/* RIGHT */}
      <div className="auth-split-right">
        {children}
      </div>
    </div>
  );
}
