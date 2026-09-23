import React from 'react';
import { cn } from '../../utils/cn';

type BadgeTone = 'default' | 'info' | 'success' | 'warning' | 'danger';

type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
};

const toneClasses: Record<BadgeTone, string> = {
  default: 'border-paper/15 bg-paper/[0.04] text-[var(--aegis-text)]',
  info: 'border-aegis-accent/35 bg-aegis-accent/10 text-[var(--aegis-accent)]',
  success: 'border-aegis-radar/35 bg-aegis-radar/10 text-[var(--aegis-radar)]',
  warning: 'border-aegis-accent2/40 bg-aegis-accent2/10 text-orange-200',
  danger: 'border-danger/40 bg-danger/10 text-red-200',
};

export default function Badge({ tone = 'default', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'hud-chip inline-flex items-center border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em]',
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}
