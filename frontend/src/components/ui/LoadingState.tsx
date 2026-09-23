import React from 'react';
import { cn } from '../../utils/cn';

type LoadingStateProps = {
  label?: string;
  className?: string;
};

export default function LoadingState({ label = 'Loading', className }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2 text-sm text-[var(--aegis-muted)]', className)}
    >
      <span className="inline-block h-2 w-2 animate-pulse rounded-full motion-reduce:animate-none bg-[var(--aegis-accent)]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
