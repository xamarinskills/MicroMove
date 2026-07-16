import React, { useEffect, useState, useRef } from 'react';
import './GlobalEffects.css';

export default function GlobalEffects() {
  const [isLoaderVisible, setIsLoaderVisible] = useState(true);
  const [loaderOpacity, setLoaderOpacity] = useState(1);
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);

  // Custom cursor coordinates
  const mouseRef = useRef({ x: 0, y: 0 });
  const lerpRef = useRef({ x: 0, y: 0 });
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 1. Page Load Sequencing
    const body = document.body;
    body.classList.add('stage-loading');

    const timers = [
      setTimeout(() => {
        body.classList.add('stage-particles');
        setLoaderOpacity(0);
      }, 300),
      setTimeout(() => {
        body.classList.add('stage-hero');
      }, 500),
      setTimeout(() => {
        body.classList.add('stage-stats');
      }, 800),
      setTimeout(() => {
        body.classList.add('stage-loaded');
        body.classList.remove('stage-loading');
        setIsLoaderVisible(false);
      }, 1000)
    ];

    // 2. Custom Cursor Lerp Loop (Desktop only)
    let animationFrameId: number;
    const isDesktop = window.matchMedia('(pointer: fine)').matches;

    if (isDesktop) {
      body.classList.add('custom-cursor-active');

      const handleMouseMove = (e: MouseEvent) => {
        mouseRef.current = { x: e.clientX, y: e.clientY };
      };

      const handleMouseDown = () => setIsClicked(true);
      const handleMouseUp = () => setIsClicked(false);

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mousedown', handleMouseDown);
      window.addEventListener('mouseup', handleMouseUp);

      // Event delegation for hover links
      const handleMouseOver = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target) {
          const interactive = target.closest('a, button, select, input, [role="button"], .period-sel, .tb-notif');
          if (interactive) {
            setIsHovered(true);
          }
        }
      };

      const handleMouseOut = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target) {
          const interactive = target.closest('a, button, select, input, [role="button"], .period-sel, .tb-notif');
          if (interactive) {
            setIsHovered(false);
          }
        }
      };

      window.addEventListener('mouseover', handleMouseOver);
      window.addEventListener('mouseout', handleMouseOut);

      // Render Loop
      const updateCursor = () => {
        const dx = mouseRef.current.x - lerpRef.current.x;
        const dy = mouseRef.current.y - lerpRef.current.y;
        
        lerpRef.current.x += dx * 0.12;
        lerpRef.current.y += dy * 0.12;

        if (cursorRef.current) {
          cursorRef.current.style.transform = `translate3d(${lerpRef.current.x}px, ${lerpRef.current.y}px, 0) translate(-50%, -50%)`;
        }

        animationFrameId = requestAnimationFrame(updateCursor);
      };

      animationFrameId = requestAnimationFrame(updateCursor);

      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mousedown', handleMouseDown);
        window.removeEventListener('mouseup', handleMouseUp);
        window.removeEventListener('mouseover', handleMouseOver);
        window.removeEventListener('mouseout', handleMouseOut);
        cancelAnimationFrame(animationFrameId);
        body.classList.remove('custom-cursor-active');
        timers.forEach(t => clearTimeout(t));
      };
    }

    return () => {
      timers.forEach(t => clearTimeout(t));
    };
  }, []);

  // 3. Scroll and Parallax Custom Property Tracker
  useEffect(() => {
    const handleScroll = () => {
      document.documentElement.style.setProperty('--scroll-y', `${window.scrollY}px`);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 4. Viewport IntersectionObserver Reveal Scanner
  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '0px',
      threshold: 0.15
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const target = entry.target as HTMLElement;
          target.classList.add('revealed');

          // Check for staggered children
          const children = target.querySelectorAll('[data-reveal-child]');
          children.forEach((child, index) => {
            setTimeout(() => {
              child.classList.add('revealed');
            }, index * 100);
          });

          // Unobserve once revealed
          observer.unobserve(target);
        }
      });
    }, observerOptions);

    // Scan the DOM for reveal containers
    const scanAndObserve = () => {
      const revealElements = document.querySelectorAll('[data-reveal]');
      revealElements.forEach(el => observer.observe(el));
    };

    // Run scanner
    scanAndObserve();

    // Re-run scanner when SPA route location changes
    const handleLocationChange = () => {
      setTimeout(scanAndObserve, 200);
    };

    window.addEventListener('popstate', handleLocationChange);
    
    // Custom trigger for react router path changes
    const observerMutation = new MutationObserver(scanAndObserve);
    observerMutation.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      observerMutation.disconnect();
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  const isDesktop = typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

  return (
    <>
      {/* Absolute Full Screen Load sequence Overlay */}
      {isLoaderVisible && (
        <div 
          className="global-page-loader" 
          style={{ opacity: loaderOpacity }}
        />
      )}

      {/* Lerped custom cursor element */}
      {isDesktop && (
        <div
          ref={cursorRef}
          className={`cursor-dot-follower ${isHovered ? 'cursor-hovered' : ''} ${isClicked ? 'cursor-clicked' : ''}`}
        />
      )}
    </>
  );
}
