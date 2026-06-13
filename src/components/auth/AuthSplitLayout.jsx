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
        
        <Link className="left-logo" to="/">
          <div className="logo-dot"></div>
          Micro<span>Move</span>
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
