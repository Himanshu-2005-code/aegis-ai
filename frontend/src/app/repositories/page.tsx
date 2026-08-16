"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';

import Shell from '../../components/layout/Shell';
import Button from '../../components/ui/Button';
import SectionHeader from '../../components/ui/SectionHeader';
import EmptyState from '../../components/ui/EmptyState';
import RepositoryFilters from '../../components/repositories/RepositoryFilters';
import RepositoryCard from '../../components/repositories/RepositoryCard';
import { listMockRepositories } from '../../lib/data/mockAegisService';
import type { RepositorySummary } from '../../types/domain';

export default function RepositoriesPage() {
  const repositories = listMockRepositories();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | RepositorySummary['status']>('all');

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
