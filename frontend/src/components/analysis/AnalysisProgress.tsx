import React from 'react';

import type { AnalysisStage } from '../../types/domain';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import Badge from '../ui/Badge';

const statusToneMap: Record<AnalysisStage['status'], 'default' | 'info' | 'success'> = {
  completed: 'success',
  running: 'info',
  pending: 'default',
};

type AnalysisProgressProps = {
  stages: AnalysisStage[];
};

export default function AnalysisProgress({ stages }: AnalysisProgressProps) {
  const completedStages = stages.filter((stage) => stage.status === 'completed').length;
  const averageProgress = Math.round(
    stages.reduce((sum, stage) => sum + stage.progress, 0) / Math.max(stages.length, 1)
  );
  const currentStage = stages.find((stage) => stage.status === 'running') ?? stages[0];

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-3">
        <CardTitle>Analysis Progress</CardTitle>
        <Badge tone={currentStage?.status === 'running' ? 'info' : 'default'}>
          {completedStages}/{stages.length} stages
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between text-xs text-[var(--aegis-muted)]">
            <span>Current stage</span>
            <span>{currentStage?.label ?? 'Queued'}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-paper/5">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,var(--aegis-accent),var(--aegis-accent-2))]"
              style={{ width: `${averageProgress}%` }}
            />
          </div>
        </div>

        <div className="space-y-3">
          {stages.map((stage) => (
            <div
              key={stage.id}
              className="flex items-start gap-3 rounded-md border border-paper/10 bg-paper/[0.02] p-3"
            >
              <span
                className={[
                  'mt-1 inline-block h-2.5 w-2.5 rounded-full',
                  stage.status === 'completed' && 'bg-emerald-400',
                  stage.status === 'running' && 'bg-[var(--aegis-accent)]',
                  stage.status === 'pending' && 'bg-zinc-500',
                ].join(' ')}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[var(--aegis-text)]">{stage.label}</p>
                  <Badge tone={statusToneMap[stage.status]}>{stage.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-[var(--aegis-muted)]">{stage.detail}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper/5">
                  <div
                    className="h-full rounded-full bg-paper/20"
                    style={{ width: `${stage.progress}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
