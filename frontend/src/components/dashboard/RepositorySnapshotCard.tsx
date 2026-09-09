import Link from 'next/link';
import React from 'react';

import type { RepositorySummary } from '../../types/domain';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import StatusIndicator from '../ui/StatusIndicator';

type RepositorySnapshotCardProps = {
  repositories?: RepositorySummary[];
};

export default function RepositorySnapshotCard({ repositories = [] }: RepositorySnapshotCardProps) {
  const visibleRepositories = repositories.slice(0, 4);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Repository Health</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {visibleRepositories.length === 0 ? (
          <p className="text-sm text-[var(--aegis-muted)]">No repositories are available from the backend.</p>
        ) : (
          visibleRepositories.map((repo) => (
            <div key={repo.id} className="flex items-center justify-between gap-3 rounded-md border border-paper/10 bg-paper/[0.02] p-3">
              <div>
                <Link href={`/repositories/${repo.id}`} className="text-sm font-medium hover:text-aegis-accent">
                  {repo.fullName}
                </Link>
                <p className="text-xs text-[var(--aegis-muted)]">{repo.language} · {repo.pullRequestCount} PRs</p>
              </div>
              <StatusIndicator status={repo.status} />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
