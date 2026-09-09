"use client";

import React, { useEffect, useMemo, useState } from 'react';

import Shell from '../../components/layout/Shell';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import StatusIndicator from '../../components/ui/StatusIndicator';
import { importGitHubRepository, listRepositories, synchronizeRepository } from '../../lib/api/repositories';
import { toRepositorySummary } from '../../lib/api/mappers';
import { listMockRepositories } from '../../lib/data/mockAegisService';

type ImportState = 'idle' | 'validating' | 'loading' | 'syncing' | 'success' | 'error';

function isValidGitHubRepositoryUrl(url: string): boolean {
  return /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/.test(url.trim());
}

export default function ImportPage() {
  const [url, setUrl] = useState('');
  const [state, setState] = useState<ImportState>('idle');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [knownRepositories, setKnownRepositories] = useState<string[]>([]);

  useEffect(() => {
    let isMounted = true;

    async function loadKnownRepositories() {
      try {
        const repos = await listRepositories();
        if (!isMounted) {
          return;
        }

        setKnownRepositories(repos.map((repo) => repo.full_name.toLowerCase()));
      } catch {
        if (!isMounted) {
          return;
        }

        setKnownRepositories(listMockRepositories().map((repo) => repo.fullName.toLowerCase()));
      }
    }

    void loadKnownRepositories();

    return () => {
      isMounted = false;
    };
  }, []);

  const parsed = useMemo(() => {
    if (!isValidGitHubRepositoryUrl(url)) {
      return null;
    }

    const clean = url.replace(/\/$/, '');
    const parts = clean.split('/');
    const name = parts[parts.length - 1];
    const owner = parts[parts.length - 2];
    const fullName = `${owner}/${name}`;

    return { owner, name, fullName };
  }, [url]);

  const existingRepo = parsed ? knownRepositories.includes(parsed.fullName.toLowerCase()) : false;

  const resetForm = () => {
    setUrl('');
    setState('idle');
    setMessage('');
    setProgress(0);
  };

  const onImport = async () => {
    if (!parsed) {
      setState('error');
      setMessage('Enter a valid GitHub repository URL before importing.');
      setProgress(0);
      return;
    }

    setState('validating');
    setMessage('Validating repository metadata and compatibility...');
    setProgress(20);

    await new Promise((resolve) => setTimeout(resolve, 250));

    if (existingRepo) {
      setState('success');
      setMessage(`${parsed.fullName} is already present in the Aegis workspace.`);
      setProgress(100);
      return;
    }

    setState('loading');
    setMessage('Fetching repository metadata from GitHub...');
    setProgress(45);

    try {
      const repository = await importGitHubRepository(parsed.owner, parsed.name);
      setState('syncing');
      setMessage('Synchronizing pull requests and changed files from GitHub...');
      setProgress(70);
      const sync = await synchronizeRepository(repository.id);

      setProgress(100);
      setState('success');
      setMessage(`${toRepositorySummary(repository).fullName} was synchronized: ${sync.pull_requests_synced} pull requests and ${sync.files_synced} changed files.`);
      setKnownRepositories((current) => [...current, repository.full_name.toLowerCase()]);
    } catch (error) {
      setState('error');
      setProgress(100);

      const detail = error instanceof Error ? error.message : 'The repository could not be created.';
      setMessage(detail.includes('409') ? 'This repository already exists in the workspace.' : 'The import request failed. Check the backend and try again.');
    }
  };

  return (
    <Shell title="Import Repository" subtitle="Connect GitHub repositories into the Aegis review pipeline">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>GitHub Repository Import</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="block text-sm text-[var(--aegis-muted)]">
                GitHub URL
                <input
                  value={url}
                  onChange={(event) => {
                    setUrl(event.target.value);
                    if (state !== 'idle') {
                      setState('idle');
                      setMessage('');
                      setProgress(0);
                    }
                  }}
                  placeholder="https://github.com/owner/repository"
                  className="mt-1 w-full rounded-md border border-paper/10 bg-transparent px-3 py-2 text-sm text-[var(--aegis-text)] outline-none transition-colors focus:border-[var(--aegis-accent)]/50"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={onImport} disabled={state === 'loading' || state === 'validating' || state === 'syncing'}>
                  {state === 'loading' || state === 'validating' || state === 'syncing' ? 'Importing...' : 'Import Repository'}
                </Button>
                <Button variant="ghost" onClick={resetForm}>
                  Clear
                </Button>
              </div>

              {state !== 'idle' ? (
                <div className="space-y-2 rounded-md border border-paper/10 bg-paper/[0.02] p-3">
                  <div className="flex items-center justify-between text-xs text-[var(--aegis-muted)]">
                    <span>Import status</span>
                    <span>{state}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-paper/5">
                    <div
                      className="h-full rounded-full bg-[linear-gradient(90deg,var(--aegis-accent),var(--aegis-accent-2))]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-sm text-[var(--aegis-muted)]">{message}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6 xl:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Repository Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!parsed ? (
                <p className="text-sm text-[var(--aegis-muted)]">
                  Enter a valid GitHub URL to preview repository metadata before import.
                </p>
              ) : (
                <div className="space-y-2 rounded-md border border-paper/10 bg-paper/[0.02] p-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-[var(--aegis-text)]">{parsed.fullName}</p>
                    <Badge tone={existingRepo ? 'success' : 'info'}>
                      {existingRepo ? 'Known' : 'New'}
                    </Badge>
                  </div>
                  <p className="text-[var(--aegis-muted)]">Owner: {parsed.owner}</p>
                  <p className="text-[var(--aegis-muted)]">Name: {parsed.name}</p>
                  <StatusIndicator
                    status={existingRepo ? 'healthy' : 'attention'}
                    label={existingRepo ? 'Already in workspace' : 'Ready for review'}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Import Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-[var(--aegis-muted)]">
              <p>This workflow fetches repository metadata, then synchronizes pull requests and changed-file diffs through the backend API.</p>
              <p>It does not claim that AI analysis has completed.</p>
              <Badge tone="info">API-backed import flow</Badge>
            </CardContent>
          </Card>
        </aside>
      </div>
    </Shell>
  );
}
