import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentUser, logout } from '../../lib/api/auth';
import AuthStatus from './AuthStatus';

vi.mock('../../lib/api/auth', () => ({
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
  githubLoginUrl: () => 'http://localhost:8000/api/v1/auth/github/login',
}));

const mockedGetCurrentUser = vi.mocked(getCurrentUser);
const mockedLogout = vi.mocked(logout);

describe('AuthStatus', () => {
  beforeEach(() => {
    mockedGetCurrentUser.mockReset();
    mockedLogout.mockReset();
  });

  it('shows a "Log in with GitHub" link when not authenticated', async () => {
    mockedGetCurrentUser.mockRejectedValueOnce(new Error('not authenticated'));

    render(<AuthStatus />);

    const link = await screen.findByRole('link', { name: /Log in with GitHub/ });
    expect(link).toHaveAttribute('href', 'http://localhost:8000/api/v1/auth/github/login');
  });

  it('shows the logged-in user\'s name and credit balance once authenticated', async () => {
    mockedGetCurrentUser.mockResolvedValueOnce({
      id: 1,
      username: 'octocat',
      email: 'octocat@example.com',
      avatar_url: null,
      credits_balance: 40,
      created_at: '2026-01-01T00:00:00Z',
    });

    render(<AuthStatus />);

    await waitFor(() => expect(screen.getByRole('button', { name: /octocat/ })).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /octocat/ }));

    expect(screen.getByText('40 credits')).toBeInTheDocument();
  });

  it('calls the real logout endpoint and returns to the logged-out view', async () => {
    mockedGetCurrentUser.mockResolvedValueOnce({
      id: 1,
      username: 'octocat',
      email: 'octocat@example.com',
      avatar_url: null,
      credits_balance: 0,
      created_at: '2026-01-01T00:00:00Z',
    });
    mockedLogout.mockResolvedValueOnce(undefined);

    render(<AuthStatus />);

    await waitFor(() => expect(screen.getByRole('button', { name: /octocat/ })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /octocat/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));

    await waitFor(() => expect(screen.getByRole('link', { name: /Log in with GitHub/ })).toBeInTheDocument());
    expect(mockedLogout).toHaveBeenCalledTimes(1);
  });

  it('still returns to the logged-out view locally even if the logout call fails', async () => {
    mockedGetCurrentUser.mockResolvedValueOnce({
      id: 1,
      username: 'octocat',
      email: 'octocat@example.com',
      avatar_url: null,
      credits_balance: 0,
      created_at: '2026-01-01T00:00:00Z',
    });
    mockedLogout.mockRejectedValueOnce(new Error('network error'));

    render(<AuthStatus />);

    await waitFor(() => expect(screen.getByRole('button', { name: /octocat/ })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /octocat/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));

    await waitFor(() => expect(screen.getByRole('link', { name: /Log in with GitHub/ })).toBeInTheDocument());
  });
});
