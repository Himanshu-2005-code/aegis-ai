import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { publishAnalysisReview } from '../../lib/api/pullRequests';
import PublishReviewButton from './PublishReviewButton';

vi.mock('../../lib/api/pullRequests', () => ({
  publishAnalysisReview: vi.fn(),
}));

const mockedPublishAnalysisReview = vi.mocked(publishAnalysisReview);

describe('PublishReviewButton', () => {
  beforeEach(() => {
    mockedPublishAnalysisReview.mockReset();
  });

  it('shows the published indicator with the review id when already published', () => {
    render(
      <PublishReviewButton
        analysisId={1}
        githubReviewStatus="published"
        githubReviewId={42}
        githubReviewError={null}
        onPublished={vi.fn()}
      />,
    );

    expect(screen.getByText('Published to GitHub (review #42)')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('offers a retry label when the last publish attempt failed', () => {
    render(
      <PublishReviewButton
        analysisId={1}
        githubReviewStatus="failed"
        githubReviewId={null}
        githubReviewError="GitHub rejected the review"
        onPublished={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Retry Publish to GitHub' })).toBeInTheDocument();
    expect(screen.getByText('GitHub rejected the review')).toBeInTheDocument();
  });

  it('disables the button while a publish is already in progress server-side', () => {
    render(
      <PublishReviewButton
        analysisId={1}
        githubReviewStatus="publishing"
        githubReviewId={null}
        githubReviewError={null}
        onPublished={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Publish to GitHub' })).toBeDisabled();
  });

  it('calls onPublished after a successful publish', async () => {
    mockedPublishAnalysisReview.mockResolvedValueOnce({
      analysis_id: 1,
      status: 'published',
      github_review_id: 7,
      published_at: '2026-01-01T00:00:00Z',
      comments_published: 2,
      findings_skipped: 0,
    });
    const onPublished = vi.fn();

    render(
      <PublishReviewButton
        analysisId={1}
        githubReviewStatus="not_published"
        githubReviewId={null}
        githubReviewError={null}
        onPublished={onPublished}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Publish to GitHub' }));

    await waitFor(() => expect(onPublished).toHaveBeenCalledTimes(1));
    expect(mockedPublishAnalysisReview).toHaveBeenCalledWith(1);
  });

  it('surfaces a real error and does not call onPublished when publishing fails', async () => {
    mockedPublishAnalysisReview.mockRejectedValueOnce(new Error('network error'));
    const onPublished = vi.fn();

    render(
      <PublishReviewButton
        analysisId={1}
        githubReviewStatus="not_published"
        githubReviewId={null}
        githubReviewError={null}
        onPublished={onPublished}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Publish to GitHub' }));

    await waitFor(() =>
      expect(screen.getByText('Unable to publish this review to GitHub. Please try again in a moment.')).toBeInTheDocument(),
    );
    expect(onPublished).not.toHaveBeenCalled();
  });
});
