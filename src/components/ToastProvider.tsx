import React, { useState, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

// Global state for toasts
let toasts: Toast[] = [];
let listeners: Array<(toasts: Toast[]) => void> = [];

const notifyListeners = () => {
  listeners.forEach(listener => listener(toasts));
};

export const toast = {
  show: (message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).slice(2);
    toasts = [...toasts, { id, message, type }];
    notifyListeners();
    setTimeout(() => {
      toast.dismiss(id);
    }, 4000);
  },
  success: (message: string) => toast.show(message, 'success'),
  error: (message: string) => toast.show(message, 'error'),
  info: (message: string) => toast.show(message, 'info'),
  dismiss: (id: string) => {
    toasts = toasts.filter(t => t.id !== id);
    notifyListeners();
  }
};

export default function ToastProvider() {
  const [currentToasts, setCurrentToasts] = useState<Toast[]>(toasts);

  useEffect(() => {
    const listener = (newToasts: Toast[]) => setCurrentToasts(newToasts);
    listeners.push(listener);
    return () => {
      listeners = listeners.filter(l => l !== listener);
    };
  }, []);

  if (currentToasts.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      zIndex: 9999
    }}>
      {currentToasts.map(t => (
        <div key={t.id} style={{
          background: t.type === 'error' ? 'rgba(239,68,68,0.95)' : t.type === 'success' ? 'rgba(var(--accent-rgb, 53,241,200), 0.95)' : 'var(--card, #1E1E1E)',
          color: t.type === 'info' ? 'var(--text, #FFFFFF)' : '#000000',
          padding: '12px 20px',
          borderRadius: '10px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          backdropFilter: 'blur(10px)',
          border: '1px solid var(--border, rgba(255,255,255,0.1))',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          animation: 'slideIn 0.3s ease',
          fontFamily: 'Inter, sans-serif',
          fontSize: '0.9rem',
          fontWeight: 600
        }}>
          <span>{t.type === 'success' ? '✓' : t.type === 'error' ? '⚠️' : 'ℹ️'}</span>
          {t.message}
          <button 
            onClick={() => toast.dismiss(t.id)}
            style={{
              background: 'none', border: 'none', color: 'inherit',
              marginLeft: '12px', cursor: 'pointer', opacity: 0.6,
              fontSize: '1.2rem', padding: 0, lineHeight: 1
            }}
          >
            ×
          </button>
        </div>
      ))}
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
