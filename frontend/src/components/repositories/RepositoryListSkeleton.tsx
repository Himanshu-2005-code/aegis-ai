import React from 'react';

import { CardSkeleton } from '../ui/Skeleton';

/** Mirrors the real repository card grid while the list is loading. */
export default function RepositoryListSkeleton() {
  return (
    <section className="stagger grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <CardSkeleton key={i} className="h-40" />
      ))}
    </section>
  );
}
