import React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import Badge from '../ui/Badge';

export default function ProductPreview() {
  return (
    <Card className="bg-[var(--aegis-surface)]/80">
      <CardHeader>
        <div className="mb-2 flex items-center justify-between">
          {/* Honest label: this is a static, illustrative example, not a live
           * analysis run - the real workspace at /dashboard shows actual data. */}
          <Badge tone="default">Illustrative example</Badge>
        </div>
        <CardTitle>PR #2342 · cookie redirect normalization</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[var(--radius-sm)] border border-[var(--aegis-border)] bg-paper/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-[var(--aegis-muted)]">Changed Files</p>
          <p className="mt-1 text-2xl font-semibold">12</p>
          <p className="text-xs text-[var(--aegis-muted)]">+184 / -37</p>
        </div>
        <div className="rounded-[var(--radius-sm)] border border-[var(--aegis-border)] bg-paper/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-[var(--aegis-muted)]">Findings</p>
          <p className="mt-1 text-2xl font-semibold">6</p>
          <p className="text-xs text-[var(--aegis-muted)]">1 High · 2 Medium · 3 Low</p>
        </div>
        <div className="sm:col-span-2 rounded-[var(--radius-sm)] border border-[var(--aegis-border)] bg-black/20 p-3">
          <p className="font-mono text-xs text-[var(--aegis-accent)]/80">
            requests/sessions.py:219 — redirect target normalized after allow-list validation.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
