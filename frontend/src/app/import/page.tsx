"use client";

import React, { useMemo, useState } from 'react';

import Shell from '../../components/layout/Shell';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import StatusIndicator from '../../components/ui/StatusIndicator';
import { listMockRepositories } from '../../lib/data/mockAegisService';

type ImportState = 'idle' | 'validating' | 'loading' | 'success' | 'error';

function isValidGitHubRepositoryUrl(url: string): boolean {
  return /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/.test(url.trim());
}

export default function ImportPage() {
  const [url, setUrl] = useState('');
  const [state, setState] = useState<ImportState>('idle');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);

  const parsed = useMemo(() => {
    if (!isValidGitHubRepositoryUrl(url)) {
      return null;
    }
    const clean = url.replace(/\/$/, '');
    const parts = clean.split('/');
    const name = parts[parts.length - 1];
    const owner = parts[parts.length - 2];
    return { owner, name, fullName: `${owner}/${name}` };
  }, [url]);

  const existingRepo = parsed
    ? listMockRepositories().find((repo) => repo.fullName.toLowerCase() === parsed.fullName.toLowerCase())
    : undefined;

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

    await new Promise((resolve) => setTimeout(resolve, 350));

    if (existingRepo) {
      setState('success');
      setMessage(`${existingRepo.fullName} is already present in the Aegis workspace.`);
      setProgress(100);
      return;
    }

    setState('loading');
    setMessage('Preparing repository import and analysis queue...');
    setProgress(35);

    for (const nextStep of [48, 64, 82, 100]) {
      await new Promise((resolve) => setTimeout(resolve, 280));
      setProgress(nextStep);
    }

    setState('error');
    setProgress(100);
    setMessage(
      'Import simulation completed without a real backend import. The UI is intentionally mocked until the repository import API is connected.'
    );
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
                  className="mt-1 w-full rounded-md border border-white/10 bg-transparent px-3 py-2 text-sm text-[var(--aegis-text)] outline-none transition-colors focus:border-cyan-400/50"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={onImport} disabled={state === 'loading' || state === 'validating'}>
                  {state === 'loading' || state === 'validating' ? 'Importing...' : 'Import Repository'}
                </Button>
                <Button variant="ghost" onClick={resetForm}>
                  Clear
                </Button>
              </div>

              {state !== 'idle' ? (
                <div className="space-y-2 rounded-md border border-white/10 bg-white/[0.02] p-3">
                  <div className="flex items-center justify-between text-xs text-[var(--aegis-muted)]">
                    <span>Import status</span>
                    <span>{state}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/5">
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
                <div className="space-y-2 rounded-md border border-white/10 bg-white/[0.02] p-3 text-sm">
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
              <p>This mock flow validates URLs and models the repository import lifecycle.</p>
              <p>Real persistence and GitHub API wiring will replace the mock service in the next backend phase.</p>
              <Badge tone="info">Mocked workflow state</Badge>
            </CardContent>
          </Card>
        </aside>
      </div>
    </Shell>
  );
}
