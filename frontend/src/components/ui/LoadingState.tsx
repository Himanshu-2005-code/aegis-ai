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
      className={cn('inline-flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[var(--aegis-muted)]', className)}
    >
      <span className="relative inline-flex h-2.5 w-2.5" aria-hidden="true">
        <span className="animate-radar-ping absolute inline-flex h-full w-full rounded-full bg-[var(--aegis-accent)]" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--aegis-accent)]" />
      </span>
      <span>{label}</span>
    </div>
  );
}
