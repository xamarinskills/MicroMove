import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Routes, Route, useSearchParams } from 'react-router-dom';
import ScrollToTop from './ScrollToTop';

function SearchPage() {
  const [params, setParams] = useSearchParams();
  return (
    <div>
      <input
        aria-label="search"
        value={params.get('search') ?? ''}
        onChange={(e) => setParams({ search: e.target.value })}
      />
    </div>
  );
}

describe('ScrollToTop Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('1. scrolls window to top (0,0) on initial render and route navigation', async () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ScrollToTop />
        <Routes>
          <Route path="/dashboard" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: 'instant',
    });
  });

  it('2. does NOT trigger scrollTo when search query params change (typing in search)', async () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    const { getByRole } = render(
      <MemoryRouter initialEntries={['/exercises']}>
        <ScrollToTop />
        <Routes>
          <Route path="/exercises" element={<SearchPage />} />
        </Routes>
      </MemoryRouter>
    );

    // Initial mount calls scrollTo once
    expect(scrollToSpy).toHaveBeenCalledTimes(1);

    // Type in search box (updates query params ?search=neck)
    fireEvent.change(getByRole('textbox', { name: 'search' }), { target: { value: 'neck' } });

    // Ensure scrollTo was NOT called again during typing
    expect(scrollToSpy).toHaveBeenCalledTimes(1);
  });
});
