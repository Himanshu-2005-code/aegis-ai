import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { AnalysisStage } from '../../types/domain';
import AnalysisProgress from './AnalysisProgress';

function makeStage(overrides: Partial<AnalysisStage> = {}): AnalysisStage {
  return {
    id: 'queued',
    label: 'Queued',
    status: 'completed',
    progress: 100,
    detail: 'Request accepted',
    ...overrides,
  };
}

describe('AnalysisProgress', () => {
  it('shows the running stage as the current stage over earlier completed ones', () => {
    render(
      <AnalysisProgress
        stages={[
          makeStage({ id: 'a', label: 'Queued', status: 'completed' }),
          makeStage({ id: 'b', label: 'Building context', status: 'running', detail: 'In progress' }),
          makeStage({ id: 'c', label: 'Preparation complete', status: 'pending' }),
        ]}
      />,
    );

    expect(screen.getByText('Building context', { selector: 'span' })).toBeInTheDocument();
  });

  it('falls back to the first stage as current when nothing is running', () => {
    render(
      <AnalysisProgress
        stages={[
          makeStage({ id: 'a', label: 'Queued', status: 'pending' }),
          makeStage({ id: 'b', label: 'Loading data', status: 'pending' }),
        ]}
      />,
    );

    expect(screen.getByText('Queued', { selector: 'span' })).toBeInTheDocument();
  });

  it('counts completed stages out of the total', () => {
    render(
      <AnalysisProgress
        stages={[
          makeStage({ id: 'a', status: 'completed' }),
          makeStage({ id: 'b', status: 'completed' }),
          makeStage({ id: 'c', status: 'pending' }),
        ]}
      />,
    );

    expect(screen.getByText('2/3 stages')).toBeInTheDocument();
  });

  it('renders every stage with its own status badge', () => {
    render(
      <AnalysisProgress
        stages={[
          makeStage({ id: 'a', label: 'Queued', status: 'completed' }),
          makeStage({ id: 'b', label: 'Running rules', status: 'running' }),
        ]}
      />,
    );

    expect(screen.getByText('Queued', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('Running rules', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('completed')).toBeInTheDocument();
    expect(screen.getByText('running')).toBeInTheDocument();
  });
});
