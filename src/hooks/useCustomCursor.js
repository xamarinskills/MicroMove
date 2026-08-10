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
        // GPU accelerated transform mapping
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      }
    };

    const animate = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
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
