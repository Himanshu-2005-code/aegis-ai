import Link from 'next/link';
import React from 'react';

import type { PullRequestSummary, RepositorySummary } from '../../types/domain';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

type RecentActivityCardProps = {
  repositories: RepositorySummary[];
  pullRequests: PullRequestSummary[];
};

type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  href: string;
};

const MAX_ITEMS = 6;

export default function RecentActivityCard({ repositories, pullRequests }: RecentActivityCardProps) {
  const pullRequestItems: ActivityItem[] = pullRequests.map((pr) => ({
    id: `pr-${pr.id}`,
    title: `#${pr.number} · ${pr.title}`,
    detail: `${pr.repositoryFullName} · analysis ${pr.analysisStatus}`,
    timestamp: pr.updatedAt,
    href: `/repositories/${pr.repositoryId}/pulls/${pr.number}`,
  }));

  const repositoryItems: ActivityItem[] = repositories.map((repo) => ({
    id: `repo-${repo.id}`,
    title: repo.fullName,
    detail: `Repository ${repo.status}`,
    timestamp: repo.latestActivityAt,
    href: `/repositories/${repo.id}`,
  }));

  const items = [...pullRequestItems, ...repositoryItems]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, MAX_ITEMS);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-[var(--aegis-muted)]">No recent activity yet.</p>
        ) : (
          <ol className="space-y-4">
            {items.map((item) => (
              <li key={item.id} className="relative pl-5">
                <span className="absolute left-0 top-2 h-2 w-2 rounded-full bg-[var(--aegis-accent)]" aria-hidden="true" />
                <Link href={item.href} className="text-sm font-medium hover:text-aegis-accent">
                  {item.title}
                </Link>
                <p className="text-xs text-[var(--aegis-muted)]">{item.detail}</p>
                <p className="text-[11px] text-[var(--aegis-muted)]">{new Date(item.timestamp).toLocaleString()}</p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
