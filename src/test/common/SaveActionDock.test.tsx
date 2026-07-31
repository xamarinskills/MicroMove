import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SaveActionDock } from '../../components/SaveActionDock';

describe('SaveActionDock', () => {
  it('does not render when isDirty is false', () => {
    render(
      <SaveActionDock
        isDirty={false}
        onSave={vi.fn()}
        onDiscard={vi.fn()}
      />
    );
    expect(screen.queryByText(/UNSAVED CHANGES/i)).toBeNull();
  });

  it('renders indicator, discard button, and save button when isDirty is true', () => {
    const handleSave = vi.fn();
    const handleDiscard = vi.fn();

    render(
      <SaveActionDock
        isDirty={true}
        onSave={handleSave}
        onDiscard={handleDiscard}
        label="UNSAVED CHANGES IN PROFILE"
      />
    );

    expect(screen.getByText('UNSAVED CHANGES IN PROFILE')).toBeDefined();
    expect(screen.getByText('Discard')).toBeDefined();
    expect(screen.getByText('Save Changes')).toBeDefined();

    fireEvent.click(screen.getByText('Save Changes'));
    expect(handleSave).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Discard'));
    expect(handleDiscard).toHaveBeenCalledTimes(1);
  });

  it('displays saving state when isSaving is true', () => {
    render(
      <SaveActionDock
        isDirty={true}
        isSaving={true}
        onSave={vi.fn()}
        savingLabel="Saving Settings..."
      />
    );

    expect(screen.getByText('Saving Settings...')).toBeDefined();
    expect(screen.getByText('Saving Settings...').closest('button')?.hasAttribute('disabled')).toBe(true);
  });
});
