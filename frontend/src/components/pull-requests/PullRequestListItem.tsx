import Link from 'next/link';
import React from 'react';

import type { PullRequestSummary } from '../../types/domain';
import { Card, CardContent } from '../ui/Card';
import Badge from '../ui/Badge';
import Dropdown from '../ui/Dropdown';
import StatusIndicator from '../ui/StatusIndicator';

type PullRequestListItemProps = {
  pullRequest: PullRequestSummary;
};

export default function PullRequestListItem({ pullRequest }: PullRequestListItemProps) {
  const findingTotal =
    pullRequest.findings.critical +
    pullRequest.findings.high +
    pullRequest.findings.medium +
    pullRequest.findings.low;

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              href={`/repositories/${pullRequest.repositoryId}/pulls/${pullRequest.number}`}
              className="text-sm font-medium hover:text-aegis-accent"
            >
              #{pullRequest.number} · {pullRequest.title}
            </Link>
            <p className="text-xs text-[var(--aegis-muted)]">
              {pullRequest.repositoryFullName} · {pullRequest.author} · {pullRequest.sourceBranch} →{' '}
              {pullRequest.targetBranch}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={pullRequest.state === 'merged' ? 'success' : pullRequest.state === 'closed' ? 'warning' : 'info'}>
              {pullRequest.state}
            </Badge>
            <StatusIndicator status={pullRequest.analysisStatus} />
            <Dropdown
              align="right"
              trigger={
                <span
                  aria-label="Pull request actions"
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-paper/10 text-[var(--aegis-muted)] transition-colors hover:border-paper/20 hover:text-[var(--aegis-text)]"
                >
                  ⋯
                </span>
              }
              items={[
                {
                  label: 'Open Review Workspace',
                  href: `/repositories/${pullRequest.repositoryId}/pulls/${pullRequest.number}`,
                },
                {
                  label: 'Open in GitHub',
                  href: pullRequest.githubUrl ?? undefined,
                  external: true,
                  disabled: !pullRequest.githubUrl,
                },
              ]}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--aegis-muted)]">
          <span>{pullRequest.changedFiles} changed files</span>
          <span className="text-emerald-300">+{pullRequest.additions}</span>
          <span className="text-rose-300">-{pullRequest.deletions}</span>
          <span>{findingTotal} findings</span>
        </div>
      </CardContent>
    </Card>
  );
}
