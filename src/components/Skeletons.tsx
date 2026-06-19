import React from 'react';

const pulseAnim = `
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: .4; }
  }
`;

export function SkeletonBox({ width, height, borderRadius = '8px', style = {} }: any) {
  return (
    <div style={{
      width, height, borderRadius,
      background: 'rgba(255,255,255,0.05)',
      animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      ...style
    }}>
      <style>{pulseAnim}</style>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div style={{ padding: '24px', background: 'rgba(20,20,20,0.5)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
      <SkeletonBox width="40%" height="24px" style={{ marginBottom: '16px' }} />
      <SkeletonBox width="100%" height="16px" style={{ marginBottom: '8px' }} />
      <SkeletonBox width="80%" height="16px" />
    </div>
  );
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <SkeletonBox width="48px" height="48px" borderRadius="50%" />
          <div style={{ flex: 1 }}>
            <SkeletonBox width="30%" height="16px" style={{ marginBottom: '8px' }} />
            <SkeletonBox width="60%" height="14px" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageHeaderSkeleton() {
  return (
    <div style={{ marginBottom: '32px' }}>
      <SkeletonBox width="300px" height="36px" style={{ marginBottom: '12px' }} />
      <SkeletonBox width="200px" height="20px" />
    </div>
  );
}
