import Link from 'next/link';
import React from 'react';

import type { PullRequestSummary, RepositorySummary } from '../../types/domain';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import MetricCard from '../ui/MetricCard';
import StatusIndicator from '../ui/StatusIndicator';
import Badge from '../ui/Badge';

type RepositoryOverviewPanelProps = {
  repository: RepositorySummary;
  recentPullRequests: PullRequestSummary[];
};

export default function RepositoryOverviewPanel({
  repository,
  recentPullRequests,
}: RepositoryOverviewPanelProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{repository.fullName}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-[var(--aegis-muted)]">{repository.description}</p>
          <div className="flex flex-wrap items-center gap-4">
            <StatusIndicator status={repository.status} />
            <Badge tone="info">{repository.language}</Badge>
            <span className="text-xs text-[var(--aegis-muted)]">Default branch: {repository.defaultBranch}</span>
          </div>
          <a href={repository.url} target="_blank" rel="noreferrer" className="inline-flex text-sm text-aegis-accent hover:underline">
            Open on GitHub ↗
          </a>
        </CardContent>
      </Card>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Pull Requests" value={repository.pullRequestCount} />
        <MetricCard label="Open Issues" value={repository.openIssues ?? '—'} />
        <MetricCard label="Stars" value={repository.stars ?? '—'} />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Recent Pull Requests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentPullRequests.length === 0 ? (
            <p className="text-sm text-[var(--aegis-muted)]">No recent pull requests.</p>
          ) : (
            recentPullRequests.slice(0, 5).map((pr) => (
              <Link
                key={pr.id}
                href={`/repositories/${repository.id}/pulls/${pr.number}`}
                className="block rounded-md border border-paper/10 bg-paper/[0.02] p-3 transition-colors hover:border-paper/20"
              >
                <p className="text-sm font-medium">
                  #{pr.number} · {pr.title}
                </p>
                <p className="text-xs text-[var(--aegis-muted)]">
                  {pr.author} · {pr.changedFiles} files · +{pr.additions}/-{pr.deletions}
                </p>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
