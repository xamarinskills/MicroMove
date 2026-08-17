import { useEffect, useRef } from 'react';

// ─────────────────────────────────────────────────────────────
//  MicroMove High-Performance Motion Trail Cursor
//  - 8px core lime orb (instant GPU translate3d tracking)
//  - 24px translucent ring (lerped lag with hover expand)
//  - 8 trail particles fading gracefully behind movement
// ─────────────────────────────────────────────────────────────

const TRAIL_LENGTH = 8;
const TRAIL_SPACING = 2;
const LERP_RING = 0.22;
const LERP_TRAIL = 0.16;

export function useCustomCursor(enabled = true) {
  const coreRef = useRef(null);
  const ringRef = useRef(null);
  const trailRefs = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Touch device / Coarse pointer check
    const isTouch = window.matchMedia('(pointer: coarse)').matches || !window.matchMedia('(hover: hover)').matches;

    if (!enabled || isTouch) {
      document.documentElement.classList.add('system-cursor');
      return () => document.documentElement.classList.remove('system-cursor');
    }

    document.documentElement.classList.remove('system-cursor');

    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let frameCount = 0;
    let rafId;
    let isVisible = false;

    const trail = Array.from({ length: TRAIL_LENGTH }, () => ({ x: -100, y: -100 }));

    const showCursor = () => {
      isVisible = true;
      if (coreRef.current) coreRef.current.style.opacity = '1';
      if (ringRef.current) ringRef.current.style.opacity = '1';
    };

    const hideCursor = () => {
      isVisible = false;
      if (coreRef.current) coreRef.current.style.opacity = '0';
      if (ringRef.current) ringRef.current.style.opacity = '0';
      trailRefs.current.forEach(p => {
        if (p) p.style.opacity = '0';
      });
    };

    // Initially hide until first mouse interaction
    hideCursor();

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;

      if (!isVisible) {
        rx = mx;
        ry = my;
        trail.forEach(t => { t.x = mx; t.y = my; });
        showCursor();
      }

      if (coreRef.current) {
        coreRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
    };

    const onEnter = () => showCursor();
    const onLeave = () => hideCursor();

    const INTERACTIVE_SELECTOR = 'a, button, input, select, textarea, [role="button"], label, [tabindex], .clickable, .nav-logo, .nav-item';

    const onOver = (e) => {
      if (e.target?.closest?.(INTERACTIVE_SELECTOR)) {
        ringRef.current?.classList.add('active');
        coreRef.current?.classList.add('active');
      }
    };

    const onOut = (e) => {
      const target = e.target?.closest?.(INTERACTIVE_SELECTOR);
      const related = e.relatedTarget?.closest?.(INTERACTIVE_SELECTOR);
      if (target && target !== related) {
        ringRef.current?.classList.remove('active');
        coreRef.current?.classList.remove('active');
      }
    };

    const onDown = () => {
      coreRef.current?.classList.add('clicked');
    };

    const onUp = () => {
      coreRef.current?.classList.remove('clicked');
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseenter', onEnter);
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseover', onOver, { passive: true });
    document.addEventListener('mouseout', onOut, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });

    const animate = () => {
      if (isVisible) {
        frameCount++;

        // Lerp ring towards mouse
        rx += (mx - rx) * LERP_RING;
        ry += (my - ry) * LERP_RING;

        if (ringRef.current) {
          ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
        }

        // Shift trail history
        if (frameCount % TRAIL_SPACING === 0) {
          trail.unshift({ x: rx, y: ry });
          if (trail.length > TRAIL_LENGTH) {
            trail.pop();
          }
        }

        // Update trail particles
        trailRefs.current.forEach((p, i) => {
          if (!p) return;
          const target = trail[i] || { x: rx, y: ry };
          const curX = parseFloat(p.dataset.x || rx);
          const curY = parseFloat(p.dataset.y || ry);
          const nextX = curX + (target.x - curX) * LERP_TRAIL;
          const nextY = curY + (target.y - curY) * LERP_TRAIL;

          p.dataset.x = nextX;
          p.dataset.y = nextY;

          const fade = 1 - (i + 1) / (TRAIL_LENGTH + 1);
          const size = Math.max(2, Math.round(5 * fade));

          p.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
          p.style.width = `${size}px`;
          p.style.height = `${size}px`;
          p.style.marginLeft = `-${size / 2}px`;
          p.style.marginTop = `-${size / 2}px`;
          p.style.opacity = (fade * 0.75).toFixed(3);
        });
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseenter', onEnter);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
    };
  }, [enabled]);

  return { coreRef, ringRef, trailRefs };
}
