"use client";

import React, { useMemo, useState } from 'react';

import Shell from '../../components/layout/Shell';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import StatusIndicator from '../../components/ui/StatusIndicator';
import { listMockRepositories } from '../../lib/data/mockAegisService';

type ImportState = 'idle' | 'loading' | 'success' | 'error';

function isValidGitHubRepositoryUrl(url: string): boolean {
  return /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/.test(url.trim());
}

export default function ImportPage() {
  const [url, setUrl] = useState('');
  const [state, setState] = useState<ImportState>('idle');
  const [message, setMessage] = useState('');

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

  const onImport = async () => {
    if (!parsed) {
      setState('error');
      setMessage('Enter a valid GitHub repository URL.');
      return;
    }

    setState('loading');
    setMessage('Validating and preparing repository import...');

    await new Promise((resolve) => setTimeout(resolve, 900));

    if (existingRepo) {
      setState('success');
      setMessage(`Repository ${existingRepo.fullName} is ready in Aegis.`);
      return;
    }

    setState('error');
    setMessage(
      'Repository preview completed, but import persistence is mocked in this prototype until backend import wiring is finalized.'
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
                    }
                  }}
                  placeholder="https://github.com/owner/repository"
                  className="mt-1 w-full rounded-md border border-white/10 bg-transparent px-3 py-2 text-sm text-[var(--aegis-text)]"
                />
              </label>
              <div className="flex items-center gap-2">
                <Button onClick={onImport} disabled={state === 'loading'}>
                  {state === 'loading' ? 'Importing...' : 'Import Repository'}
                </Button>
                <Button variant="ghost" onClick={() => { setUrl(''); setState('idle'); setMessage(''); }}>
                  Clear
                </Button>
              </div>
              {message ? (
                <p className={state === 'error' ? 'text-sm text-rose-300' : 'text-sm text-[var(--aegis-muted)]'}>{message}</p>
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
                  <p className="font-medium">{parsed.fullName}</p>
                  <p className="text-[var(--aegis-muted)]">Owner: {parsed.owner}</p>
                  <p className="text-[var(--aegis-muted)]">Name: {parsed.name}</p>
                  <StatusIndicator status={existingRepo ? 'healthy' : 'attention'} label={existingRepo ? 'Known repository' : 'Not yet in workspace'} />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Import Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-[var(--aegis-muted)]">
              <p>This screen demonstrates frontend import UX and validation behavior.</p>
              <p>Final repository import persistence will connect to backend import endpoints.</p>
              <Badge tone="info">Mocked workflow state</Badge>
            </CardContent>
          </Card>
        </aside>
      </div>
    </Shell>
  );
}
