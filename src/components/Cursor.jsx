import { useCustomCursor } from '../hooks/useCustomCursor';

const TRAIL_LENGTH = 8;

export default function Cursor({ enabled = true }) {
  const { coreRef, ringRef, trailRef } = useCustomCursor(enabled);

  if (!enabled) return null;

  return (
    <>
      {/* Trail particles (rendered behind everything) */}
      {Array.from({ length: TRAIL_LENGTH }, (_, i) => (
        <div
          key={i}
          className="cursor-trail-particle"
          ref={(el) => { trailRef.current[i] = el; }}
        />
      ))}

      {/* 24px translucent ring — lerps behind */}
      <div className="cursor-ring" ref={ringRef} />

      {/* 8px solid core — snaps instantly */}
      <div className="cursor-core" ref={coreRef} />
    </>
  );
}
