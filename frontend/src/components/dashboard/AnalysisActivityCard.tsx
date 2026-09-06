import React from 'react';

import type { AnalysisStatus, PullRequestSummary } from '../../types/domain';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

type AnalysisActivityCardProps = {
  pullRequests: PullRequestSummary[];
};

const STATUS_ORDER: AnalysisStatus[] = ['running', 'queued', 'completed', 'failed'];

const STATUS_LABEL: Record<AnalysisStatus, string> = {
  running: 'Running',
  queued: 'Queued',
  completed: 'Completed',
  failed: 'Failed',
};

const STATUS_BAR_CLASS: Record<AnalysisStatus, string> = {
  running: 'bg-[var(--aegis-accent)]',
  queued: 'bg-amber-400',
  completed: 'bg-emerald-400',
  failed: 'bg-rose-400',
};

export default function AnalysisActivityCard({ pullRequests }: AnalysisActivityCardProps) {
  const total = pullRequests.length;
  const counts = STATUS_ORDER.map((status) => ({
    status,
    count: pullRequests.filter((pr) => pr.analysisStatus === status).length,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Analysis Activity</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {total === 0 ? (
          <p className="text-sm text-[var(--aegis-muted)]">No pull requests to analyze yet.</p>
        ) : (
          counts.map(({ status, count }) => (
            <div key={status} className="rounded-md border border-white/10 bg-white/[0.02] p-3">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium">{STATUS_LABEL[status]}</span>
                <span className="text-[var(--aegis-muted)]">{count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full transition-all duration-300 ${STATUS_BAR_CLASS[status]}`}
                  style={{ width: total > 0 ? `${(count / total) * 100}%` : '0%' }}
                />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
