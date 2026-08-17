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
  it('1. renders all 7 body zones (Eye Strain, Tech Neck, Shoulders, Lower Back, Hip Tightness, Wrist/Carpal, Legs)', () => {
    render(<BodyRecoveryMap painData={[]} />);

    expect(screen.getByText('Body Recovery')).toBeInTheDocument();
    expect(screen.getByText('Overview of your physical state by zone')).toBeInTheDocument();

    expect(screen.getByText('Eye Strain')).toBeInTheDocument();
    expect(screen.getByText('Tech Neck')).toBeInTheDocument();
    expect(screen.getByText('Shoulders')).toBeInTheDocument();
    expect(screen.getByText('Lower Back')).toBeInTheDocument();
    expect(screen.getByText('Hip Tightness')).toBeInTheDocument();
    expect(screen.getByText('Wrist / Carpal')).toBeInTheDocument();
    expect(screen.getByText('Legs')).toBeInTheDocument();
  });

  it('2. dynamically appends future parameters passed in painData', () => {
    const mockPainData = [
      { emoji: '🦶', name: 'Ankle Mobility', score_before: 9.2, score_current: 2.3, improvement_pct: 75 },
    ];

    render(<BodyRecoveryMap painData={mockPainData} />);

    expect(screen.getByText('Ankle Mobility')).toBeInTheDocument();
    expect(screen.getByText('9.2')).toBeInTheDocument();
    expect(screen.getByText('2.3')).toBeInTheDocument();
    expect(screen.getByText('↓75%')).toBeInTheDocument();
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
