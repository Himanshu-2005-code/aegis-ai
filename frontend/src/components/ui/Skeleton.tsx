import React from 'react';

import { cn } from '../../utils/cn';

/**
 * A shimmering placeholder block, shaped like the content it stands in for.
 * Used to build page-specific skeletons (see DashboardSkeleton,
 * RepositoryListSkeleton) rather than a single generic spinner floating in
 * empty space - the loading state should already look like the page.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative overflow-hidden rounded-[var(--radius-sm)] bg-paper/[0.06]',
        className
      )}
    >
      <div className="animate-shimmer absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-paper/10 to-transparent" />
    </div>
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('hud-frame space-y-3 rounded-[var(--radius-md)] border border-paper/10 bg-[var(--aegis-surface-2)] p-5', className)}>
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-5/6" />
    </div>
  );
}

export default Skeleton;
