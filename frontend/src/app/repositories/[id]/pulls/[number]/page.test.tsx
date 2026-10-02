import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createAnalysisRun,
  getAnalysisRun,
  getPullRequest,
  getPullRequestDiff,
  listAnalysisRunsForPullRequest,
  listFindingsForPullRequest,
} from '../../../../../lib/api/pullRequests';
import { getRepository } from '../../../../../lib/api/repositories';
import type { ApiAnalysisRun, ApiFinding, ApiPullRequest, ApiRepository } from '../../../../../lib/api/types';
import PullRequestDetailPage from './page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/repositories/1/pulls/42',
}));

// Shell (rendered by every page) includes AuthStatus, which calls
// getCurrentUser() on mount - unmocked, that's a real axios call this
// test environment has nothing listening for. Always-rejecting here
// keeps every test in this file deterministic regardless of whether a
// backend happens to be running.
vi.mock('../../../../../lib/api/auth', () => ({
  getCurrentUser: vi.fn().mockRejectedValue(new Error('not authenticated')),
  githubLoginUrl: () => 'http://localhost:8000/api/v1/auth/github/login',
}));

vi.mock('../../../../../lib/api/repositories', () => ({
  getRepository: vi.fn(),
}));

vi.mock('../../../../../lib/api/pullRequests', () => ({
  getPullRequest: vi.fn(),
  getPullRequestDiff: vi.fn(),
  listAnalysisRunsForPullRequest: vi.fn(),
  listFindingsForPullRequest: vi.fn(),
  createAnalysisRun: vi.fn(),
  getAnalysisRun: vi.fn(),
}));

const mockedGetRepository = vi.mocked(getRepository);
const mockedGetPullRequest = vi.mocked(getPullRequest);
const mockedGetPullRequestDiff = vi.mocked(getPullRequestDiff);
const mockedListAnalysisRuns = vi.mocked(listAnalysisRunsForPullRequest);
const mockedListFindings = vi.mocked(listFindingsForPullRequest);
const mockedCreateAnalysisRun = vi.mocked(createAnalysisRun);
const mockedGetAnalysisRun = vi.mocked(getAnalysisRun);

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

// Deliberately always "completed", never "queued"/"running": the real
// backend's analysis preparation is synchronous (see
// analysis_preparation_service.py), so createAnalysisRun's response is
// already terminal by the time it resolves in practice. Using a non-
// terminal status here would arm this page's 2.5s polling setInterval,
// which is defensive code for a future async queue that doesn't exist yet
// - exercising it is a separate, deliberately out-of-scope concern for
// this page test (it'd need fake timers and its own careful teardown).
function makeApiAnalysisRun(overrides: Partial<ApiAnalysisRun> = {}): ApiAnalysisRun {
  return {
    id: 100,
    pull_request_id: 10,
    status: 'completed',
    score: null,
    started_at: '2026-01-01T00:00:00Z',
    completed_at: '2026-01-01T00:05:00Z',
    error_message: null,
    summary: { finding_count: 0, severity_counts: { high: 0, medium: 0, low: 0 } },
    analyzed_head_sha: 'abc123',
    github_review_status: 'not_published',
    github_review_id: null,
    github_review_published_at: null,
    github_review_error: null,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeApiFinding(overrides: Partial<ApiFinding> = {}): ApiFinding {
  return {
    id: 1,
    analysis_run_id: 100,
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

describe('PullRequestDetailPage', () => {
  beforeEach(() => {
    mockedGetRepository.mockReset();
    mockedGetPullRequest.mockReset();
    mockedGetPullRequestDiff.mockReset();
    mockedListAnalysisRuns.mockReset();
    mockedListFindings.mockReset();
    mockedCreateAnalysisRun.mockReset();
    mockedGetAnalysisRun.mockReset();
  });

  function mockHappyPath(overrides: { analysisRun?: Partial<ApiAnalysisRun> } = {}) {
    mockedGetRepository.mockResolvedValueOnce(makeApiRepository());
    mockedGetPullRequest.mockResolvedValueOnce(makeApiPullRequest());
    mockedListFindings.mockResolvedValueOnce([makeApiFinding()]);
    mockedListAnalysisRuns.mockResolvedValueOnce([makeApiAnalysisRun(overrides.analysisRun)]);
    mockedGetPullRequestDiff.mockResolvedValueOnce({ pull_request_id: 10, files: [] });
  }

  it('shows the loading state, then the real PR header on the overview tab', async () => {
    mockHappyPath();

    render(<PullRequestDetailPage params={{ id: '1', number: '42' }} />);

    await waitFor(() => expect(screen.getByText('Add feature', { exact: false })).toBeInTheDocument());
    expect(mockedGetPullRequest).toHaveBeenCalledWith(1, 42);
  });

  it('shows a not-found state when the backend fails and no demo data matches', async () => {
    mockedGetRepository.mockRejectedValueOnce(new Error('network error'));

    render(<PullRequestDetailPage params={{ id: '1', number: '999999' }} />);

    await waitFor(() => expect(screen.getByText('Pull request not found')).toBeInTheDocument());
  });

  it('switches to the Files tab and renders the diff viewer', async () => {
    mockHappyPath();

    render(<PullRequestDetailPage params={{ id: '1', number: '42' }} />);

    await waitFor(() => expect(screen.getByText('Add feature', { exact: false })).toBeInTheDocument());

    fireEvent.click(screen.getByRole('tab', { name: 'Files' }));

    expect(screen.getByText('Diff Viewer')).toBeInTheDocument();
  });

  it('switches to the Findings tab and renders the real findings list', async () => {
    mockHappyPath();

    render(<PullRequestDetailPage params={{ id: '1', number: '42' }} />);

    await waitFor(() => expect(screen.getByText('Add feature', { exact: false })).toBeInTheDocument());

    fireEvent.click(screen.getByRole('tab', { name: 'Findings' }));

    expect(screen.getByText('Debug statement left in code')).toBeInTheDocument();
  });

  it('shows the Publish button only once analysis has completed', async () => {
    mockHappyPath({ analysisRun: { status: 'completed' } });

    render(<PullRequestDetailPage params={{ id: '1', number: '42' }} />);

    await waitFor(() => expect(screen.getByRole('button', { name: 'Publish to GitHub' })).toBeInTheDocument());
  });

  it('does not show the Publish button when there is no analysis run yet', async () => {
    mockedGetRepository.mockResolvedValueOnce(makeApiRepository());
    mockedGetPullRequest.mockResolvedValueOnce(makeApiPullRequest());
    mockedListFindings.mockResolvedValueOnce([]);
    mockedListAnalysisRuns.mockResolvedValueOnce([]);
    mockedGetPullRequestDiff.mockResolvedValueOnce({ pull_request_id: 10, files: [] });

    render(<PullRequestDetailPage params={{ id: '1', number: '42' }} />);

    await waitFor(() => expect(screen.getByText('Add feature', { exact: false })).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: /Publish to GitHub/ })).not.toBeInTheDocument();
  });

  it('starts a real analysis run when "Run Analysis" is clicked', async () => {
    mockHappyPath({ analysisRun: { status: 'completed' } });
    mockedCreateAnalysisRun.mockResolvedValueOnce(makeApiAnalysisRun({ id: 101, status: 'completed' }));
    mockedListFindings.mockResolvedValueOnce([makeApiFinding()]);

    render(<PullRequestDetailPage params={{ id: '1', number: '42' }} />);

    await waitFor(() => expect(screen.getByText('Add feature', { exact: false })).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));

    await waitFor(() => expect(mockedCreateAnalysisRun).toHaveBeenCalledWith(10));
  });

  it('surfaces a real error when starting an analysis run fails', async () => {
    mockHappyPath();
    mockedCreateAnalysisRun.mockRejectedValueOnce(new Error('network error'));

    render(<PullRequestDetailPage params={{ id: '1', number: '42' }} />);

    await waitFor(() => expect(screen.getByText('Add feature', { exact: false })).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));

    await waitFor(() =>
      expect(
        screen.getByText('Unable to start the backend analysis run. Please try again in a moment.'),
      ).toBeInTheDocument(),
    );
  });

  it('tells the user to log in when starting an analysis run 401s', async () => {
    mockHappyPath();
    mockedCreateAnalysisRun.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 401 },
    });

    render(<PullRequestDetailPage params={{ id: '1', number: '42' }} />);

    await waitFor(() => expect(screen.getByText('Add feature', { exact: false })).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));

    await waitFor(() =>
      expect(screen.getByText('Log in with GitHub to run an analysis.')).toBeInTheDocument(),
    );
  });

  it('tells the user they are out of credits when starting an analysis run 402s', async () => {
    mockHappyPath();
    mockedCreateAnalysisRun.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 402 },
    });

    render(<PullRequestDetailPage params={{ id: '1', number: '42' }} />);

    await waitFor(() => expect(screen.getByText('Add feature', { exact: false })).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));

    await waitFor(() =>
      expect(
        screen.getByText('Not enough credits to run an analysis. Add credits and try again.'),
      ).toBeInTheDocument(),
    );
  });

  it('falls back to the demo review workspace with an honest error banner when the backend is unreachable', async () => {
    mockedGetRepository.mockRejectedValueOnce(new Error('network error'));

    render(<PullRequestDetailPage params={{ id: '1', number: '2342' }} />);

    await waitFor(() =>
      expect(
        screen.getByText('The backend pull request endpoint is unavailable; showing the demo review workspace.'),
      ).toBeInTheDocument(),
    );
  });
});
