import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import BodyRecoveryMap from './BodyRecoveryMap';

beforeAll(() => {
  // @ts-ignore
  window.IntersectionObserver = class IntersectionObserver {
    readonly root: Element | null = null;
    readonly rootMargin: string = '';
    readonly thresholds: ReadonlyArray<number> = [];
    disconnect() {}
    observe() {}
    takeRecords() { return []; }
    unobserve() {}
  };
});

describe('BodyRecoveryMap Component', () => {
  it('1. renders screenshot condition cards with scores and improvement badges', () => {
    render(<BodyRecoveryMap painData={[]} />);

    expect(screen.getByText('Body Recovery')).toBeInTheDocument();
    expect(screen.getByText('Overview of your physical state by zone')).toBeInTheDocument();

    expect(screen.getByText('Tech Neck')).toBeInTheDocument();
    expect(screen.getByText('Lower Back')).toBeInTheDocument();
    expect(screen.getByText('Wrist / Carpal')).toBeInTheDocument();
    expect(screen.getByText('Eye Strain')).toBeInTheDocument();

    expect(screen.getByText('8.1')).toBeInTheDocument();
    expect(screen.getByText('2.4')).toBeInTheDocument();
    expect(screen.getByText('↓70%')).toBeInTheDocument();
  });

  it('2. correctly binds dynamic painData values when provided', () => {
    const mockPainData = [
      { emoji: '🦒', name: 'Tech Neck', score_before: 8.5, score_current: 1.7, improvement_pct: 80 },
      { emoji: '🔥', name: 'Lower Back', score_before: 6.0, score_current: 2.4, improvement_pct: 60 },
    ];

    render(<BodyRecoveryMap painData={mockPainData} />);

    expect(screen.getByText('8.5')).toBeInTheDocument();
    expect(screen.getByText('1.7')).toBeInTheDocument();
    expect(screen.getByText('↓80%')).toBeInTheDocument();
  });

  it('3. highlights row on hover', () => {
    render(<BodyRecoveryMap painData={[]} />);

    const neckRow = screen.getByText('Tech Neck').closest('.rec-screenshot-row');
    expect(neckRow).not.toBeNull();

    if (neckRow) {
      fireEvent.mouseEnter(neckRow);
      expect(neckRow).toHaveClass('active-row-highlight');

      fireEvent.mouseLeave(neckRow);
      expect(neckRow).not.toHaveClass('active-row-highlight');
    }
  });
});
