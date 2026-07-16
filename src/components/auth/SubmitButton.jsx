// src/components/auth/SubmitButton.jsx
import React, { useEffect, useRef } from 'react';

export default function SubmitButton({ loading, success, children, ...props }) {
  const btnRef = useRef(null);

  useEffect(() => {
    const btn = btnRef.current;
    if (!btn || success) return;

    const handleMouseMove = (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      
      const maxOffset = 8;
      const pullX = (x / (rect.width / 2)) * maxOffset;
      const pullY = (y / (rect.height / 2)) * maxOffset;
      
      btn.style.transform = `translate(${pullX}px, ${pullY}px)`;
    };

    const handleMouseLeave = () => {
      btn.style.transform = '';
    };

    btn.addEventListener('mousemove', handleMouseMove);
    btn.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      btn.removeEventListener('mousemove', handleMouseMove);
      btn.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [success]);

  const handleClick = (e) => {
    const btn = btnRef.current;
    if (!btn || success || loading) return;

    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const ripple = document.createElement('span');
    ripple.className = 'ripple-effect';
    const size = Math.max(rect.width, rect.height) * 2;
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${x - size / 2}px`;
    ripple.style.top = `${y - size / 2}px`;

    btn.appendChild(ripple);

    ripple.addEventListener('animationend', () => {
      ripple.remove();
    });

    if (props.onClick) props.onClick(e);
  };

  return (
    <button 
      ref={btnRef}
      type="submit" 
      className={`btn-submit ${loading ? 'loading' : ''} ${success ? 'btn-success' : ''}`}
      disabled={loading || success || props.disabled}
      onClick={handleClick}
      {...props}
    >
      {success ? (
        <>
          <div className="success-burst" />
          <svg className="success-checkmark" viewBox="0 0 24 24">
            <path d="M20 6L9 17L4 12" />
          </svg>
        </>
      ) : loading ? (
        <>
          <svg className="spinner-svg" viewBox="0 0 50 50">
            <circle className="path" cx="25" cy="25" r="20" fill="none" strokeWidth="5" />
          </svg>
          {typeof children === 'string' && children.includes('in') ? 'Signing in...' : 'Processing...'}
        </>
      ) : (
        children
      )}
    </button>
  );
}

