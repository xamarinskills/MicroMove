import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import Cursor from '../../components/Cursor';

describe('Cursor accessibility & single-mount regression (#48)', () => {
  beforeEach(() => {
    cleanup();
    document.documentElement.classList.remove('system-cursor');
    // Simulate a desktop pointer device (hover: hover, pointer: fine)
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(hover: hover)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  it('renders a single custom cursor layer and removes system-cursor class when enabled', () => {
    const { container } = render(<Cursor enabled={true} />);
    expect(container.querySelectorAll('.mm-custom-cursor-layer')).toHaveLength(1);
    expect(document.documentElement.classList.contains('system-cursor')).toBe(false);
  });

  it('renders nothing and applies system-cursor class when disabled via accessibility setting', () => {
    const { container } = render(<Cursor enabled={false} />);
    expect(container.querySelectorAll('.mm-custom-cursor-layer')).toHaveLength(0);
    expect(document.documentElement.classList.contains('system-cursor')).toBe(true);
  });

  it('toggles cleanly from enabled to disabled without leaving stale DOM nodes', () => {
    const { container, rerender } = render(<Cursor enabled={true} />);
    expect(container.querySelectorAll('.mm-custom-cursor-layer')).toHaveLength(1);

    rerender(<Cursor enabled={false} />);
    expect(container.querySelectorAll('.mm-custom-cursor-layer')).toHaveLength(0);
    expect(document.documentElement.classList.contains('system-cursor')).toBe(true);
  });
});
