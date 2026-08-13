import { useEffect, useRef } from 'react';

export function useCustomCursor(enabled = true, trailRefs = { current: [] }) {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    if (!enabled) {
      if (dotRef.current) dotRef.current.style.display = 'none';
      if (ringRef.current) ringRef.current.style.display = 'none';
      (trailRefs.current || []).forEach(el => {
        if (el) el.style.display = 'none';
      });
      document.documentElement.classList.add('system-cursor');
      return () => {
        document.documentElement.classList.remove('system-cursor');
      };
    }

    document.documentElement.classList.remove('system-cursor');

    // Hide custom cursor on touch devices to avoid interference
    if (window.matchMedia("(pointer: coarse)").matches) {
      if (dotRef.current) dotRef.current.style.display = 'none';
      if (ringRef.current) ringRef.current.style.display = 'none';
      (trailRefs.current || []).forEach(el => {
        if (el) el.style.display = 'none';
      });
      return;
    }

    if (dotRef.current) dotRef.current.style.display = '';
    if (ringRef.current) ringRef.current.style.display = '';
    (trailRefs.current || []).forEach(el => {
      if (el) el.style.display = '';
    });

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let lastMx = mx;
    let lastMy = my;
    let animId;

    // Motion trail particles state: array of 8 particles
    const particleCount = 8;
    let nextParticleIndex = 0;
    const particles = Array.from({ length: particleCount }, () => ({
      x: mx,
      y: my,
      opacity: 0,
      scale: 1,
    }));

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;

      // Update 8px Core Orb position directly
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%) scale(var(--cursor-scale, 1))`;
      }

      // Spawn a new trail particle if mouse has moved
      const dx = mx - lastMx;
      const dy = my - lastMy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 3) {
        const p = particles[nextParticleIndex];
        p.x = mx;
        p.y = my;
        p.opacity = 0.65; // subtle fading opacity
        p.scale = 1.0;
        nextParticleIndex = (nextParticleIndex + 1) % particleCount;
      }
    };

    const animate = () => {
      // 1. Lerp 24px Translucent Ring towards (mx, my) smoothly
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0) translate(-50%, -50%) scale(var(--cursor-scale, 1))`;
      }

      // 2. Animate and decay motion trail particles ("Movement leaves a trace")
      const trailEls = trailRefs.current || [];
      for (let i = 0; i < particleCount; i++) {
        const p = particles[i];
        const el = trailEls[i];
        if (p && el) {
          if (p.opacity > 0.01) {
            p.opacity *= 0.88; // smooth exponential decay
            p.scale *= 0.95;   // gentle contraction
            el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${p.scale.toFixed(3)})`;
            el.style.opacity = p.opacity.toFixed(3);
          } else {
            p.opacity = 0;
            el.style.opacity = '0';
          }
        }
      }

      lastMx = mx;
      lastMy = my;
      animId = requestAnimationFrame(animate);
    };

    // Interactive element hover detection
    const interactiveSelectors = 'a, button, input, select, textarea, [role="button"], label, [class*="-btn"], [class*="-cta"], [class*="card"], [class*="tab"], [class*="stat"], [class*="dismiss"], [class*="streak"], [class*="nav"], [class*="item"], [class*="menu"], [class*="link"], [class*="side"], [class*="option"], .recent-badge, .bg-recent-badge, .ni, .sn-item, .sb-user, .kpi, .sort-sel, [tabindex]';

    const handleMouseOver = (e) => {
      if (e.target.closest(interactiveSelectors)) {
        ringRef.current?.classList.add('active');
        if (dotRef.current) dotRef.current.style.setProperty('--cursor-scale', '1.3');
      }
    };

    const handleMouseOut = (e) => {
      const target = e.target.closest(interactiveSelectors);
      const related = e.relatedTarget?.closest(interactiveSelectors);
      if (target && target !== related) {
        ringRef.current?.classList.remove('active');
        if (dotRef.current) dotRef.current.style.setProperty('--cursor-scale', '1');
      }
    };

    document.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseover', handleMouseOver, { passive: true });
    document.addEventListener('mouseout', handleMouseOut, { passive: true });
    animId = requestAnimationFrame(animate);

    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      cancelAnimationFrame(animId);
    };
  }, [enabled, trailRefs]);

  return { dotRef, ringRef };
}
