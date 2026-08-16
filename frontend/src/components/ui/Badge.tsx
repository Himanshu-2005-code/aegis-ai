import React from 'react';
import { cn } from '../../utils/cn';

type BadgeTone = 'default' | 'info' | 'success' | 'warning' | 'danger';

type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
};

const toneClasses: Record<BadgeTone, string> = {
  default: 'border-white/15 bg-white/[0.04] text-[var(--aegis-text)]',
  info: 'border-cyan-400/30 bg-cyan-500/10 text-cyan-200',
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  danger: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
};

export default function Badge({ tone = 'default', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide',
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}
