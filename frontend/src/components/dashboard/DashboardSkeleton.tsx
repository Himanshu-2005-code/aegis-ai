import React from 'react';

import { CardSkeleton, Skeleton } from '../ui/Skeleton';

/**
 * Mirrors the real dashboard layout (metric row, 2-column card sections) so
 * the loading state already looks like the page instead of a bare spinner
 * floating in empty space.
 */
export default function DashboardSkeleton() {
  return (
    <div className="stagger space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="hud-frame space-y-3 rounded-[var(--radius-md)] border border-paper/10 bg-[var(--aegis-surface-2)] p-5">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-8 w-1/2" />
          </div>
        ))}
      </div>
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <CardSkeleton className="h-48" />
          <CardSkeleton className="h-48" />
        </div>
        <aside className="space-y-6 xl:col-span-4">
          <CardSkeleton className="h-32" />
          <CardSkeleton className="h-32" />
          <CardSkeleton className="h-32" />
        </aside>
      </section>
    </div>
  );
}
