import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { BodyRecovery } from './BodyRecovery';
import * as useBodyRecoveryModule from '../../hooks/useBodyRecovery';
import { BodyRecoveryData } from '../../types/bodyRecovery.types';

// Mock the hook module
vi.mock('../../hooks/useBodyRecovery');

const mockRecoveryData: BodyRecoveryData = {
  id: 'test-recovery-123',
  user_id: 'test-user-456',
  recovery_score: 88,
  sleep_quality: 92,
  hrv: 65,
  resting_hr: 58,
  muscle_soreness: 2,
  status: 'OPTIMAL',
  insights: [
    {
      icon: 'Moon',
      title: 'Deep Sleep Optimal',
      description: 'Your REM sleep reached peak efficiency last night.',
    },
    {
      icon: 'HeartPulse',
      title: 'HRV Baseline High',
      description: 'Autonomic nervous system shows excellent balance.',
    },
  ],
  created_at: '2026-08-03T12:00:00Z',
  updated_at: '2026-08-03T12:00:00Z',
};

describe('BodyRecovery Component', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('1. renders loading state correctly', () => {
    vi.spyOn(useBodyRecoveryModule, 'useBodyRecovery').mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });

    render(<BodyRecovery username="ALEX" />);

    expect(screen.getByText('LOADING...')).toBeInTheDocument();
  });

  it('2. renders valid recovery data correctly', () => {
    vi.spyOn(useBodyRecoveryModule, 'useBodyRecovery').mockReturnValue({
      data: mockRecoveryData,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(<BodyRecovery username="ALEX" />);

    // Header checks
    expect(screen.getByText('BODY RECOVERY')).toBeInTheDocument();
    expect(screen.getByText('Recovery metrics for ALEX')).toBeInTheDocument();

    // Score & status badge checks
    expect(screen.getByText('88')).toBeInTheDocument();
    expect(screen.getByText('OPTIMAL')).toBeInTheDocument();

    // Metrics grid checks
    expect(screen.getByText('SLEEP QUALITY')).toBeInTheDocument();
    expect(screen.getByText('HRV')).toBeInTheDocument();
    expect(screen.getByText('RESTING HR')).toBeInTheDocument();
    expect(screen.getByText('MUSCLE SORENESS')).toBeInTheDocument();

    // Insights checks
    expect(screen.getByText('Deep Sleep Optimal')).toBeInTheDocument();
    expect(screen.getByText('Your REM sleep reached peak efficiency last night.')).toBeInTheDocument();

    // CTA check
    expect(screen.getByRole('button', { name: /LOG RECOVERY/i })).toBeInTheDocument();
  });

  it('3. renders error state when error is thrown', () => {
    // Suppress console.error output during deliberate ErrorBoundary test
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.spyOn(useBodyRecoveryModule, 'useBodyRecovery').mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Database connection failed'),
      refetch: vi.fn(),
    });

    render(<BodyRecovery username="ALEX" />);

    expect(screen.getByText(/DATA CORRUPTED \/\/ CHECK CONNECTION/i)).toBeInTheDocument();

    consoleErrorSpy.mockRestore();
  });
});
