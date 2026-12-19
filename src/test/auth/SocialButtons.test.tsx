import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SocialButtons from '../../components/auth/SocialButtons';

const signInWithOAuthMock = vi.fn();

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithOAuth: (...args: unknown[]) => signInWithOAuthMock(...args),
    },
  },
}));

describe('SocialButtons OAuth handling (#28)', () => {
  beforeEach(() => {
    signInWithOAuthMock.mockReset();
    signInWithOAuthMock.mockResolvedValue({ data: {}, error: null });
  });

  it('disables unconfigured OAuth providers with a Coming Soon indicator by default', () => {
    render(<SocialButtons />);

    for (const id of ['google', 'apple', 'microsoft']) {
      const btn = screen.getByTestId(`social-btn-${id}`);
      expect(btn).toBeDisabled();
      expect(btn).toHaveAttribute('aria-disabled', 'true');
      expect(btn.getAttribute('title')).toMatch(/coming soon/i);
    }
    expect(screen.getAllByText('Soon')).toHaveLength(3);
  });

  it('invokes supabase.auth.signInWithOAuth when a provider is explicitly enabled', async () => {
    render(<SocialButtons enabledProviders={['google']} />);

    const googleBtn = screen.getByTestId('social-btn-google');
    expect(googleBtn).not.toBeDisabled();

    fireEvent.click(googleBtn);
    expect(signInWithOAuthMock).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  });
});
