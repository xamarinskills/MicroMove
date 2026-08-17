import { useEffect, useRef } from 'react';

const TRAIL_LENGTH = 7;
const LERP_SPEED = 0.35;
const TILT_FACTOR = 0.25;

export function useCustomCursor(enabled = true) {
  const cursorRef = useRef(null);
  const trailRef = useRef([]);

  useEffect(() => {
    if (!enabled) return;


    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let cx = mx;
    let cy = my;

    const trail = Array.from({ length: TRAIL_LENGTH }, () => ({ x: mx, y: my }));
    let frameCount = 0;
    let rafId;
    const cursorEl = cursorRef.current;
    const particles = trailRef.current;

    if (cursorEl) cursorEl.style.opacity = '1';
    let hasMoved = true;

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
    };


    const INTERACTIVE = 'a,button,input,select,textarea,[role="button"],label,[tabindex],.tb-btn,.clickable,.btn';

    const onOver = (e) => {
      if (e.target?.closest(INTERACTIVE)) {
        cursorEl?.classList.add('is-hovering');
      }
    };

    const onOut = (e) => {
      const t = e.target?.closest(INTERACTIVE);
      const r = e.relatedTarget?.closest(INTERACTIVE);
      if (t && t !== r) {
        cursorEl?.classList.remove('is-hovering');
      }
    };

    const onMouseDown = () => {
      cursorEl?.classList.add('is-clicking');
    };

    const onMouseUp = () => {
      cursorEl?.classList.remove('is-clicking');
    };

    document.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseover', onOver, { passive: true });
    document.addEventListener('mouseout', onOut, { passive: true });
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mouseup', onMouseUp);

    const animate = () => {
      frameCount++;

      const prevX = cx;
      cx += (mx - cx) * LERP_SPEED;
      cy += (my - cy) * LERP_SPEED;

      const vx = cx - prevX;
      const speed = Math.abs(vx);
      const targetTilt = Math.max(-12, Math.min(12, vx * TILT_FACTOR));

      if (cursorEl) {
        cursorEl.style.transform = `translate3d(${cx}px, ${cy}px, 0) rotate(${targetTilt}deg)`;
      }

      if (frameCount % 2 === 0) {
        trail.unshift({ x: cx, y: cy });
        trail.pop();
      }

      particles.forEach((p, i) => {
        if (!p) return;
        const t = trail[i] ?? trail[trail.length - 1];
        const px = parseFloat(p.dataset.x ?? cx);
        const py = parseFloat(p.dataset.y ?? cy);
        const nx = px + (t.x - px) * 0.25;
        const ny = py + (t.y - py) * 0.25;
        p.dataset.x = String(nx);
        p.dataset.y = String(ny);

        const fade = 1 - (i + 1) / (TRAIL_LENGTH + 1);
        const size = Math.max(3, 8 * fade);

        p.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
        p.style.width = `${size}px`;
        p.style.height = `${size}px`;
        p.style.opacity = hasMoved && speed > 0.3 ? (fade * 0.45).toFixed(3) : '0';
      });

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mouseup', onMouseUp);
      document.documentElement.classList.remove('system-cursor');
    };
  }, [enabled]);

  return { cursorRef, trailRef };
}

