import React from 'react';
import { cn } from '../../utils/cn';

type BadgeTone = 'default' | 'info' | 'success' | 'warning' | 'danger';

type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
};

const toneClasses: Record<BadgeTone, string> = {
  default: 'border-paper/15 bg-paper/[0.04] text-[var(--aegis-text)]',
  info: 'border-[var(--aegis-accent)]/35 bg-[var(--aegis-accent)]/10 text-[var(--aegis-accent)]',
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  danger: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
};

export default function Badge({ tone = 'default', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[var(--radius-sm)] border px-2.5 py-0.5 text-[11px] font-medium tracking-wide',
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}
