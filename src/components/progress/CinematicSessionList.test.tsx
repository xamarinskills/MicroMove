import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CinematicSessionList, { SessionItem } from './CinematicSessionList';

const mockCustomSessions: SessionItem[] = [
  {
    id: 's-1',
    exercise_name: 'Neck Extension Stretch',
    category_name: 'General Mobility',
    category_slug: 'general',
    duration_sec: 60,
    completed_at: new Date('2026-08-20T14:30:00Z').toISOString(),
    pain_zone: 'Neck & Upper Spine',
  },
  {
    id: 's-2',
    exercise_name: 'Wrist Flexor Stretch',
    category_name: 'General Mobility',
    category_slug: 'general',
    duration_sec: 45,
    completed_at: new Date('2026-08-21T09:15:00Z').toISOString(),
    pain_zone: 'Wrists',
  },
];

describe('CinematicSessionList Component', () => {
  it('renders title, subtitle and filter tabs', () => {
    render(<CinematicSessionList sessionsList={mockCustomSessions} />);

    expect(screen.getByText('Recent Exercise Sessions')).toBeInTheDocument();
    expect(screen.getByText('Detailed log of executed movements')).toBeInTheDocument();
    expect(screen.getByTestId('session-tab-today')).toBeInTheDocument();
    expect(screen.getByTestId('session-tab-week')).toBeInTheDocument();
    expect(screen.getByTestId('session-tab-all')).toBeInTheDocument();
  });

  it('renders exercise name, duration, pain zone, and formatted datetime for sessions', () => {
    render(<CinematicSessionList sessionsList={mockCustomSessions} activeTab="all" />);

    // Exercise details
    expect(screen.getByText('Neck Extension Stretch')).toBeInTheDocument();
    expect(screen.getByText('Wrist Flexor Stretch')).toBeInTheDocument();
    expect(screen.getByText('60 sec')).toBeInTheDocument();
    expect(screen.getByText('45 sec')).toBeInTheDocument();
    expect(screen.getByText('Neck & Upper Spine')).toBeInTheDocument();

    // Check that datetime container elements are present
    const cards = screen.getAllByTestId(/^movement-card-/);
    expect(cards).toHaveLength(2);

    // Verify datetime column renders date and time
    const dateElements = screen.getAllByText(/Aug 20|Aug 21|Today|Yesterday/i);
    expect(dateElements.length).toBeGreaterThanOrEqual(2);
  });

  it('allows switching filter tabs', () => {
    render(<CinematicSessionList sessionsList={mockCustomSessions} />);

    const todayTab = screen.getByTestId('session-tab-today');
    fireEvent.click(todayTab);
    expect(todayTab).toHaveClass('tab-active');

    const allTab = screen.getByTestId('session-tab-all');
    fireEvent.click(allTab);
    expect(allTab).toHaveClass('tab-active');
  });

  it('renders simulate completion button and adds new session with datetime on click', () => {
    render(<CinematicSessionList sessionsList={mockCustomSessions} />);

    const simulateBtn = screen.getByRole('button', { name: /simulate completion/i });
    expect(simulateBtn).toBeInTheDocument();

    fireEvent.click(simulateBtn);

    // After clicking simulate, "Today" should be present as the date
    expect(screen.getAllByText(/Today/i).length).toBeGreaterThanOrEqual(1);
  });
});
