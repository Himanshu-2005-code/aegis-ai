import React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import StatusIndicator from '../ui/StatusIndicator';
import Badge from '../ui/Badge';

export default function ProductPreview() {
  return (
    <Card className="relative overflow-hidden bg-[var(--aegis-surface)]/80">
      <div aria-hidden="true" className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" />
      <CardHeader className="relative">
        <div className="mb-2 flex items-center justify-between">
          <Badge tone="info">Live Prototype</Badge>
          <StatusIndicator status="running" label="Analysis Active" />
        </div>
        <CardTitle>PR #2342 · cookie redirect normalization</CardTitle>
      </CardHeader>
      <CardContent className="relative grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border border-white/10 bg-white/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-[var(--aegis-muted)]">Changed Files</p>
          <p className="mt-1 text-2xl font-semibold">12</p>
          <p className="text-xs text-[var(--aegis-muted)]">+184 / -37</p>
        </div>
        <div className="rounded-md border border-white/10 bg-white/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-[var(--aegis-muted)]">Findings</p>
          <p className="mt-1 text-2xl font-semibold">6</p>
          <p className="text-xs text-[var(--aegis-muted)]">1 High · 2 Medium · 3 Low</p>
        </div>
        <div className="sm:col-span-2 rounded-md border border-white/10 bg-black/20 p-3">
          <p className="font-mono text-xs text-cyan-100/90">
            requests/sessions.py:219 — redirect target normalized after allow-list validation.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
