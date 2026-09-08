import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { compareAnalysisRuns } from '../../lib/api/pullRequests';
import type { ApiAnalysisComparison, ApiFinding, AnalysisRun } from '../../lib/api/types';
import AnalysisComparisonPanel from './AnalysisComparisonPanel';

vi.mock('../../lib/api/pullRequests', () => ({
  compareAnalysisRuns: vi.fn(),
}));

const mockedCompareAnalysisRuns = vi.mocked(compareAnalysisRuns);

function makeRun(overrides: Partial<AnalysisRun> = {}): AnalysisRun {
  return {
    id: 1,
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

function makeApiFinding(overrides: Partial<ApiFinding> = {}): ApiFinding {
  return {
    id: 1,
    analysis_run_id: 1,
    severity: 'high',
    status: 'open',
    title: 'Debug statement left in code',
    description: 'A print() call was added.',
    file_path: 'app/main.py',
    line_number: 12,
    rule_id: 'DEBUG_STATEMENT',
    confidence: 0.9,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('AnalysisComparisonPanel', () => {
  beforeEach(() => {
    mockedCompareAnalysisRuns.mockReset();
  });

  it('renders nothing when there is no completed prior run to compare against', () => {
    const { container } = render(
      <AnalysisComparisonPanel pullRequestId={10} currentAnalysisId={2} history={[makeRun({ id: 2 })]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('excludes the current run and non-completed runs from the baseline options', () => {
    render(
      <AnalysisComparisonPanel
        pullRequestId={10}
        currentAnalysisId={3}
        history={[
          makeRun({ id: 1, status: 'completed' }),
          makeRun({ id: 2, status: 'failed' }),
          makeRun({ id: 3, status: 'completed' }),
        ]}
      />,
    );

    expect(screen.getByRole('option', { name: /Run #1/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Run #2/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Run #3/ })).not.toBeInTheDocument();
  });

  it('runs a comparison and renders new/resolved/persisted findings', async () => {
    const comparison: ApiAnalysisComparison = {
      baseline_analysis_id: 1,
      current_analysis_id: 2,
      new_findings: [makeApiFinding({ id: 1, title: 'New finding' })],
      resolved_findings: [makeApiFinding({ id: 2, title: 'Resolved finding' })],
      persisted_findings: [],
    };
    mockedCompareAnalysisRuns.mockResolvedValueOnce(comparison);

    render(
      <AnalysisComparisonPanel
        pullRequestId={10}
        currentAnalysisId={2}
        history={[makeRun({ id: 1, status: 'completed' }), makeRun({ id: 2, status: 'completed' })]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Compare' }));

    await waitFor(() => expect(screen.getByText('New finding', { exact: false })).toBeInTheDocument());
    expect(mockedCompareAnalysisRuns).toHaveBeenCalledWith(2, 1);
    expect(screen.getByText('Resolved finding', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('New (1)')).toBeInTheDocument();
    expect(screen.getByText('Resolved (1)')).toBeInTheDocument();
    expect(screen.getByText('Persisted (0)')).toBeInTheDocument();
  });

  it('shows a real error and no stale/fake result when the comparison request fails', async () => {
    mockedCompareAnalysisRuns.mockRejectedValueOnce(new Error('network error'));

    render(
      <AnalysisComparisonPanel
        pullRequestId={10}
        currentAnalysisId={2}
        history={[makeRun({ id: 1, status: 'completed' }), makeRun({ id: 2, status: 'completed' })]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Compare' }));

    await waitFor(() =>
      expect(screen.getByText('Unable to compare these analysis runs. Please try again in a moment.')).toBeInTheDocument(),
    );
    expect(screen.queryByText('New (')).not.toBeInTheDocument();
  });
});
