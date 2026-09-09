import React, { useMemo, useState } from 'react';

import type { Finding, FindingStatus, Severity } from '../../types/domain';
import { updateFindingStatus } from '../../lib/api/pullRequests';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

const severityOrder: Array<'all' | Severity> = ['all', 'critical', 'high', 'medium', 'low', 'info'];

const severityTone: Record<Severity, 'danger' | 'warning' | 'info'> = {
  critical: 'danger',
  high: 'danger',
  medium: 'warning',
  low: 'info',
  info: 'info',
};

const statusTone: Record<FindingStatus, 'default' | 'success' | 'warning'> = {
  open: 'default',
  resolved: 'success',
  dismissed: 'warning',
};

type FindingsListProps = {
  findings: Finding[];
  onStatusChange?: (findingId: string, status: FindingStatus) => void;
};

export default function FindingsList({ findings, onStatusChange }: FindingsListProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | Severity>('all');
  const [fileFilter, setFileFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);

  async function handleStatusChange(findingId: string, status: FindingStatus) {
    setUpdatingId(findingId);
    setErrorId(null);
    try {
      await updateFindingStatus(Number(findingId), { status });
      onStatusChange?.(findingId, status);
    } catch {
      // No fake success: a failed update must surface as a real error, not
      // an optimistic status change that silently didn't happen.
      setErrorId(findingId);
    } finally {
      setUpdatingId(null);
    }
  }

  const uniqueFiles = useMemo(
    () => Array.from(new Set(findings.map((finding) => finding.file))).sort(),
    [findings]
  );

  const filteredFindings = useMemo(() => {
    return findings.filter((finding) => {
      const matchesSeverity = severityFilter === 'all' || finding.severity === severityFilter;
      const matchesFile = fileFilter === 'all' || finding.file === fileFilter;
      return matchesSeverity && matchesFile;
    });
  }, [findings, severityFilter, fileFilter]);

  const counts = useMemo(
    () => ({
      critical: findings.filter((finding) => finding.severity === 'critical').length,
      high: findings.filter((finding) => finding.severity === 'high').length,
      medium: findings.filter((finding) => finding.severity === 'medium').length,
      low: findings.filter((finding) => finding.severity === 'low').length,
      info: findings.filter((finding) => finding.severity === 'info').length,
    }),
    [findings]
  );

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Findings</CardTitle>
          <span className="text-xs text-[var(--aegis-muted)]">{filteredFindings.length} visible</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {severityOrder.map((option) => (
            <button
              key={option}
              type="button"
              className={[
                'rounded-[var(--radius-sm)] border px-2.5 py-1 text-[11px] font-medium transition-colors',
                severityFilter === option
                  ? 'border-paper/20 bg-paper/[0.08] text-paper'
                  : 'border-paper/10 bg-paper/[0.02] text-[var(--aegis-muted)] hover:border-paper/20 hover:text-paper',
              ].join(' ')}
              onClick={() => setSeverityFilter(option)}
            >
              {option === 'all' ? 'All' : option}
              {option === 'all' ? '' : ` (${counts[option]})`}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-[var(--aegis-muted)]">
          File filter
          <select
            value={fileFilter}
            onChange={(event) => setFileFilter(event.target.value)}
            className="rounded-md border border-paper/10 bg-[var(--aegis-surface)] px-2 py-1 text-[var(--aegis-text)]"
            aria-label="Filter findings by file"
          >
            <option value="all">All files</option>
            {uniqueFiles.map((file) => (
              <option key={file} value={file}>
                {file}
              </option>
            ))}
          </select>
        </label>
      </CardHeader>
      <CardContent className="space-y-3">
        {filteredFindings.length === 0 ? (
          <p className="text-sm text-[var(--aegis-muted)]">No findings match the selected filters.</p>
        ) : (
          filteredFindings.map((finding) => (
            <article key={finding.id} className="rounded-md border border-paper/10 bg-paper/[0.02] p-3">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[var(--aegis-text)]">{finding.title}</p>
                  <p className="mt-1 text-[11px] text-[var(--aegis-muted)]">
                    {finding.file}{finding.line !== null ? `:${finding.line}` : ''} · {finding.ruleId ?? finding.category} · {finding.agent}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={severityTone[finding.severity]}>{finding.severity}</Badge>
                  <Badge tone={statusTone[finding.status]}>{finding.status}</Badge>
                </div>
              </div>
              <p className="text-sm text-[var(--aegis-muted)]">{finding.description}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--aegis-muted)]">
                  <span>{finding.ruleId ?? finding.category}</span>
                  <span>Confidence {(finding.confidence * 100).toFixed(0)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  {finding.status === 'open' ? (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={updatingId === finding.id}
                        onClick={() => handleStatusChange(finding.id, 'resolved')}
                      >
                        Resolve
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={updatingId === finding.id}
                        onClick={() => handleStatusChange(finding.id, 'dismissed')}
                      >
                        Dismiss
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={updatingId === finding.id}
                      onClick={() => handleStatusChange(finding.id, 'open')}
                    >
                      Reopen
                    </Button>
                  )}
                </div>
              </div>
              {errorId === finding.id ? (
                <p className="mt-2 text-right text-[11px] text-rose-300">
                  Unable to update this finding. Please try again in a moment.
                </p>
              ) : null}
            </article>
          ))
        )}
      </CardContent>
    </Card>
  );
}
