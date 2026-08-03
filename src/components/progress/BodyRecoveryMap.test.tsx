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
  it('1. renders 100% Good baseline state for all 5 zones when painData is empty', () => {
    render(<BodyRecoveryMap painData={[]} />);

    expect(screen.getByText('Body Recovery')).toBeInTheDocument();
    expect(screen.getByText('Overview of your physical state by zone')).toBeInTheDocument();

    expect(screen.getByText('Neck')).toBeInTheDocument();
    expect(screen.getByText('Shoulders')).toBeInTheDocument();
    expect(screen.getByText('Back')).toBeInTheDocument();
    expect(screen.getByText('Wrists')).toBeInTheDocument();
    expect(screen.getByText('Legs')).toBeInTheDocument();

    const goodPills = screen.getAllByText('Good');
    expect(goodPills).toHaveLength(5);
  });

  it('2. correctly binds painData score_current to recovery percentage and status text', () => {
    const mockPainData = [
      { name: 'Neck strain', score_current: 2.2 }, // 78% Good
      { name: 'Shoulder tightness', score_current: 5.5 }, // 45% Fair
      { name: 'Wrist tendinitis', score_current: 7.5 }, // 25% Needs Attention
    ];

    render(<BodyRecoveryMap painData={mockPainData} />);

    // Neck: (10 - 2.2) * 10 = 78% Good
    expect(screen.getByText('78%')).toBeInTheDocument();

    // Shoulders: (10 - 5.5) * 10 = 45% Fair
    expect(screen.getByText('45%')).toBeInTheDocument();
    expect(screen.getByText('Fair')).toBeInTheDocument();

    // Wrists: (10 - 7.5) * 10 = 25% Needs Attention
    expect(screen.getByText('25%')).toBeInTheDocument();
    expect(screen.getByText('Needs Attention')).toBeInTheDocument();
  });

  it('3. highlights row on hover', () => {
    render(<BodyRecoveryMap painData={[]} />);

    const neckRow = screen.getByText('Neck').closest('.recovery-bar-row');
    expect(neckRow).not.toBeNull();

    if (neckRow) {
      fireEvent.mouseEnter(neckRow);
      expect(neckRow).toHaveClass('active-row-highlight');

      fireEvent.mouseLeave(neckRow);
      expect(neckRow).not.toHaveClass('active-row-highlight');
    }
  });
});
