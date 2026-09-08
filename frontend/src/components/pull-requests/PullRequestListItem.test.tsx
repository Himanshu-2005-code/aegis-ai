import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PullRequestSummary } from '../../types/domain';
import PullRequestListItem from './PullRequestListItem';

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
    changedFiles: 3,
    additions: 12,
    deletions: 4,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    analysisStatus: 'completed',
    githubUrl: 'https://github.com/octocat/hello-world/pull/42',
    findings: { critical: 1, high: 2, medium: 0, low: 1 },
    ...overrides,
  };
}

describe('PullRequestListItem', () => {
  it('renders the PR identity, branches, and diff stats', () => {
    render(<PullRequestListItem pullRequest={makePullRequest()} />);

    expect(screen.getByText('#42 · Add feature')).toBeInTheDocument();
    expect(screen.getByText('octocat/hello-world · octocat · feature → main')).toBeInTheDocument();
    expect(screen.getByText('3 changed files')).toBeInTheDocument();
    expect(screen.getByText('+12')).toBeInTheDocument();
    expect(screen.getByText('-4')).toBeInTheDocument();
  });

  it('sums findings across severities', () => {
    render(<PullRequestListItem pullRequest={makePullRequest({ findings: { critical: 1, high: 2, medium: 3, low: 4 } })} />);
    expect(screen.getByText('10 findings')).toBeInTheDocument();
  });

  it('links the title to the PR review workspace', () => {
    render(<PullRequestListItem pullRequest={makePullRequest()} />);
    expect(screen.getByRole('link', { name: '#42 · Add feature' })).toHaveAttribute(
      'href',
      '/repositories/1/pulls/42',
    );
  });

  it('disables the "Open in GitHub" action when there is no GitHub URL', () => {
    render(<PullRequestListItem pullRequest={makePullRequest({ githubUrl: null })} />);

    fireEvent.click(screen.getByLabelText('Pull request actions'));

    expect(screen.getByRole('menuitem', { name: /Open in GitHub/ })).toBeDisabled();
  });

  it('enables the "Open in GitHub" action pointing at the real PR URL when available', () => {
    render(<PullRequestListItem pullRequest={makePullRequest()} />);

    fireEvent.click(screen.getByLabelText('Pull request actions'));

    expect(screen.getByRole('menuitem', { name: /Open in GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/octocat/hello-world/pull/42',
    );
  });
});
