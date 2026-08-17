import React from 'react';
import { useCustomCursor } from '../hooks/useCustomCursor';

const TRAIL_LENGTH = 8;

export default function Cursor({ enabled = true }) {
  const { coreRef, ringRef, trailRefs } = useCustomCursor(enabled);

  if (!enabled) return null;

  return (
    <div className="mm-custom-cursor-layer" aria-hidden="true" style={{ pointerEvents: 'none', position: 'fixed', inset: 0, zIndex: 9999999 }}>
      {/* 8 Trail particles */}
      {Array.from({ length: TRAIL_LENGTH }).map((_, i) => (
        <div
          key={i}
          className="cursor-trail-particle"
          ref={(el) => {
            if (el) trailRefs.current[i] = el;
          }}
        />
      ))}

      {/* 24px expanding lag ring */}
      <div className="cursor-ring" ref={ringRef} />

      {/* 8px instant tracking core */}
      <div className="cursor-core" ref={coreRef} />
    </div>
  );
}
