import { useEffect, useRef } from 'react';

// ─────────────────────────────────────────────────────────────
//  MicroMove Motion Trail Cursor
//  - 8px core lime orb (instant tracking)
//  - 24px translucent ring (lerped, lags behind)
//  - N trail particles fade out behind movement
// ─────────────────────────────────────────────────────────────

const TRAIL_LENGTH = 8;          // number of fading particles
const TRAIL_SPACING = 2;         // frames between particle drops
const LERP_RING = 0.20;          // ring follow speed (lower = more lag)
const LERP_TRAIL = 0.14;         // trail particle follow speed

export function useCustomCursor(enabled = true) {
  const coreRef  = useRef(null);   // 8px solid orb
  const ringRef  = useRef(null);   // 24px border ring
  const trailRef = useRef([]);     // array of particle DOM refs

  useEffect(() => {
    // ── Disabled / touch device fallback ─────────────────────
    if (!enabled) {
      document.documentElement.classList.add('system-cursor');
      return () => document.documentElement.classList.remove('system-cursor');
    }

    if (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches) {
      document.documentElement.classList.add('system-cursor');
      return;
    }

    document.documentElement.classList.remove('system-cursor');

    // ── Mouse position state ──────────────────────────────────
    let mx = window.innerWidth  / 2;
    let my = window.innerHeight / 2;

    // ring lerp position
    let rx = mx, ry = my;

    // trail particles: circular buffer of lerp positions
    const trail = Array.from({ length: TRAIL_LENGTH }, () => ({ x: mx, y: my }));
    let frameCount = 0;
    let rafId;
    let hasMoved = false;

    // ── Seed trail particle DOM nodes ─────────────────────────
    const particles = trailRef.current;

    // ── Show elements ─────────────────────────────────────────
    const show = (el) => { if (el) { el.style.opacity = '1'; } };
    if (coreRef.current)  coreRef.current.style.opacity  = '0';
    if (ringRef.current)  ringRef.current.style.opacity  = '0';
    particles.forEach(p => { if (p) p.style.opacity = '0'; });

    // ── Mouse move: core snaps instantly ─────────────────────
    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!hasMoved) {
        hasMoved = true;
        show(coreRef.current);
        show(ringRef.current);
      }
      if (coreRef.current) {
        coreRef.current.style.left = `${mx}px`;
        coreRef.current.style.top  = `${my}px`;
      }
    };

    // ── Interactive hover: ring expands ───────────────────────
    const INTERACTIVE = 'a, button, input, select, textarea, [role="button"], label, [tabindex], .nav-item, .btn, .clickable';
    const onOver = (e) => {
      if (e.target?.closest(INTERACTIVE) && ringRef.current) {
        ringRef.current.classList.add('active');
        if (coreRef.current) coreRef.current.classList.add('active');
      }
    };
    const onOut = (e) => {
      const t = e.target?.closest(INTERACTIVE);
      const r = e.relatedTarget?.closest(INTERACTIVE);
      if (t && t !== r) {
        ringRef.current?.classList.remove('active');
        coreRef.current?.classList.remove('active');
      }
    };

    // ── Click: brief pulse ────────────────────────────────────
    const onClick = () => {
      coreRef.current?.classList.add('clicked');
      setTimeout(() => coreRef.current?.classList.remove('clicked'), 300);
    };

    document.addEventListener('mousemove',   onMove, { passive: true });
    document.addEventListener('mouseover',   onOver, { passive: true });
    document.addEventListener('mouseout',    onOut,  { passive: true });
    document.addEventListener('mousedown',   onClick);

    // ── rAF render loop ───────────────────────────────────────
    const animate = () => {
      frameCount++;

      // Lerp ring toward mouse
      rx += (mx - rx) * LERP_RING;
      ry += (my - ry) * LERP_RING;

      if (ringRef.current) {
        ringRef.current.style.left = `${rx}px`;
        ringRef.current.style.top  = `${ry}px`;
      }

      // Shift trail buffer every TRAIL_SPACING frames
      if (frameCount % TRAIL_SPACING === 0) {
        trail.unshift({ x: rx, y: ry });
        trail.pop();
      }

      // Update each trail particle
      particles.forEach((p, i) => {
        if (!p) return;
        const t = trail[i] ?? trail[trail.length - 1];
        // lerp each particle toward its slot in the trail
        const px = parseFloat(p.dataset.x ?? rx);
        const py = parseFloat(p.dataset.y ?? ry);
        const nx = px + (t.x - px) * LERP_TRAIL;
        const ny = py + (t.y - py) * LERP_TRAIL;
        p.dataset.x = nx;
        p.dataset.y = ny;

        const fade = 1 - (i + 1) / (TRAIL_LENGTH + 1);     // 0.87 → 0.12
        const size = 4 * fade;

        p.style.left    = `${nx}px`;
        p.style.top     = `${ny}px`;
        p.style.width   = `${size}px`;
        p.style.height  = `${size}px`;
        p.style.opacity = hasMoved ? (fade * 0.7).toFixed(3) : '0';
      });

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout',  onOut);
      document.removeEventListener('mousedown', onClick);
    };
  }, [enabled]);

  return { coreRef, ringRef, trailRef };
}
