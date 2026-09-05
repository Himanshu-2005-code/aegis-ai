'use client';

import React, { useState } from 'react';

import Button from '../ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { compareAnalysisRuns } from '../../lib/api/pullRequests';
import { toFinding } from '../../lib/api/mappers';
import type { AnalysisRun } from '../../lib/api/types';
import type { Finding } from '../../types/domain';

type AnalysisComparisonPanelProps = {
  pullRequestId: number;
  currentAnalysisId: number;
  history: AnalysisRun[];
};

type ComparisonResult = {
  newFindings: Finding[];
  resolvedFindings: Finding[];
  persistedFindings: Finding[];
};

function FindingColumn({ label, tone, findings }: { label: string; tone: string; findings: Finding[] }) {
  return (
    <div className={`rounded-md border p-3 ${tone}`}>
      <div className="text-[11px] uppercase tracking-[0.12em]">{label} ({findings.length})</div>
      {findings.length === 0 ? (
        <p className="mt-1 text-xs text-[var(--aegis-muted)]">None</p>
      ) : (
        findings.map((finding) => (
          <p key={finding.id} className="mt-1 truncate text-xs text-[var(--aegis-text)]" title={finding.title}>
            {finding.file}{finding.line !== null ? `:${finding.line}` : ''} - {finding.title}
          </p>
        ))
      )}
    </div>
  );
}

export default function AnalysisComparisonPanel({ pullRequestId, currentAnalysisId, history }: AnalysisComparisonPanelProps) {
  const baselineOptions = history.filter(
    (run) => run.id !== currentAnalysisId && run.status.toLowerCase() === 'completed'
  );
  const [baselineId, setBaselineId] = useState<number | null>(baselineOptions[0]?.id ?? null);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCompare() {
    if (baselineId === null) {
      return;
    }
    setIsComparing(true);
    setError(null);
    try {
      const comparison = await compareAnalysisRuns(currentAnalysisId, baselineId);
      setResult({
        newFindings: comparison.new_findings.map((finding) => toFinding(pullRequestId, finding)),
        resolvedFindings: comparison.resolved_findings.map((finding) => toFinding(pullRequestId, finding)),
        persistedFindings: comparison.persisted_findings.map((finding) => toFinding(pullRequestId, finding)),
      });
    } catch {
      setResult(null);
      setError('Unable to compare these analysis runs. Please try again in a moment.');
    } finally {
      setIsComparing(false);
    }
  }

  if (baselineOptions.length === 0) {
    // Nothing to compare the latest run against yet.
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Compare Analysis Runs</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-[var(--aegis-muted)]" htmlFor="baseline-run-select">
            Compare latest run against
          </label>
          <select
            id="baseline-run-select"
            value={baselineId ?? ''}
            onChange={(event) => setBaselineId(Number(event.target.value))}
            className="rounded-md border border-white/10 bg-[var(--aegis-surface)] px-2 py-1 text-sm text-[var(--aegis-text)]"
          >
            {baselineOptions.map((run) => (
              <option key={run.id} value={run.id}>
                Run #{run.id} - {new Date(run.completed_at ?? run.created_at).toLocaleString()}
              </option>
            ))}
          </select>
          <Button size="sm" variant="secondary" onClick={handleCompare} disabled={isComparing}>
            {isComparing ? 'Comparing...' : 'Compare'}
          </Button>
        </div>
        {error ? <p className="text-xs text-rose-300">{error}</p> : null}
        {result ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FindingColumn label="New" tone="border-rose-500/20 bg-rose-500/5 text-rose-300" findings={result.newFindings} />
            <FindingColumn label="Resolved" tone="border-emerald-500/20 bg-emerald-500/5 text-emerald-300" findings={result.resolvedFindings} />
            <FindingColumn label="Persisted" tone="border-white/10 bg-white/[0.02] text-[var(--aegis-muted)]" findings={result.persistedFindings} />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
