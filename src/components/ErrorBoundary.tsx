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
        <div className="eb-container">
          <div className="eb-icon">🚨</div>
          <h2 className="eb-title">Something went wrong</h2>
          <p className="eb-desc">
            We've encountered an unexpected error rendering this section. Our team has been notified.
          </p>
          <button 
            className="eb-btn"
            onClick={() => window.location.reload()}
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
