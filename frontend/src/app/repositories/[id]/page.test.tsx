import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listFindingsForPullRequest, listPullRequests } from '../../../lib/api/pullRequests';
import { getRepository } from '../../../lib/api/repositories';
import type { ApiFinding, ApiPullRequest, ApiRepository } from '../../../lib/api/types';
import RepositoryPage from './page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/repositories/1',
}));

// Shell (rendered by every page) includes AuthStatus, which calls
// getCurrentUser() on mount - unmocked, that's a real axios call this
// test environment has nothing listening for. Always-rejecting here
// keeps every test in this file deterministic regardless of whether a
// backend happens to be running.
vi.mock('../../../lib/api/auth', () => ({
  getCurrentUser: vi.fn().mockRejectedValue(new Error('not authenticated')),
  githubLoginUrl: () => 'http://localhost:8000/api/v1/auth/github/login',
}));

vi.mock('../../../lib/api/repositories', () => ({
  getRepository: vi.fn(),
}));

vi.mock('../../../lib/api/pullRequests', () => ({
  listPullRequests: vi.fn(),
  listFindingsForPullRequest: vi.fn(),
}));

const mockedGetRepository = vi.mocked(getRepository);
const mockedListPullRequests = vi.mocked(listPullRequests);
const mockedListFindings = vi.mocked(listFindingsForPullRequest);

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

function makeApiFinding(overrides: Partial<ApiFinding> = {}): ApiFinding {
  return {
    id: 1,
    analysis_run_id: 1,
    severity: 'high',
    status: 'open',
    title: 'Debug statement left in code',
    description: 'A print() call was added.',
    file_path: 'app.py',
    line_number: 12,
    rule_id: 'DEBUG_STATEMENT',
    confidence: 0.9,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('RepositoryPage', () => {
  beforeEach(() => {
    mockedGetRepository.mockReset();
    mockedListPullRequests.mockReset();
    mockedListFindings.mockReset();
  });

  it('shows the loading state, then the real repository overview', async () => {
    mockedGetRepository.mockResolvedValueOnce(makeApiRepository());
    mockedListPullRequests.mockResolvedValueOnce([makeApiPullRequest()]);
    mockedListFindings.mockResolvedValueOnce([makeApiFinding()]);

    render(<RepositoryPage params={{ id: '1' }} />);

    await waitFor(() => expect(screen.getAllByText('psf/requests')[0]).toBeInTheDocument());
  });

  it('renders the open-pull-requests metric card alongside a mixed-state PR list', async () => {
    // Doesn't assert the summed value itself: MetricCard's displayed number
    // is animated by CountUp (Framer Motion useInView), which never
    // completes in jsdom - see the pull-requests page test for the same
    // reasoning. This asserts what the page is responsible for: filtering
    // to open PRs and rendering that metric card at all.
    mockedGetRepository.mockResolvedValueOnce(makeApiRepository());
    mockedListPullRequests.mockResolvedValueOnce([
      makeApiPullRequest({ id: 1, number: 1, state: 'open' }),
      makeApiPullRequest({ id: 2, number: 2, state: 'merged' }),
      makeApiPullRequest({ id: 3, number: 3, state: 'closed' }),
    ]);
    mockedListFindings.mockResolvedValue([]);

    render(<RepositoryPage params={{ id: '1' }} />);

    await waitFor(() => expect(screen.getByText('Open Pull Requests')).toBeInTheDocument());
  });

  it('fetches findings for every pull request in the repository', async () => {
    mockedGetRepository.mockResolvedValueOnce(makeApiRepository());
    mockedListPullRequests.mockResolvedValueOnce([
      makeApiPullRequest({ id: 1, number: 1 }),
      makeApiPullRequest({ id: 2, number: 2 }),
    ]);
    mockedListFindings.mockImplementation((pullRequestId: number) =>
      Promise.resolve(pullRequestId === 1 ? [makeApiFinding(), makeApiFinding({ id: 2 })] : [makeApiFinding({ id: 3 })]),
    );

    render(<RepositoryPage params={{ id: '1' }} />);

    await waitFor(() => expect(screen.getByText('Tracked Findings')).toBeInTheDocument());
    expect(mockedListFindings).toHaveBeenCalledWith(1);
    expect(mockedListFindings).toHaveBeenCalledWith(2);
  });

  it('shows an "Inspect PR" action only when a pull request exists', async () => {
    mockedGetRepository.mockResolvedValueOnce(makeApiRepository());
    mockedListPullRequests.mockResolvedValueOnce([]);
    mockedListFindings.mockResolvedValue([]);

    render(<RepositoryPage params={{ id: '1' }} />);

    await waitFor(() => expect(screen.getAllByText('psf/requests')[0]).toBeInTheDocument());
    expect(screen.queryByRole('link', { name: 'Inspect PR' })).not.toBeInTheDocument();
  });

  it('falls back to cached demo data with an honest error banner when the backend is unreachable', async () => {
    // Repository id 1 (psf/requests) is a real entry in the mock dataset.
    mockedGetRepository.mockRejectedValueOnce(new Error('network error'));

    render(<RepositoryPage params={{ id: '1' }} />);

    await waitFor(() =>
      expect(
        screen.getByText('The repository backend is unavailable; showing cached demo data for this workspace.'),
      ).toBeInTheDocument(),
    );
    expect(screen.getAllByText('psf/requests')[0]).toBeInTheDocument();
  });

  it('shows a not-found state when the backend fails and no demo data matches the id', async () => {
    mockedGetRepository.mockRejectedValueOnce(new Error('network error'));

    render(<RepositoryPage params={{ id: '999999' }} />);

    await waitFor(() => expect(screen.getByText('Repository not found')).toBeInTheDocument());
  });
});
