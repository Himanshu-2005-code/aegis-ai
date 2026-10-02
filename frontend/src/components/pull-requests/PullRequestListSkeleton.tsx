import React from 'react';

import { CardSkeleton } from '../ui/Skeleton';

/** Mirrors the real pull-request list while it's loading. */
export default function PullRequestListSkeleton() {
  return (
    <div className="stagger space-y-4">
      {Array.from({ length: 5 }, (_, i) => (
        <CardSkeleton key={i} className="h-24" />
      ))}
    </div>
  );
}
