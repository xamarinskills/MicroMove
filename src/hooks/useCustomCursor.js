import { useEffect, useRef } from 'react';

export function useCustomCursor(enabled = true) {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    if (!enabled) {
      if (dotRef.current) dotRef.current.style.display = 'none';
      if (ringRef.current) ringRef.current.style.display = 'none';
      document.documentElement.classList.add('system-cursor');
      return () => {
        document.documentElement.classList.remove('system-cursor');
      };
    }

    document.documentElement.classList.remove('system-cursor');
    if (dotRef.current) {
      dotRef.current.style.display = '';
      dotRef.current.style.opacity = '0';
    }
    if (ringRef.current) {
      ringRef.current.style.display = '';
      ringRef.current.style.opacity = '0';
    }

    // Hide custom cursor on touch devices to avoid interference
    if (window.matchMedia("(pointer: coarse)").matches) {
      if (dotRef.current) dotRef.current.style.display = 'none';
      if (ringRef.current) ringRef.current.style.display = 'none';
      return;
    }

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let lastMx = mx;
    let lastMy = my;
    let speed = 0;
    let angle = 0;
    let animId;
    let hasMoved = false;

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!hasMoved) {
        hasMoved = true;
        if (dotRef.current) dotRef.current.style.opacity = '1';
        if (ringRef.current) ringRef.current.style.opacity = '1';
      }
      if (dotRef.current) {
        // Core 7px orb moves instantly to pointer position
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      }
    };

    const animate = () => {
      // Calculate velocity vector & speed
      const vx = mx - lastMx;
      const vy = my - lastMy;
      const dist = Math.sqrt(vx * vx + vy * vy);

      if (dist > 0.5) {
        angle = Math.atan2(vy, vx) * (180 / Math.PI);
        speed = speed * 0.4 + dist * 0.6;
      } else {
        speed *= 0.8;
        if (speed < 0.05) speed = 0;
      }

      lastMx = mx;
      lastMy = my;

      // Smooth lag / lerp for the 18px outer pulse ring
      rx += (mx - rx) * 0.22;
      ry += (my - ry) * 0.22;

      const ringEl = ringRef.current;
      if (ringEl) {
        const time = performance.now() / 1000;
        const isActive = ringEl.classList.contains('active');

        if (speed > 0.8) {
          // MOVING: Ring elongates in direction of movement (●··)
          const stretch = Math.min(speed * 0.038, 0.75); // up to 1.75x stretch
          const scaleX = (isActive ? 1.4 : 1) * (1 + stretch);
          const scaleY = (isActive ? 1.4 : 1) * (1 / (1 + stretch * 0.45));

          ringEl.classList.add('moving');
          ringEl.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(1)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
          ringEl.style.opacity = '0.92';
        } else {
          // IDLE: 7px core orb + 18px translucent ring breathing every 2 seconds
          ringEl.classList.remove('moving');

          // Breathe pulse period: 2 seconds
          const breathePhase = Math.sin(time * Math.PI);
          const breatheScale = (isActive ? 1.4 : 1.0) * (1 + breathePhase * 0.14);
          const breatheOpacity = 0.75 + breathePhase * 0.2;

          ringEl.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${breatheScale.toFixed(3)})`;
          ringEl.style.opacity = breatheOpacity.toFixed(3);
        }
      }

      animId = requestAnimationFrame(animate);
    };

    // Globally listen for hovering over interactive elements to expand ring
    const interactiveSelectors = 'a, button, input, select, textarea, [role="button"], label, [class*="-btn"], [class*="-cta"], [class*="card"], [class*="tab"], [class*="stat"], [class*="dismiss"], [class*="streak"], [class*="nav"], [class*="item"], [class*="menu"], [class*="link"], [class*="side"], [class*="option"], .recent-badge, .bg-recent-badge, .ni, .sn-item, .sb-user, .kpi, .sort-sel, [tabindex]';
    
    const handleMouseOver = (e) => {
      if (e.target.closest(interactiveSelectors)) {
        ringRef.current?.classList.add('active');
      }
    };

    const handleMouseOut = (e) => {
      const target = e.target.closest(interactiveSelectors);
      const related = e.relatedTarget?.closest(interactiveSelectors);
      // Only remove if we actually left the interactive group, not just moving between children
      if (target && target !== related) {
        ringRef.current?.classList.remove('active');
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
  }, [enabled]);

  const onEnter = () => ringRef.current?.classList.add('active');
  const onLeave = () => ringRef.current?.classList.remove('active');

  return { dotRef, ringRef, onEnter, onLeave };
}
