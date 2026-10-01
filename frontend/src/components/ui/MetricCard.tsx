import React from 'react';

import { Card, CardContent } from './Card';
import CountUp from './CountUp';
import { cn } from '../../utils/cn';

type MetricCardProps = {
  label: string;
  value: string | number;
  trend?: string;
  className?: string;
};

export default function MetricCard({ label, value, trend, className }: MetricCardProps) {
  return (
    <Card className={cn('group overflow-hidden', className)}>
      <CardContent className="relative space-y-2 p-5">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-50 bg-gradient-to-r from-[var(--aegis-accent)] to-transparent transition-transform duration-500 group-hover:scale-x-100"
        />
        <p className="hud-label">{label}</p>
        <p className="font-display text-5xl font-medium uppercase leading-none text-[var(--aegis-accent)] text-glow">
          {typeof value === 'number' ? <CountUp value={value} /> : value}
        </p>
        {trend ? <p className="text-xs text-[var(--aegis-muted)]">{trend}</p> : null}
      </CardContent>
    </Card>
  );
}
