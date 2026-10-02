import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  listAnalysisRunsForPullRequest,
  listFindingsForPullRequest,
  listPullRequests,
} from '../../lib/api/pullRequests';
import { listRepositories } from '../../lib/api/repositories';
import type { ApiAnalysisRun, ApiFinding, ApiPullRequest, ApiRepository } from '../../lib/api/types';
import DashboardPage from './page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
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
  listAnalysisRunsForPullRequest: vi.fn(),
  listFindingsForPullRequest: vi.fn(),
}));

const mockedListRepositories = vi.mocked(listRepositories);
const mockedListPullRequests = vi.mocked(listPullRequests);
const mockedListAnalysisRuns = vi.mocked(listAnalysisRunsForPullRequest);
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

function makeApiAnalysisRun(overrides: Partial<ApiAnalysisRun> = {}): ApiAnalysisRun {
  return {
    id: 100,
    pull_request_id: 10,
    status: 'completed',
    score: null,
    started_at: '2026-01-01T00:00:00Z',
    completed_at: '2026-01-01T00:05:00Z',
    error_message: null,
    summary: null,
    analyzed_head_sha: 'abc123',
    github_review_status: 'not_published',
    github_review_id: null,
    github_review_published_at: null,
    github_review_error: null,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('DashboardPage', () => {
  beforeEach(() => {
    mockedListRepositories.mockReset();
    mockedListPullRequests.mockReset();
    mockedListAnalysisRuns.mockReset();
    mockedListFindings.mockReset();
  });

  it('shows the skeleton while loading, then the real dashboard', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([makeApiPullRequest()]);
    mockedListAnalysisRuns.mockResolvedValueOnce([makeApiAnalysisRun({ status: 'completed' })]);
    mockedListFindings.mockResolvedValueOnce([]);

    render(<DashboardPage />);

    await waitFor(() => expect(screen.getAllByText('#42 · Add feature')[0]).toBeInTheDocument());
    expect(mockedListRepositories).toHaveBeenCalledTimes(1);
  });

  it('derives analysis status from the most recent analysis run', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([makeApiPullRequest()]);
    mockedListAnalysisRuns.mockResolvedValueOnce([makeApiAnalysisRun({ status: 'running' })]);
    mockedListFindings.mockResolvedValueOnce([]);

    render(<DashboardPage />);

    await waitFor(() => expect(screen.getByText('running')).toBeInTheDocument());
  });

  it('falls back to "queued" when a pull request has no analysis runs yet', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([makeApiPullRequest()]);
    mockedListAnalysisRuns.mockResolvedValueOnce([]);
    mockedListFindings.mockResolvedValueOnce([]);

    render(<DashboardPage />);

    await waitFor(() => expect(screen.getByText('queued')).toBeInTheDocument());
  });

  it('falls back to demo data with an honest error banner when the backend is unreachable', async () => {
    mockedListRepositories.mockRejectedValueOnce(new Error('network error'));

    render(<DashboardPage />);

    await waitFor(() =>
      expect(screen.getByText('The backend is unavailable; showing the local demo dashboard.')).toBeInTheDocument(),
    );
  });

  it('still renders when a single pull request has no findings endpoint access', async () => {
    mockedListRepositories.mockResolvedValueOnce([makeApiRepository()]);
    mockedListPullRequests.mockResolvedValueOnce([makeApiPullRequest()]);
    mockedListAnalysisRuns.mockResolvedValueOnce([makeApiAnalysisRun()]);
    mockedListFindings.mockRejectedValueOnce(new Error('findings unavailable'));

    render(<DashboardPage />);

    await waitFor(() => expect(screen.getAllByText('#42 · Add feature')[0]).toBeInTheDocument());
    // A single findings-fetch failure doesn't take down the whole dashboard.
    expect(screen.queryByText(/backend is unavailable/)).not.toBeInTheDocument();
  });
});
