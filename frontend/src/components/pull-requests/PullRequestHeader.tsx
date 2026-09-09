import React from 'react';

import type { PullRequestSummary } from '../../types/domain';
import { Card, CardContent } from '../ui/Card';
import Badge from '../ui/Badge';
import StatusIndicator from '../ui/StatusIndicator';

type PullRequestHeaderProps = {
  pullRequest: PullRequestSummary;
};

export default function PullRequestHeader({ pullRequest }: PullRequestHeaderProps) {
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.08em] text-[var(--aegis-muted)]">{pullRequest.repositoryFullName}</p>
            <h2 className="mt-1 text-xl font-semibold">
              #{pullRequest.number} · {pullRequest.title}
            </h2>
            <p className="mt-1 text-sm text-[var(--aegis-muted)]">
              {pullRequest.author} · {pullRequest.sourceBranch} → {pullRequest.targetBranch}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={pullRequest.state === 'merged' ? 'success' : pullRequest.state === 'closed' ? 'warning' : 'info'}>
              {pullRequest.state}
            </Badge>
            <StatusIndicator status={pullRequest.analysisStatus} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-paper/10 bg-paper/[0.03] p-3">
            <p className="text-xs text-[var(--aegis-muted)]">Changed Files</p>
            <p className="text-lg font-semibold">{pullRequest.changedFiles}</p>
          </div>
          <div className="rounded-md border border-paper/10 bg-paper/[0.03] p-3">
            <p className="text-xs text-[var(--aegis-muted)]">Additions</p>
            <p className="text-lg font-semibold text-emerald-300">+{pullRequest.additions}</p>
          </div>
          <div className="rounded-md border border-paper/10 bg-paper/[0.03] p-3">
            <p className="text-xs text-[var(--aegis-muted)]">Deletions</p>
            <p className="text-lg font-semibold text-rose-300">-{pullRequest.deletions}</p>
          </div>
          <div className="rounded-md border border-paper/10 bg-paper/[0.03] p-3">
            <p className="text-xs text-[var(--aegis-muted)]">Analysis</p>
            <p className="text-lg font-semibold capitalize">{pullRequest.analysisStatus}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
