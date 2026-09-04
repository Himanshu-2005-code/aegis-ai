'use client';

import React, { useState } from 'react';

import Button from '../ui/Button';
import StatusIndicator from '../ui/StatusIndicator';
import { normalizeGithubReviewStatus } from '../../lib/api/mappers';
import { publishAnalysisReview } from '../../lib/api/pullRequests';

type PublishReviewButtonProps = {
  analysisId: number;
  githubReviewStatus: string;
  githubReviewId: number | null;
  githubReviewError: string | null;
  onPublished: () => void;
};

export default function PublishReviewButton({
  analysisId,
  githubReviewStatus,
  githubReviewId,
  githubReviewError,
  onPublished,
}: PublishReviewButtonProps) {
  const [isPublishing, setIsPublishing] = useState(false);
  // Distinct from githubReviewError (persisted from a prior attempt): this
  // is a fresh failure from the click that just happened.
  const [localError, setLocalError] = useState<string | null>(null);

  const status = normalizeGithubReviewStatus(githubReviewStatus);

  async function handlePublish() {
    setIsPublishing(true);
    setLocalError(null);
    try {
      await publishAnalysisReview(analysisId);
      onPublished();
    } catch {
      // No mock/fake success here: publishing posts a real GitHub review,
      // so a failed request must surface as a real error, never a silent
      // "looks like it worked" state.
      setLocalError('Unable to publish this review to GitHub. Please try again in a moment.');
    } finally {
      setIsPublishing(false);
    }
  }

  if (status === 'published') {
    return (
      <StatusIndicator
        status="published"
        label={githubReviewId ? `Published to GitHub (review #${githubReviewId})` : 'Published to GitHub'}
      />
    );
  }

  const buttonLabel = isPublishing
    ? 'Publishing...'
    : status === 'failed'
      ? 'Retry Publish to GitHub'
      : 'Publish to GitHub';

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        size="sm"
        variant="secondary"
        onClick={handlePublish}
        disabled={isPublishing || status === 'publishing'}
      >
        {buttonLabel}
      </Button>
      {localError || githubReviewError ? (
        <span className="max-w-xs text-right text-xs text-rose-300">{localError || githubReviewError}</span>
      ) : null}
    </div>
  );
}
