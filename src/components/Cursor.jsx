import React, { useRef } from 'react';
import { useCustomCursor } from '../hooks/useCustomCursor';

const TRAIL_PARTICLES_COUNT = 8;

export default function Cursor({ enabled = true }) {
    const trailRefs = useRef([]);
    const { dotRef, ringRef } = useCustomCursor(enabled, trailRefs);

    return (
        <>
            {Array.from({ length: TRAIL_PARTICLES_COUNT }).map((_, i) => (
                <div
                    key={i}
                    className="cursor-trail-particle"
                    ref={(el) => {
                        trailRefs.current[i] = el;
                    }}
                />
            ))}
            <div className="cursor-core cursor" ref={dotRef} />
            <div className="cursor-ring" ref={ringRef} />
        </>
    );
}
