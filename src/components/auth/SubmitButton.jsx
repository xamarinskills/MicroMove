// src/components/auth/SubmitButton.jsx
import React from 'react';

export default function SubmitButton({ loading, children, ...props }) {
  return (
    <button 
      type="submit" 
      className={`btn-submit ${loading ? 'loading' : ''}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <>
          <div className="spinner" />
          {typeof children === 'string' && children.includes('in') ? 'Signing in...' : 'Processing...'}
        </>
      ) : (
        children
      )}
    </button>
  );
}
