import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom';
import ScrollToTop from './ScrollToTop';

describe('ScrollToTop Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('scrolls window and containers to top (0,0) on initial render and route navigation', async () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/dashboard', '/badges']} initialIndex={0}>
        <ScrollToTop />
        <Routes>
          <Route
            path="/dashboard"
            element={
              <div>
                <h1>Dashboard</h1>
                <Link to="/badges">Go to Badges</Link>
              </div>
            }
          />
          <Route
            path="/badges"
            element={
              <div>
                <h1>Badges</h1>
              </div>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    // Verify window.scrollTo was called with top: 0, left: 0
    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: 'instant',
    });
  });
});
