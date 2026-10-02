import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listPullRequests } from '../../lib/api/pullRequests';
import { listRepositories } from '../../lib/api/repositories';
import type { ApiPullRequest, ApiRepository } from '../../lib/api/types';
import PullRequestsPage from './page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/pull-requests',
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

function makeApiPullRequest(overrides: Partial<ApiPullRequest> = {}): ApiPullRequest {
  return {
    id: 10,
    repository_id: 1,
    number: 42,
    title: 'Add feature',
    description: null,
    author: 'octocat',
    source_branch: 'feature',
    target_branch: 'main',
    state: 'open',
    github_url: null,
    github_created_at: null,
    github_updated_at: null,
    changed_files: 3,
    additions: 10,
    deletions: 2,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('PullRequestsPage', () => {
  beforeEach(() => {
    mockedListRepositories.mockReset();
    mockedListPullRequests.mockReset();
  });

  it('shows the skeleton while loading, then the real pull request list', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([makeApiPullRequest()]);

    render(<PullRequestsPage />);

    await waitFor(() => expect(screen.getByText('#42 · Add feature')).toBeInTheDocument());
    expect(mockedListRepositories).toHaveBeenCalledTimes(1);
  });

  it('renders a changed-files metric alongside the pull request list', async () => {
    // The exact summed value isn't asserted here: MetricCard's displayed
    // number is animated by CountUp (Framer Motion's useInView), which
    // never completes in jsdom - that's CountUp's own concern, tested
    // where it's actually controllable, not through a page integration
    // test. This asserts what this page is responsible for: the metric
    // card for the right label actually renders.
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([
      makeApiPullRequest({ id: 1, number: 1, changed_files: 3 }),
      makeApiPullRequest({ id: 2, number: 2, changed_files: 4 }),
    ]);

    render(<PullRequestsPage />);

    await waitFor(() => expect(screen.getByText('#1 · Add feature')).toBeInTheDocument());
    expect(screen.getByText('Changed Files')).toBeInTheDocument();
  });

  it('falls back to demo data with an honest error banner when the backend is unreachable', async () => {
    mockedListRepositories.mockRejectedValueOnce(new Error('network error'));

    render(<PullRequestsPage />);

    await waitFor(() =>
      expect(
        screen.getByText('The backend is unavailable; showing the local demo pull requests.'),
      ).toBeInTheDocument(),
    );
  });

  it('filters by state using the tabs', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([
      makeApiPullRequest({ id: 1, number: 1, title: 'Open PR', state: 'open' }),
      makeApiPullRequest({ id: 2, number: 2, title: 'Merged PR', state: 'merged' }),
    ]);

    render(<PullRequestsPage />);

    await waitFor(() => expect(screen.getByText('#1 · Open PR')).toBeInTheDocument());
    expect(screen.getByText('#2 · Merged PR')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Merged' }));

    expect(screen.getByText('#2 · Merged PR')).toBeInTheDocument();
    expect(screen.queryByText('#1 · Open PR')).not.toBeInTheDocument();
  });

  it('shows an empty state when no pull request matches the active tab', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([makeApiPullRequest({ state: 'open' })]);

    render(<PullRequestsPage />);

    await waitFor(() => expect(screen.getByText('#42 · Add feature')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('tab', { name: 'Closed' }));

    expect(screen.getByText('No pull requests in this state')).toBeInTheDocument();
  });

  it('continues with partial results when one repository fails to load its pull requests', async () => {
    mockedListRepositories.mockResolvedValueOnce([
      makeApiRepository({ id: 1, full_name: 'psf/requests' }),
      makeApiRepository({ id: 2, full_name: 'facebook/react' }),
    ]);
    mockedListPullRequests.mockImplementation((repositoryId: number) => {
      if (repositoryId === 1) {
        return Promise.resolve([makeApiPullRequest({ id: 1, number: 1, title: 'Working repo PR' })]);
      }
      return Promise.reject(new Error('this repository is temporarily unavailable'));
    });

    render(<PullRequestsPage />);

    await waitFor(() => expect(screen.getByText('#1 · Working repo PR')).toBeInTheDocument());
    // No top-level error banner - a single repository's failure doesn't
    // take down the whole page, it just contributes zero pull requests.
    expect(screen.queryByText(/backend is unavailable/)).not.toBeInTheDocument();
  });
});
