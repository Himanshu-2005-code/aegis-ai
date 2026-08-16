import Link from 'next/link';
import React from 'react';

import { listMockPullRequests } from '../../lib/data/mockAegisService';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import Badge from '../ui/Badge';
import StatusIndicator from '../ui/StatusIndicator';

export default function RecentPullRequestsCard() {
  const pullRequests = listMockPullRequests().slice(0, 4);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Pull Requests</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {pullRequests.map((pr) => (
          <div key={pr.id} className="rounded-md border border-white/10 bg-white/[0.02] p-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <Link href={`/repositories/${pr.repositoryId}/pulls/${pr.number}`} className="text-sm font-medium hover:text-aegis-accent">
                #{pr.number} · {pr.title}
              </Link>
              <Badge tone={pr.state === 'merged' ? 'success' : pr.state === 'closed' ? 'warning' : 'info'}>
                {pr.state}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-xs text-[var(--aegis-muted)]">
              <span>{pr.repositoryFullName}</span>
              <StatusIndicator status={pr.analysisStatus} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
