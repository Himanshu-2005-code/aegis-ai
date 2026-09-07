import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Finding } from '../../types/domain';
import { updateFindingStatus } from '../../lib/api/pullRequests';
import FindingsList from './FindingsList';

vi.mock('../../lib/api/pullRequests', () => ({
  updateFindingStatus: vi.fn(),
}));

const mockedUpdateFindingStatus = vi.mocked(updateFindingStatus);

function makeFinding(overrides: Partial<Finding> = {}): Finding {
  return {
    id: '1',
    prId: 10,
    severity: 'high',
    category: 'quality',
    title: 'Debug statement left in code',
    description: 'A print() call was added.',
    file: 'app/main.py',
    line: 12,
    ruleId: 'DEBUG_STATEMENT',
    agent: 'Deterministic Rule Engine',
    confidence: 0.9,
    status: 'open',
    ...overrides,
  };
}

describe('FindingsList', () => {
  beforeEach(() => {
    mockedUpdateFindingStatus.mockReset();
  });

  it('shows an empty state when there are no findings', () => {
    render(<FindingsList findings={[]} />);
    expect(screen.getByText('No findings match the selected filters.')).toBeInTheDocument();
  });

  it('renders a finding with its severity and status', () => {
    render(<FindingsList findings={[makeFinding()]} />);
    expect(screen.getByText('Debug statement left in code')).toBeInTheDocument();
    expect(screen.getByText('app/main.py:12 · DEBUG_STATEMENT · Deterministic Rule Engine')).toBeInTheDocument();
  });

  it('filters findings by severity', () => {
    render(
      <FindingsList
        findings={[
          makeFinding({ id: '1', title: 'High finding', severity: 'high' }),
          makeFinding({ id: '2', title: 'Low finding', severity: 'low' }),
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'low (1)' }));

    expect(screen.getByText('Low finding')).toBeInTheDocument();
    expect(screen.queryByText('High finding')).not.toBeInTheDocument();
  });

  it('filters findings by file', () => {
    render(
      <FindingsList
        findings={[
          makeFinding({ id: '1', title: 'Finding A', file: 'app/a.py' }),
          makeFinding({ id: '2', title: 'Finding B', file: 'app/b.py' }),
        ]}
      />,
    );

    fireEvent.change(screen.getByLabelText('Filter findings by file'), { target: { value: 'app/b.py' } });

    expect(screen.getByText('Finding B')).toBeInTheDocument();
    expect(screen.queryByText('Finding A')).not.toBeInTheDocument();
  });

  it('calls onStatusChange after a successful resolve, with no fake optimistic update on failure', async () => {
    mockedUpdateFindingStatus.mockResolvedValueOnce({
      id: 1,
      analysis_run_id: 1,
      severity: 'high',
      status: 'resolved',
      title: 'Debug statement left in code',
      description: 'A print() call was added.',
      file_path: 'app/main.py',
      line_number: 12,
      rule_id: 'DEBUG_STATEMENT',
      confidence: 0.9,
      created_at: '2026-01-01T00:00:00Z',
    });
    const onStatusChange = vi.fn();

    render(<FindingsList findings={[makeFinding()]} onStatusChange={onStatusChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));

    await waitFor(() => expect(onStatusChange).toHaveBeenCalledWith('1', 'resolved'));
    expect(mockedUpdateFindingStatus).toHaveBeenCalledWith(1, { status: 'resolved' });
    expect(screen.queryByText(/Unable to update this finding/)).not.toBeInTheDocument();
  });

  it('surfaces a real error and does not call onStatusChange when the update fails', async () => {
    mockedUpdateFindingStatus.mockRejectedValueOnce(new Error('network error'));
    const onStatusChange = vi.fn();

    render(<FindingsList findings={[makeFinding()]} onStatusChange={onStatusChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));

    await waitFor(() =>
      expect(screen.getByText('Unable to update this finding. Please try again in a moment.')).toBeInTheDocument(),
    );
    expect(onStatusChange).not.toHaveBeenCalled();
  });

  it('shows a Reopen action instead of Resolve/Dismiss for a non-open finding', () => {
    render(<FindingsList findings={[makeFinding({ status: 'resolved' })]} />);
    expect(screen.getByRole('button', { name: 'Reopen' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Resolve' })).not.toBeInTheDocument();
  });
});
