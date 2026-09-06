"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import Shell from '../../components/layout/Shell';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import LoadingState from '../../components/ui/LoadingState';
import RepositoryCard from '../../components/repositories/RepositoryCard';
import RepositoryFilters from '../../components/repositories/RepositoryFilters';
import SectionHeader from '../../components/ui/SectionHeader';
import { listPullRequests } from '../../lib/api/pullRequests';
import { listRepositories } from '../../lib/api/repositories';
import { toRepositorySummary } from '../../lib/api/mappers';
import { listMockRepositories } from '../../lib/data/mockAegisService';
import type { RepositorySummary } from '../../types/domain';

export default function RepositoriesPage() {
  const [repositories, setRepositories] = useState<RepositorySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | RepositorySummary['status']>('all');

  useEffect(() => {
    let isMounted = true;

    async function loadRepositories() {
      try {
        const apiRepositories = await listRepositories();
        const pullRequestCounts = await Promise.all(
          apiRepositories.map((repository) =>
            listPullRequests(repository.id)
              .then((prs) => prs.length)
              .catch(() => 0)
          )
        );

        if (!isMounted) {
          return;
        }

        setRepositories(
          apiRepositories.map((repository, index) => toRepositorySummary(repository, pullRequestCounts[index]))
        );
        setError(null);
      } catch {
        if (!isMounted) {
          return;
        }

        setRepositories(listMockRepositories());
        setError('The backend repository endpoint is unavailable; showing demo repository data.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadRepositories();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredRepositories = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return repositories.filter((repo) => {
      const matchesQuery =
        normalized.length === 0 ||
        repo.fullName.toLowerCase().includes(normalized) ||
        repo.language.toLowerCase().includes(normalized);
      const matchesStatus = status === 'all' || repo.status === status;
      return matchesQuery && matchesStatus;
    });
  }, [repositories, query, status]);

  if (loading) {
    return (
      <Shell title="Repositories" subtitle="Repository inventory, status, and latest analysis activity">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
          <LoadingState label="Loading repositories from the backend..." />
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      title="Repositories"
      subtitle="Repository inventory, status, and latest analysis activity"
      headerActions={
        <Link href="/import">
          <Button size="sm">Import Repository</Button>
        </Link>
      }
    >
      <div className="space-y-6">
        <SectionHeader
          title="Repository Listing"
          description="Search and filter repositories by name, language, and operational status."
        />
        {error ? (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-200">
            {error}
          </div>
        ) : null}
        <RepositoryFilters
          query={query}
          status={status}
          onQueryChange={setQuery}
          onStatusChange={setStatus}
          onReset={() => {
            setQuery('');
            setStatus('all');
          }}
        />
        {filteredRepositories.length === 0 ? (
          <EmptyState
            title="No repositories match your filters"
            description="Try adjusting search text or status filters."
          />
        ) : (
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredRepositories.map((repository) => (
              <RepositoryCard key={repository.id} repository={repository} />
            ))}
          </section>
        )}
      </div>
    </Shell>
  );
}
