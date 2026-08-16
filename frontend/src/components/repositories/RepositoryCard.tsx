import Link from 'next/link';
import React from 'react';

import type { RepositorySummary } from '../../types/domain';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui/Card';
import Badge from '../ui/Badge';
import StatusIndicator from '../ui/StatusIndicator';

type RepositoryCardProps = {
  repository: RepositorySummary;
};

export default function RepositoryCard({ repository }: RepositoryCardProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="mb-2 flex items-center justify-between gap-2">
          <Badge tone="info">{repository.language}</Badge>
          <StatusIndicator status={repository.status} />
        </div>
        <CardTitle>
          <Link href={`/repositories/${repository.id}`} className="hover:text-aegis-accent">
            {repository.fullName}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
        <p>{repository.description}</p>
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <dt>Open PRs</dt>
            <dd className="text-[var(--aegis-text)]">{repository.pullRequestCount}</dd>
          </div>
          <div>
            <dt>Open Issues</dt>
            <dd className="text-[var(--aegis-text)]">{repository.openIssues}</dd>
          </div>
        </dl>
      </CardContent>
      <CardFooter className="flex items-center justify-between text-xs text-[var(--aegis-muted)]">
        <span>Updated {new Date(repository.latestActivityAt).toLocaleDateString()}</span>
        <a href={repository.url} target="_blank" rel="noreferrer" className="hover:text-aegis-accent">
          GitHub ↗
        </a>
      </CardFooter>
    </Card>
  );
}
