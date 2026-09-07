import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { AnalysisStatus, PullRequestSummary } from '../../types/domain';
import AnalysisActivityCard from './AnalysisActivityCard';

function makePullRequest(id: number, analysisStatus: AnalysisStatus): PullRequestSummary {
  return {
    id,
    repositoryId: 1,
    repositoryFullName: 'octocat/hello-world',
    number: id,
    title: `PR ${id}`,
    state: 'open',
    author: 'octocat',
    sourceBranch: 'feature',
    targetBranch: 'main',
    changedFiles: 1,
    additions: 1,
    deletions: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    analysisStatus,
    githubUrl: null,
    findings: { critical: 0, high: 0, medium: 0, low: 0 },
  };
}

describe('AnalysisActivityCard', () => {
  it('shows an empty state when there are no pull requests', () => {
    render(<AnalysisActivityCard pullRequests={[]} />);
    expect(screen.getByText('No pull requests to analyze yet.')).toBeInTheDocument();
  });

  it('counts pull requests per analysis status', () => {
    render(
      <AnalysisActivityCard
        pullRequests={[
          makePullRequest(1, 'completed'),
          makePullRequest(2, 'completed'),
          makePullRequest(3, 'running'),
          makePullRequest(4, 'failed'),
        ]}
      />,
    );

    expect(screen.getByText('Completed').nextSibling).toHaveTextContent('2');
    expect(screen.getByText('Running').nextSibling).toHaveTextContent('1');
    expect(screen.getByText('Failed').nextSibling).toHaveTextContent('1');
    expect(screen.getByText('Queued').nextSibling).toHaveTextContent('0');
  });

  it('renders one row per status even when some counts are zero', () => {
    render(<AnalysisActivityCard pullRequests={[makePullRequest(1, 'queued')]} />);

    expect(screen.getByText('Running')).toBeInTheDocument();
    expect(screen.getByText('Queued')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });
});
