import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { DiffFile } from '../../types/domain';
import DiffViewer from './DiffViewer';

function makeFile(overrides: Partial<DiffFile> = {}): DiffFile {
  return {
    id: '1',
    path: 'app/main.py',
    additions: 2,
    deletions: 1,
    lines: [
      { type: 'context', oldLineNumber: 1, newLineNumber: 1, content: 'unchanged' },
      { type: 'removed', oldLineNumber: 2, content: 'old line' },
      { type: 'added', newLineNumber: 2, content: 'new line' },
    ],
    ...overrides,
  };
}

describe('DiffViewer', () => {
  it('shows an empty state when there are no files', () => {
    render(<DiffViewer files={[]} />);
    expect(screen.getByText('No diff content available for this review.')).toBeInTheDocument();
    expect(screen.getByText('0 files')).toBeInTheDocument();
  });

  it('selects the first file by default and shows its diff content', () => {
    const file = makeFile();
    render(<DiffViewer files={[file]} />);

    expect(screen.getByText('app/main.py')).toBeInTheDocument();
    expect(screen.getByText('+2 · -1')).toBeInTheDocument();
    expect(screen.getByText('unchanged')).toBeInTheDocument();
    expect(screen.getByText('old line')).toBeInTheDocument();
    expect(screen.getByText('new line')).toBeInTheDocument();
  });

  it('does not show diff lines for a file that is not selected', () => {
    const first = makeFile({ id: '1', path: 'app/main.py' });
    const second = makeFile({
      id: '2',
      path: 'app/other.py',
      lines: [{ type: 'added', newLineNumber: 1, content: 'second file content' }],
    });

    render(<DiffViewer files={[first, second]} />);

    expect(screen.getByText('unchanged')).toBeInTheDocument();
    expect(screen.queryByText('second file content')).not.toBeInTheDocument();
  });

  it('selects a different file on click and reveals its content', () => {
    const first = makeFile({ id: '1', path: 'app/main.py' });
    const second = makeFile({
      id: '2',
      path: 'app/other.py',
      lines: [{ type: 'added', newLineNumber: 1, content: 'second file content' }],
    });

    render(<DiffViewer files={[first, second]} />);

    fireEvent.click(screen.getByText('app/other.py'));

    expect(screen.getByText('second file content')).toBeInTheDocument();
    expect(screen.queryByText('unchanged')).not.toBeInTheDocument();
  });

  it('collapses and re-expands the selected file without deselecting it', () => {
    const file = makeFile();
    render(<DiffViewer files={[file]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Collapse' }));
    expect(screen.queryByText('unchanged')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
    expect(screen.getByText('unchanged')).toBeInTheDocument();
  });

  it('renders line numbers appropriate to each line type', () => {
    const file = makeFile();
    render(<DiffViewer files={[file]} />);

    const removedLine = screen.getByText('old line').closest('div');
    expect(within(removedLine as HTMLElement).getByText('2')).toBeInTheDocument();

    const addedLine = screen.getByText('new line').closest('div');
    expect(within(addedLine as HTMLElement).getByText('2')).toBeInTheDocument();
  });
});
