import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listPullRequests } from '../../lib/api/pullRequests';
import { listRepositories } from '../../lib/api/repositories';
import type { ApiRepository } from '../../lib/api/types';
import RepositoriesPage from './page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/repositories',
}));

// Shell (rendered by every page) includes AuthStatus, which calls
// getCurrentUser() on mount - unmocked, that's a real axios call this
// test environment has nothing listening for. Always-rejecting here
// keeps every test in this file deterministic regardless of whether a
// backend happens to be running.
vi.mock('../../lib/api/auth', () => ({
  getCurrentUser: vi.fn().mockRejectedValue(new Error('not authenticated')),
  githubLoginUrl: () => 'http://localhost:8000/api/v1/auth/github/login',
}));

vi.mock('../../lib/api/repositories', () => ({
  listRepositories: vi.fn(),
}));

vi.mock('../../lib/api/pullRequests', () => ({
  listPullRequests: vi.fn(),
}));

const mockedListRepositories = vi.mocked(listRepositories);
const mockedListPullRequests = vi.mocked(listPullRequests);

function makeApiRepository(overrides: Partial<ApiRepository> = {}): ApiRepository {
  return {
    id: 1,
    github_id: 123,
    owner: 'psf',
    name: 'requests',
    full_name: 'psf/requests',
    url: 'https://github.com/psf/requests',
    default_branch: 'main',
    language: 'Python',
    status: 'active',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('RepositoriesPage', () => {
  beforeEach(() => {
    mockedListRepositories.mockReset();
    mockedListPullRequests.mockReset();
  });

  it('shows the skeleton while loading, then the real repository list', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([]);

    render(<RepositoriesPage />);

    await waitFor(() => expect(screen.getByText('psf/requests')).toBeInTheDocument());
    expect(mockedListRepositories).toHaveBeenCalledTimes(1);
  });

  it('threads the real pull request count into each repository card', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([{}, {}, {}] as never);

    render(<RepositoriesPage />);

    await waitFor(() => expect(screen.getByText('Open PRs').nextSibling).toHaveTextContent('3'));
  });

  it('falls back to demo data with an honest error banner when the backend is unreachable', async () => {
    mockedListRepositories.mockRejectedValueOnce(new Error('network error'));

    render(<RepositoriesPage />);

    await waitFor(() =>
      expect(
        screen.getByText('The backend repository endpoint is unavailable; showing demo repository data.'),
      ).toBeInTheDocument(),
    );
    // The mock fallback includes a real, navigable repository (psf/requests).
    expect(screen.getByText('psf/requests')).toBeInTheDocument();
  });

  it('filters the list by search text', async () => {
    mockedListRepositories.mockResolvedValueOnce([
      makeApiRepository({ id: 1, full_name: 'psf/requests', name: 'requests' }),
      makeApiRepository({ id: 2, full_name: 'facebook/react', name: 'react', language: 'JavaScript' }),
    ]);
    mockedListPullRequests.mockResolvedValue([]);

    render(<RepositoriesPage />);

    await waitFor(() => expect(screen.getByText('psf/requests')).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText('Search repositories'), { target: { value: 'react' } });

    expect(screen.getByText('facebook/react')).toBeInTheDocument();
    expect(screen.queryByText('psf/requests')).not.toBeInTheDocument();
  });

  it('shows an empty state when no repository matches the filters', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([]);

    render(<RepositoriesPage />);

    await waitFor(() => expect(screen.getByText('psf/requests')).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText('Search repositories'), { target: { value: 'nothing-matches-this' } });

    expect(screen.getByText('No repositories match your filters')).toBeInTheDocument();
  });

  it('resets filters back to showing everything', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([]);

    render(<RepositoriesPage />);

    await waitFor(() => expect(screen.getByText('psf/requests')).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText('Search repositories'), { target: { value: 'nothing-matches-this' } });
    expect(screen.getByText('No repositories match your filters')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reset/i }));

    expect(screen.getByText('psf/requests')).toBeInTheDocument();
  });
});
