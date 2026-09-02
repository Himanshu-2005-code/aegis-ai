import React from 'react';

import type { Finding } from '../../types/domain';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import Badge from '../ui/Badge';

type FindingsPanelProps = {
  findings: Finding[];
};

function toneForSeverity(severity: Finding['severity']): 'danger' | 'warning' | 'info' {
  if (severity === 'critical' || severity === 'high') {
    return 'danger';
  }
  if (severity === 'medium') {
    return 'warning';
  }
  return 'info';
}

export default function FindingsPanel({ findings }: FindingsPanelProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Findings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {findings.length === 0 ? (
          <p className="text-sm text-[var(--aegis-muted)]">No findings detected for this pull request.</p>
        ) : (
          findings.map((finding) => (
            <article key={finding.id} className="rounded-md border border-white/10 bg-white/[0.02] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{finding.title}</p>
                <Badge tone={toneForSeverity(finding.severity)}>{finding.severity}</Badge>
              </div>
              <p className="text-xs text-[var(--aegis-muted)]">{finding.description}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[var(--aegis-muted)]">
                <span>{finding.ruleId ?? finding.category}</span>
                <span>
                  {finding.file}{finding.line !== null ? `:${finding.line}` : ''}
                </span>
                <span>{finding.agent}</span>
                <span>confidence {(finding.confidence * 100).toFixed(0)}%</span>
              </div>
            </article>
          ))
        )}
      </CardContent>
    </Card>
  );
}
