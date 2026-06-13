// src/components/auth/AnimatedBackground.jsx
import React from 'react';

export default function AnimatedBackground({ variant = 'split' }) {
  // Variant 'split' uses generic .b1 .b2 inside relative container (Left panel)
  // Variant 'card' uses static fixed positioning across the background

  return (
    <>
      <div className="blob b1"></div>
      <div className="blob b2"></div>
    </>
  );
}
