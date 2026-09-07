import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PullRequestSummary, RepositorySummary } from '../../types/domain';
import RecentActivityCard from './RecentActivityCard';

function makeRepository(overrides: Partial<RepositorySummary> = {}): RepositorySummary {
  return {
    id: 1,
    owner: 'octocat',
    name: 'hello-world',
    fullName: 'octocat/hello-world',
    description: 'Repository imported into Aegis.',
    language: 'TypeScript',
    status: 'healthy',
    pullRequestCount: 1,
    latestActivityAt: '2026-01-01T00:00:00Z',
    defaultBranch: 'main',
    stars: null,
    openIssues: null,
    url: 'https://github.com/octocat/hello-world',
    ...overrides,
  };
}

function makePullRequest(overrides: Partial<PullRequestSummary> = {}): PullRequestSummary {
  return {
    id: 10,
    repositoryId: 1,
    repositoryFullName: 'octocat/hello-world',
    number: 42,
    title: 'Add feature',
    state: 'open',
    author: 'octocat',
    sourceBranch: 'feature',
    targetBranch: 'main',
    changedFiles: 2,
    additions: 10,
    deletions: 3,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    analysisStatus: 'completed',
    githubUrl: 'https://github.com/octocat/hello-world/pull/42',
    findings: { critical: 0, high: 0, medium: 0, low: 0 },
    ...overrides,
  };
}

describe('RecentActivityCard', () => {
  it('shows an empty state when there is no activity', () => {
    render(<RecentActivityCard repositories={[]} pullRequests={[]} />);
    expect(screen.getByText('No recent activity yet.')).toBeInTheDocument();
  });

  it('renders pull requests and repositories as activity items', () => {
    render(
      <RecentActivityCard
        repositories={[makeRepository()]}
        pullRequests={[makePullRequest()]}
      />,
    );

    expect(screen.getByText('#42 · Add feature')).toBeInTheDocument();
    expect(screen.getByText('octocat/hello-world · analysis completed')).toBeInTheDocument();
    expect(screen.getByText('octocat/hello-world')).toBeInTheDocument();
    expect(screen.getByText('Repository healthy')).toBeInTheDocument();
  });

  it('sorts items newest-first by timestamp', () => {
    const older = makePullRequest({ id: 1, number: 1, title: 'Older PR', updatedAt: '2026-01-01T00:00:00Z' });
    const newer = makePullRequest({ id: 2, number: 2, title: 'Newer PR', updatedAt: '2026-06-01T00:00:00Z' });

    render(<RecentActivityCard repositories={[]} pullRequests={[older, newer]} />);

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Newer PR');
    expect(items[1]).toHaveTextContent('Older PR');
  });

  it('caps the list at 6 items even when more activity exists', () => {
    const manyPullRequests = Array.from({ length: 10 }, (_, i) =>
      makePullRequest({ id: i, number: i, title: `PR ${i}`, updatedAt: `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00Z` }),
    );

    render(<RecentActivityCard repositories={[]} pullRequests={manyPullRequests} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });

  it('links each pull request item to its review workspace', () => {
    render(<RecentActivityCard repositories={[]} pullRequests={[makePullRequest()]} />);
    expect(screen.getByRole('link', { name: '#42 · Add feature' })).toHaveAttribute(
      'href',
      '/repositories/1/pulls/42',
    );
  });

  it('links each repository item to its detail page', () => {
    render(<RecentActivityCard repositories={[makeRepository()]} pullRequests={[]} />);
    expect(screen.getByRole('link', { name: 'octocat/hello-world' })).toHaveAttribute(
      'href',
      '/repositories/1',
    );
  });
});
