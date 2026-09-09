import React from 'react';
import { cn } from '../../lib/utils';

type StatusTone =
  | 'healthy'
  | 'attention'
  | 'paused'
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'not_published'
  | 'publishing'
  | 'published';

type StatusIndicatorProps = {
  status: StatusTone;
  label?: string;
  className?: string;
};

const statusMap: Record<StatusTone, { dot: string; text: string }> = {
  healthy: { dot: 'bg-emerald-400', text: 'text-emerald-200' },
  attention: { dot: 'bg-amber-400', text: 'text-amber-200' },
  paused: { dot: 'bg-zinc-500', text: 'text-zinc-200' },
  queued: { dot: 'bg-zinc-400', text: 'text-zinc-200' },
  running: { dot: 'bg-[var(--aegis-accent)]', text: 'text-[var(--aegis-accent)]' },
  completed: { dot: 'bg-emerald-400', text: 'text-emerald-200' },
  failed: { dot: 'bg-rose-400', text: 'text-rose-200' },
  not_published: { dot: 'bg-zinc-400', text: 'text-zinc-200' },
  publishing: { dot: 'bg-[var(--aegis-accent)]', text: 'text-[var(--aegis-accent)]' },
  published: { dot: 'bg-emerald-400', text: 'text-emerald-200' },
};

export default function StatusIndicator({ status, label, className }: StatusIndicatorProps) {
  const styles = statusMap[status];
  return (
    <span className={cn('inline-flex items-center gap-2 text-xs', styles.text, className)}>
      <span className={cn('inline-block h-2 w-2 rounded-full', styles.dot)} aria-hidden="true" />
      <span>{label || status}</span>
    </span>
  );
}
