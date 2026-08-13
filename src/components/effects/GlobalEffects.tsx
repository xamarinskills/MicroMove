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

      return () => {
        timers.forEach(t => clearTimeout(t));
      };
    }

    return () => {
      timers.forEach(t => clearTimeout(t));
    };
  }, []);

  // 2. Scroll and Parallax Custom Property Tracker
  useEffect(() => {
    const handleScroll = () => {
      document.documentElement.style.setProperty('--scroll-y', `${window.scrollY}px`);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 3. Viewport IntersectionObserver Reveal Scanner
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

  return (
    <>
      {/* Absolute Full Screen Load sequence Overlay */}
      {isLoaderVisible && (
        <div 
          className="global-page-loader" 
          style={{ opacity: loaderOpacity }}
        />
      )}
    </>
  );
}
