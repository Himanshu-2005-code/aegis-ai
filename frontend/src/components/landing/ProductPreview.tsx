import React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import Badge from '../ui/Badge';

export default function ProductPreview() {
  return (
    <Card className="animate-float overflow-hidden bg-aegis-surface/80">
      <div aria-hidden="true" className="hud-scanlines pointer-events-none absolute inset-0 opacity-60" />
      <CardHeader>
        <div className="mb-2 flex items-center justify-between">
          {/* Honest label: this is a static, illustrative example, not a live
           * analysis run - the real workspace at /dashboard shows actual data. */}
          <Badge tone="default">Illustrative example</Badge>
          <span className="hud-label inline-flex items-center gap-1.5 text-[var(--aegis-accent-2)]">
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--aegis-accent-2)] motion-reduce:animate-none" />
            Target acquired
          </span>
        </div>
        <CardTitle>PR #2342 · cookie redirect normalization</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div className="border border-[var(--aegis-border)] bg-paper/[0.03] p-3">
          <p className="hud-label">Changed Files</p>
          <p className="mt-1 font-display text-5xl leading-none text-[var(--aegis-accent)] text-glow">12</p>
          <p className="text-xs text-[var(--aegis-muted)]">+184 / -37</p>
        </div>
        <div className="border border-[var(--aegis-border)] bg-paper/[0.03] p-3">
          <p className="hud-label">Findings</p>
          <p className="mt-1 font-display text-5xl leading-none text-[var(--aegis-accent-2)]">6</p>
          <p className="text-xs text-[var(--aegis-muted)]">1 High · 2 Medium · 3 Low</p>
        </div>
        <div className="sm:col-span-2 border border-[var(--aegis-border)] bg-black/20 p-3">
          <p className="font-mono text-xs text-aegis-accent/80">
            requests/sessions.py:219 — redirect target normalized after allow-list validation.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
