import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught component error:', error, errorInfo);
    
    // Check if it's an ApiError with status 401
    const apiError = error as any;
    if (apiError.status === 401 || apiError.message?.includes('401')) {
      // Forcefully redirect to login and clear session state
      window.location.href = '/login';
    }
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      
      // If we are redirecting to login, render nothing to avoid flicker
      const apiError = this.state.error as any;
      if (apiError?.status === 401 || apiError?.message?.includes('401')) {
        return null;
      }
      
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: '400px', padding: '40px', textAlign: 'center', color: '#fff',
          fontFamily: 'Inter, sans-serif'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🚨</div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '8px', fontWeight: 600 }}>Something went wrong</h2>
          <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '24px', maxWidth: '400px', lineHeight: 1.5 }}>
            We've encountered an unexpected error rendering this section. Our team has been notified.
          </p>
          <button 
            onClick={() => window.location.reload()}
            style={{
              background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff', padding: '10px 24px', borderRadius: '8px', cursor: 'pointer',
              fontWeight: 500, transition: 'background 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
            onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Higher Order Component to wrap pages easily
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  fallback?: ReactNode
) {
  return function WithErrorBoundary(props: P) {
    return (
      <ErrorBoundary fallback={fallback}>
        <Component {...props} />
      </ErrorBoundary>
    );
  };
}
