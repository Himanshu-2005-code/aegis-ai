"use client";

import React from 'react';

import type { RepositorySummary } from '../../types/domain';
import Button from '../ui/Button';

type RepositoryFiltersProps = {
  query: string;
  status: 'all' | RepositorySummary['status'];
  onQueryChange: (value: string) => void;
  onStatusChange: (value: 'all' | RepositorySummary['status']) => void;
  onReset: () => void;
};

export default function RepositoryFilters({
  query,
  status,
  onQueryChange,
  onStatusChange,
  onReset,
}: RepositoryFiltersProps) {
  return (
    <div className="grid gap-3 rounded-[var(--radius-md)] border border-paper/10 bg-[var(--aegis-surface-2)]/70 p-4 md:grid-cols-[1fr_auto_auto]">
      <label className="text-sm text-[var(--aegis-muted)]">
        Search repositories
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="owner/repository or language"
          className="mt-1 block w-full rounded-md border border-paper/10 bg-transparent px-3 py-2 text-sm text-[var(--aegis-text)]"
        />
      </label>
      <label className="text-sm text-[var(--aegis-muted)]">
        Status
        <select
          value={status}
          onChange={(event) => onStatusChange(event.target.value as 'all' | RepositorySummary['status'])}
          className="mt-1 block min-w-[170px] rounded-md border border-paper/10 bg-[var(--aegis-surface)] px-3 py-2 text-sm text-[var(--aegis-text)]"
        >
          <option value="all">All statuses</option>
          <option value="healthy">Healthy</option>
          <option value="attention">Attention</option>
          <option value="paused">Paused</option>
        </select>
      </label>
      <div className="flex items-end">
        <Button variant="secondary" size="sm" onClick={onReset}>
          Reset
        </Button>
      </div>
    </div>
  );
}
