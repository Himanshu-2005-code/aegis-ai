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
    <Card className="overflow-hidden">
      <div aria-hidden="true" className="hud-hazard absolute inset-x-0 top-0 h-1 opacity-50" />
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="hud-label">{pullRequest.repositoryFullName}</p>
            <h2 className="hud-title mt-1 text-3xl">
              <span className="text-aegis-accent">#{pullRequest.number}</span> · {pullRequest.title}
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
        <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="hud-chip border border-paper/10 bg-paper/[0.03] p-3 transition-colors hover:border-aegis-accent/40">
            <p className="hud-label">Changed Files</p>
            <p className="font-display text-4xl leading-none text-aegis-accent text-glow">{pullRequest.changedFiles}</p>
          </div>
          <div className="hud-chip border border-paper/10 bg-paper/[0.03] p-3 transition-colors hover:border-aegis-accent/40">
            <p className="hud-label">Additions</p>
            <p className="font-display text-4xl leading-none text-aegis-radar">+{pullRequest.additions}</p>
          </div>
          <div className="hud-chip border border-paper/10 bg-paper/[0.03] p-3 transition-colors hover:border-aegis-accent/40">
            <p className="hud-label">Deletions</p>
            <p className="font-display text-4xl leading-none text-danger">-{pullRequest.deletions}</p>
          </div>
          <div className="hud-chip border border-paper/10 bg-paper/[0.03] p-3 transition-colors hover:border-aegis-accent/40">
            <p className="hud-label">Analysis</p>
            <p className="font-display text-4xl uppercase leading-none">{pullRequest.analysisStatus}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
