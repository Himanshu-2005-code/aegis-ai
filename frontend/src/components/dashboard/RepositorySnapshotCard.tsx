import Link from 'next/link';
import React from 'react';

import { listMockRepositories } from '../../lib/data/mockAegisService';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import StatusIndicator from '../ui/StatusIndicator';

export default function RepositorySnapshotCard() {
  const repositories = listMockRepositories().slice(0, 4);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Repository Health</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {repositories.map((repo) => (
          <div key={repo.id} className="flex items-center justify-between gap-3 rounded-md border border-white/10 bg-white/[0.02] p-3">
            <div>
              <Link href={`/repositories/${repo.id}`} className="text-sm font-medium hover:text-aegis-accent">
                {repo.fullName}
              </Link>
              <p className="text-xs text-[var(--aegis-muted)]">{repo.language} · {repo.pullRequestCount} PRs</p>
            </div>
            <StatusIndicator status={repo.status} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
