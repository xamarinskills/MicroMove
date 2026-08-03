import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * ScrollToTop Component
 * Listens for route changes (pathname and query params) across the entire application
 * and automatically resets scroll positions to top=0, left=0 instantly for the window,
 * document body, and any internal layout scroll containers.
 */
export default function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    // 1. Scroll window to top
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant' as ScrollBehavior,
    });

    // 2. Scroll document root & body
    if (document.documentElement) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body) {
      document.body.scrollTop = 0;
    }

    // 3. Reset scroll position on layout container elements
    const containers = document.querySelectorAll(
      '.dash-main, .dash-content, .dashboard-layout, .app-layout'
    );
    containers.forEach((container) => {
      if (container) {
        container.scrollTop = 0;
      }
    });
  }, [pathname, search]);

  return null;
}
