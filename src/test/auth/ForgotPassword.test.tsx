// src/test/auth/ForgotPassword.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ForgotPassword from '../../pages/Auth/ForgotPassword';

// Mocks
const mockApiPost = vi.fn();
const mockResetPasswordForEmail = vi.fn();

vi.mock('../../lib/api', () => ({
  api: {
    post: (...args: any[]) => mockApiPost(...args),
  },
  ROUTES: {
    AUTH: {
      forgotPassword: '/api/auth/forgot-password',
    },
  },
}));

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      resetPasswordForEmail: (...args: any[]) => mockResetPasswordForEmail(...args),
    },
  },
}));

function renderComponent() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('ForgotPassword Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders forgot password form initially', () => {
    renderComponent();
    expect(screen.getByText('Forgot your password?')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send Reset Link/i })).toBeInTheDocument();
  });

  it('shows success view when backend API request succeeds', async () => {
    mockApiPost.mockResolvedValueOnce({ success: true });

    renderComponent();
    const emailInput = screen.getByLabelText('Email address');
    fireEvent.change(emailInput, { target: { value: 'user@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Reset Link/i }));

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/api/auth/forgot-password', { email: 'user@example.com' });
      expect(screen.getByText('Check your email')).toBeInTheDocument();
    });
  });

  it('falls back to Supabase auth SDK when API throws fetch error and succeeds', async () => {
    // API throws network error (Failed to fetch)
    mockApiPost.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    // Supabase fallback succeeds
    mockResetPasswordForEmail.mockResolvedValueOnce({ data: {}, error: null });

    renderComponent();
    const emailInput = screen.getByLabelText('Email address');
    fireEvent.change(emailInput, { target: { value: 'user@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Reset Link/i }));

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/api/auth/forgot-password', { email: 'user@example.com' });
      expect(mockResetPasswordForEmail).toHaveBeenCalledWith(
        'user@example.com',
        expect.objectContaining({ redirectTo: expect.stringContaining('/auth/reset-password') })
      );
      expect(screen.getByText('Check your email')).toBeInTheDocument();
    });
  });

  it('shows inline error message when both API and Supabase fallback fail', async () => {
    mockApiPost.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    mockResetPasswordForEmail.mockResolvedValueOnce({
      data: null,
      error: { message: 'Rate limit exceeded for reset requests' },
    });

    renderComponent();
    const emailInput = screen.getByLabelText('Email address');
    fireEvent.change(emailInput, { target: { value: 'user@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Reset Link/i }));

    await waitFor(() => {
      expect(screen.getByText('Rate limit exceeded for reset requests')).toBeInTheDocument();
      // Should NOT show check your email
      expect(screen.queryByText('Check your email')).not.toBeInTheDocument();
    });
  });
});
