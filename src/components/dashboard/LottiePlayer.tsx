// src/components/dashboard/LottiePlayer.tsx
// Placeholder wrapper for lottie-react integration.
// TODO: Re-enable when Vite 8 + lottie-react ESM interop is resolved.
// See: https://github.com/LottieFiles/lottie-react/issues — use lottie-react/build/index.es.js path
// and add declaration to vite.config.js optimizeDeps.include once fixed upstream.
//
// CURRENT STATUS: lottie-react resolves to CJS main entry in Vite 8.
// Workaround: Using CSS animations for decorative Lottie placements.
// Badge fire icon uses emoji + CSS filter. Health orb uses radial gradient pulse.

import React from 'react';

interface LottiePlayerProps {
  animationData?: unknown;
  loop?: boolean;
  autoplay?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

/**
 * Stub — renders nothing until lottie-react ESM interop is resolved.
 * All callers should have CSS fallback animations defined.
 */
function LottiePlayer({ style }: LottiePlayerProps) {
  return <div style={style} aria-hidden="true" />;
}

export default LottiePlayer;
