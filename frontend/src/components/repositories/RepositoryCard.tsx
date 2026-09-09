'use client';

import Link from 'next/link';
import React, { useState } from 'react';

import type { RepositorySummary } from '../../types/domain';
import { synchronizeRepository } from '../../lib/api/repositories';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui/Card';
import Badge from '../ui/Badge';
import Dropdown from '../ui/Dropdown';
import StatusIndicator from '../ui/StatusIndicator';

type RepositoryCardProps = {
  repository: RepositorySummary;
};

export default function RepositoryCard({ repository }: RepositoryCardProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncFailed, setSyncFailed] = useState(false);

  async function handleSync() {
    setIsSyncing(true);
    setSyncFailed(false);
    setSyncMessage(null);
    try {
      const result = await synchronizeRepository(repository.id);
      setSyncMessage(`Synced ${result.pull_requests_synced} pull request(s), ${result.files_synced} file(s).`);
    } catch {
      // No fake success: if the real sync call fails, say so plainly.
      setSyncFailed(true);
      setSyncMessage('Sync failed. Please try again in a moment.');
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="mb-2 flex items-center justify-between gap-2">
          <Badge tone="info">{repository.language}</Badge>
          <div className="flex items-center gap-2">
            <StatusIndicator status={repository.status} />
            <Dropdown
              align="right"
              trigger={
                <span
                  aria-label="Repository actions"
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-paper/10 text-[var(--aegis-muted)] transition-colors hover:border-paper/20 hover:text-[var(--aegis-text)]"
                >
                  ⋯
                </span>
              }
              items={[
                {
                  label: isSyncing ? 'Syncing...' : 'Sync with GitHub',
                  onSelect: handleSync,
                  disabled: isSyncing,
                },
              ]}
            />
          </div>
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
            <dd className="text-[var(--aegis-text)]">{repository.openIssues ?? '—'}</dd>
          </div>
        </dl>
        {syncMessage ? (
          <p className={syncFailed ? 'text-xs text-rose-300' : 'text-xs text-emerald-300'}>{syncMessage}</p>
        ) : null}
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
