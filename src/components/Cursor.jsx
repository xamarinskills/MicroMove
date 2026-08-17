import React from 'react';
import { useCustomCursor } from '../hooks/useCustomCursor';

const TRAIL_LENGTH = 7;

export default function Cursor({ enabled = true }) {
  const { cursorRef, trailRef } = useCustomCursor(enabled);

  if (!enabled) return null;

  return (
    <>
      {/* Dynamic Motion Trail Particles */}
      {Array.from({ length: TRAIL_LENGTH }, (_, i) => (
        <div
          key={i}
          className="cursor-arrow-particle"
          ref={(el) => { if (trailRef.current) trailRef.current[i] = el; }}
        />
      ))}

      {/* Main Dynamic Arrowhead Pointer */}
      <div className="custom-arrow-cursor-wrap" ref={cursorRef}>
        <svg
          className="custom-arrow-cursor-svg"
          width="40"
          height="44"
          viewBox="-4 -4 34 38"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ overflow: 'visible' }}
        >
          {/* Rounded Triangular Pointer Arrowhead with Dynamic Theme & Accent Styling */}
          <path
            className="custom-arrow-path"
            d="M 1.8 1.8 L 22.2 12.2 C 23.2 12.7 23.0 14.1 21.9 14.3 L 13.5 16.5 L 9.2 25.4 C 8.7 26.4 7.3 26.3 7.0 25.3 L 1.2 3.1 C 0.8 2.2 1.5 1.2 2.5 1.5 Z"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      </div>

    </>
  );
}

