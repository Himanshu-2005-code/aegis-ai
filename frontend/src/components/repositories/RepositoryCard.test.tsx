import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { synchronizeRepository } from '../../lib/api/repositories';
import type { RepositorySummary } from '../../types/domain';
import RepositoryCard from './RepositoryCard';

vi.mock('../../lib/api/repositories', () => ({
  synchronizeRepository: vi.fn(),
}));

const mockedSynchronizeRepository = vi.mocked(synchronizeRepository);

function makeRepository(overrides: Partial<RepositorySummary> = {}): RepositorySummary {
  return {
    id: 1,
    owner: 'psf',
    name: 'requests',
    fullName: 'psf/requests',
    description: 'HTTP for Humans.',
    language: 'Python',
    status: 'healthy',
    pullRequestCount: 5,
    latestActivityAt: '2026-01-01T00:00:00Z',
    defaultBranch: 'main',
    stars: null,
    openIssues: null,
    url: 'https://github.com/psf/requests',
    ...overrides,
  };
}

describe('RepositoryCard', () => {
  beforeEach(() => {
    mockedSynchronizeRepository.mockReset();
  });

  it('renders the repository summary', () => {
    render(<RepositoryCard repository={makeRepository()} />);

    expect(screen.getByText('psf/requests')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('shows "—" rather than a fabricated 0 for untracked open issues', () => {
    render(<RepositoryCard repository={makeRepository({ openIssues: null })} />);

    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('reports a real success message after syncing with GitHub', async () => {
    mockedSynchronizeRepository.mockResolvedValueOnce({
      repository_id: 1,
      pull_requests_synced: 4,
      files_synced: 12,
      status: 'completed',
    });

    render(<RepositoryCard repository={makeRepository()} />);

    fireEvent.click(screen.getByLabelText('Repository actions'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sync with GitHub' }));

    await waitFor(() =>
      expect(screen.getByText('Synced 4 pull request(s), 12 file(s).')).toBeInTheDocument(),
    );
    expect(mockedSynchronizeRepository).toHaveBeenCalledWith(1);
  });

  it('surfaces a real error and does not fake a success message when sync fails', async () => {
    mockedSynchronizeRepository.mockRejectedValueOnce(new Error('network error'));

    render(<RepositoryCard repository={makeRepository()} />);

    fireEvent.click(screen.getByLabelText('Repository actions'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sync with GitHub' }));

    await waitFor(() =>
      expect(screen.getByText('Sync failed. Please try again in a moment.')).toBeInTheDocument(),
    );
  });
});
