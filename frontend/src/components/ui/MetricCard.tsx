import React from 'react';

import { Card, CardContent } from './Card';
import { cn } from '../../utils/cn';

type MetricCardProps = {
  label: string;
  value: string | number;
  trend?: string;
  className?: string;
};

export default function MetricCard({ label, value, trend, className }: MetricCardProps) {
  return (
    <Card className={cn('bg-paper/[0.015]', className)}>
      <CardContent className="space-y-2 p-5">
        <p className="text-xs uppercase tracking-[0.08em] text-[var(--aegis-muted)]">{label}</p>
        <p className="text-2xl font-semibold tracking-tight">{value}</p>
        {trend ? <p className="text-xs text-[var(--aegis-muted)]">{trend}</p> : null}
      </CardContent>
    </Card>
  );
}
