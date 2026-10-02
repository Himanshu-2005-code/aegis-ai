"use client";

import axios from 'axios';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';

import AnalysisComparisonPanel from '../../../../../components/analysis/AnalysisComparisonPanel';
import AnalysisProgress from '../../../../../components/analysis/AnalysisProgress';
import DiffViewer from '../../../../../components/diff/DiffViewer';
import FindingsList from '../../../../../components/findings/FindingsList';
import PublishReviewButton from '../../../../../components/pull-requests/PublishReviewButton';
import PullRequestHeader from '../../../../../components/pull-requests/PullRequestHeader';
import Shell from '../../../../../components/layout/Shell';
import Button from '../../../../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../../components/ui/Card';
import EmptyState from '../../../../../components/ui/EmptyState';
import LoadingState from '../../../../../components/ui/LoadingState';
import MetricCard from '../../../../../components/ui/MetricCard';
import Tabs from '../../../../../components/ui/Tabs';
import { getAnalysisRun, createAnalysisRun, getPullRequest, getPullRequestDiff, listAnalysisRunsForPullRequest, listFindingsForPullRequest } from '../../../../../lib/api/pullRequests';
import { getRepository } from '../../../../../lib/api/repositories';
import { toAnalysisStageData, toDiffFile, toFinding, toPullRequestSummary, normalizeAnalysisStatus } from '../../../../../lib/api/mappers';
import {
  getMockPullRequest,
  listMockAnalysisStages,
  listMockDiffFiles,
  listMockFindingsByPullRequest,
} from '../../../../../lib/data/mockAegisService';
import type { AnalysisRun } from '../../../../../lib/api/types';
import type { DiffFile, Finding, FindingStatus, PullRequestSummary } from '../../../../../types/domain';

type PullRequestDetailPageProps = {
  params: {
    id: string;
    number: string;
  };
};

type PullRequestTab = 'overview' | 'files' | 'findings';

function isRunInProgress(run: AnalysisRun): boolean {
  return ['queued', 'running'].includes(run.status.toLowerCase());
}

export default function PullRequestDetailPage({ params }: PullRequestDetailPageProps) {
  const repositoryId = Number(params.id);
  const pullNumber = Number(params.number);
  const [pullRequest, setPullRequest] = useState<PullRequestSummary | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [diffFiles, setDiffFiles] = useState<DiffFile[]>([]);
  const [analysisRun, setAnalysisRun] = useState<AnalysisRun | null>(null);
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisRun[]>([]);
  const [activeTab, setActiveTab] = useState<PullRequestTab>('overview');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isStartingAnalysis, setIsStartingAnalysis] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadPullRequest() {
      const fallbackPullRequest = getMockPullRequest(repositoryId, pullNumber);

      try {
        const backendRepository = await getRepository(repositoryId);
        const backendPullRequest = await getPullRequest(repositoryId, pullNumber);
        const backendFindings = await listFindingsForPullRequest(backendPullRequest.id);
        const backendAnalysisHistory = await listAnalysisRunsForPullRequest(backendPullRequest.id).catch(() => []);
        let backendDiffFiles: DiffFile[] | null = null;
        try {
          const backendDiff = await getPullRequestDiff(backendPullRequest.id);
          if (backendDiff.files.length > 0) backendDiffFiles = backendDiff.files.map(toDiffFile);
        } catch {
          // Diff persistence may not yet be available; retain the demo fallback below.
        }

        if (!isMounted) {
          return;
        }

        const latestBackendRun = backendAnalysisHistory[0] ?? null;
        const mappedPullRequest = toPullRequestSummary(
          backendPullRequest,
          backendRepository.full_name || `${backendRepository.owner}/${backendRepository.name}`,
          latestBackendRun ? normalizeAnalysisStatus(latestBackendRun.status) : 'queued'
        );

        setPullRequest(mappedPullRequest);
        setFindings(backendFindings.map((finding) => toFinding(mappedPullRequest.id, finding)));
        setDiffFiles(backendDiffFiles ?? listMockDiffFiles());
        setAnalysisRun(latestBackendRun);
        setAnalysisHistory(backendAnalysisHistory);
        setApiError(null);
      } catch {
        if (!isMounted) {
          return;
        }

        setPullRequest(fallbackPullRequest ?? null);
        setFindings(fallbackPullRequest ? listMockFindingsByPullRequest(fallbackPullRequest.id) : []);
        setDiffFiles(listMockDiffFiles());
        setApiError('The backend pull request endpoint is unavailable; showing the demo review workspace.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadPullRequest();

    return () => {
      isMounted = false;
    };
  }, [repositoryId, pullNumber]);

  // Findings are written when a run completes, so the list loaded with the
  // page goes stale as soon as a new run finishes - reload it from the API.
  async function refreshFindings(pullRequestId: number) {
    try {
      const refreshedFindings = await listFindingsForPullRequest(pullRequestId);
      setFindings(refreshedFindings.map((finding) => toFinding(pullRequestId, finding)));
    } catch {
      // Keep the previously loaded findings visible rather than blanking the list.
    }
  }

  useEffect(() => {
    if (!analysisRun || !isRunInProgress(analysisRun)) {
      return undefined;
    }

    const interval = window.setInterval(async () => {
      try {
        const refreshedRun = await getAnalysisRun(analysisRun.id);
        setAnalysisRun(refreshedRun);
        setAnalysisHistory((current) => current.map((run) => (run.id === refreshedRun.id ? refreshedRun : run)));
        setPullRequest((current) =>
          current ? { ...current, analysisStatus: normalizeAnalysisStatus(refreshedRun.status) } : current
        );
        if (!isRunInProgress(refreshedRun)) {
          await refreshFindings(refreshedRun.pull_request_id);
        }
      } catch {
        // keep the queued state visible without crashing the page
      }
    }, 2500);

    return () => window.clearInterval(interval);
  }, [analysisRun]);

  async function handleRunAnalysis() {
    if (!pullRequest) {
      return;
    }

    try {
      setIsStartingAnalysis(true);
      const createdAnalysis = await createAnalysisRun(pullRequest.id);
      setAnalysisRun(createdAnalysis);
      setAnalysisHistory((current) => [createdAnalysis, ...current]);
      setPullRequest((current) =>
        current ? { ...current, analysisStatus: normalizeAnalysisStatus(createdAnalysis.status) } : current
      );
      setApiError(null);
      if (!isRunInProgress(createdAnalysis)) {
        await refreshFindings(pullRequest.id);
      }
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setApiError('Log in with GitHub to run an analysis.');
      } else if (axios.isAxiosError(err) && err.response?.status === 402) {
        setApiError('Not enough credits to run an analysis. Add credits and try again.');
      } else {
        setApiError('Unable to start the backend analysis run. Please try again in a moment.');
      }
    } finally {
      setIsStartingAnalysis(false);
    }
  }

  async function handleReviewPublished() {
    if (!analysisRun) {
      return;
    }
    try {
      const refreshedRun = await getAnalysisRun(analysisRun.id);
      setAnalysisRun(refreshedRun);
      setAnalysisHistory((current) => current.map((run) => (run.id === refreshedRun.id ? refreshedRun : run)));
    } catch {
      // Keep the prior state visible; PublishReviewButton already surfaced the failure.
    }
  }

  function handleFindingStatusChange(findingId: string, status: FindingStatus) {
    setFindings((current) =>
      current.map((finding) => (finding.id === findingId ? { ...finding, status } : finding))
    );
  }

  const currentAnalysisStages = analysisRun ? toAnalysisStageData(analysisRun) : listMockAnalysisStages();
  const analysisSummary = analysisRun?.summary ?? null;
  const totalFindings = analysisSummary?.finding_count ?? findings.length;
  const highCount = analysisSummary?.severity_counts?.high ?? 0;
  const mediumCount = analysisSummary?.severity_counts?.medium ?? 0;
  const lowCount = analysisSummary?.severity_counts?.low ?? 0;
  const filesAnalyzed = analysisSummary?.files_analyzed ?? pullRequest?.changedFiles ?? 0;
  const addedLines = analysisSummary?.added_lines ?? pullRequest?.additions ?? 0;
  const latestAnalysisTimestamp = analysisRun?.completed_at ?? analysisRun?.started_at ?? analysisRun?.created_at ?? pullRequest?.updatedAt ?? null;

  if (loading) {
    return (
      <Shell title="Pull Request" subtitle="Review Workspace">
        <div className="rounded-xl border border-paper/10 bg-paper/[0.02] p-6">
          <LoadingState label="Loading pull request and findings..." />
        </div>
      </Shell>
    );
  }

  if (!pullRequest) {
    return (
      <Shell title="Pull Request" subtitle="Review Workspace">
        <EmptyState
          title="Pull request not found"
          description="Verify the repository id and PR number or check the backend availability."
        />
      </Shell>
    );
  }

  return (
    <Shell
      title={`PR #${pullRequest.number}`}
      subtitle="Changed files, analysis state, and findings review"
      headerActions={
        <div className="flex items-center gap-2">
          <Link href={`/repositories/${repositoryId}`}>
            <Button variant="secondary" size="sm">
              Repository
            </Button>
          </Link>
          <Button size="sm" onClick={handleRunAnalysis} disabled={isStartingAnalysis}>
            {isStartingAnalysis ? 'Starting analysis...' : 'Run Analysis'}
          </Button>
          {analysisRun && analysisRun.status === 'completed' ? (
            <PublishReviewButton
              analysisId={analysisRun.id}
              githubReviewStatus={analysisRun.github_review_status}
              githubReviewId={analysisRun.github_review_id}
              githubReviewError={analysisRun.github_review_error}
              onPublished={handleReviewPublished}
            />
          ) : null}
        </div>
      }
    >
      <div className="space-y-6">
        {apiError ? (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-200">
            {apiError}
          </div>
        ) : null}
        <PullRequestHeader pullRequest={pullRequest} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            items={[
              { id: 'overview', label: 'Overview' },
              { id: 'files', label: 'Files' },
              { id: 'findings', label: 'Findings' },
            ]}
            value={activeTab}
            onChange={(id) => setActiveTab(id as PullRequestTab)}
          />
          <div className="flex items-center gap-2 text-xs text-[var(--aegis-muted)]">
            <span>{pullRequest.changedFiles} files</span>
            <span>•</span>
            <span>{pullRequest.additions} additions</span>
            <span>•</span>
            <span>{pullRequest.deletions} deletions</span>
          </div>
        </div>

        {activeTab === 'overview' ? (
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="stagger space-y-6 xl:col-span-8">
              <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <MetricCard label="Status" value={analysisRun?.status ?? 'queued'} />
                <MetricCard label="Findings" value={totalFindings} />
                <MetricCard label="Files analyzed" value={filesAnalyzed} />
                <MetricCard label="Added lines" value={addedLines} />
                <MetricCard label="High" value={highCount} />
                <MetricCard label="Medium" value={mediumCount} />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Analysis Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-md border border-paper/10 bg-paper/[0.02] p-3">
                      <div className="text-[11px] uppercase tracking-[0.12em] text-[var(--aegis-muted)]">Severity</div>
                      <div className="mt-2 flex items-center gap-2 text-sm text-[var(--aegis-text)]">
                        <span className="rounded-[var(--radius-sm)] border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px]">High {highCount}</span>
                        <span className="rounded-[var(--radius-sm)] border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px]">Medium {mediumCount}</span>
                        <span className="rounded-[var(--radius-sm)] border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px]">Low {lowCount}</span>
                      </div>
                    </div>
                    <div className="rounded-md border border-paper/10 bg-paper/[0.02] p-3">
                      <div className="text-[11px] uppercase tracking-[0.12em] text-[var(--aegis-muted)]">Latest run</div>
                      <div className="mt-2 text-sm text-[var(--aegis-text)]">
                        {latestAnalysisTimestamp ? new Date(latestAnalysisTimestamp).toLocaleString() : 'No analysis yet'}
                      </div>
                    </div>
                  </div>
                  <p>
                    {analysisRun
                      ? `Run #${analysisRun.id} is ${analysisRun.status}.${analysisRun.error_message ? ` ${analysisRun.error_message}` : ''}`
                      : 'No backend analysis run has started yet.'}
                  </p>
                </CardContent>
              </Card>

              <AnalysisProgress stages={currentAnalysisStages} />

              <Card>
                <CardHeader>
                  <CardTitle>Analysis History</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
                  {analysisHistory.length === 0 ? (
                    <p>No previous analysis runs available yet.</p>
                  ) : (
                    analysisHistory.map((historyRun) => (
                      <div key={historyRun.id} className="flex items-center justify-between gap-3 rounded-md border border-paper/10 bg-paper/[0.02] p-3">
                        <div>
                          <div className="text-[var(--aegis-text)]">Run #{historyRun.id}</div>
                          <div className="text-xs text-[var(--aegis-muted)]">
                            {historyRun.completed_at ? new Date(historyRun.completed_at).toLocaleString() : new Date(historyRun.created_at).toLocaleString()}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[var(--aegis-text)] capitalize">{historyRun.status}</div>
                          <div className="text-xs text-[var(--aegis-muted)]">
                            {historyRun.summary?.finding_count ?? 0} findings
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {analysisRun && analysisRun.status === 'completed' ? (
                <AnalysisComparisonPanel
                  pullRequestId={pullRequest.id}
                  currentAnalysisId={analysisRun.id}
                  history={analysisHistory}
                />
              ) : null}
            </div>

            <aside className="stagger space-y-6 xl:col-span-4">
              <Card>
                <CardHeader>
                  <CardTitle>PR Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
                  <div className="flex items-center justify-between gap-2">
                    <span>Author</span>
                    <span className="text-[var(--aegis-text)]">{pullRequest.author}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Source</span>
                    <span className="text-[var(--aegis-text)]">{pullRequest.sourceBranch}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Target</span>
                    <span className="text-[var(--aegis-text)]">{pullRequest.targetBranch}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Updated</span>
                    <span className="text-[var(--aegis-text)]">
                      {new Date(pullRequest.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle>Preparation Status</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
                  <p>Deterministic rule-based review can generate explainable findings from the synchronized diff.</p>
                  <div className="flex items-center justify-between">
                    <span>Prepared files</span>
                    <span className="text-[var(--aegis-text)]">{analysisRun?.summary?.files_with_patches ?? analysisRun?.summary?.files_analyzed ?? 'Not prepared'}</span>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </section>
        ) : null}

        {activeTab === 'files' ? <DiffViewer files={diffFiles} /> : null}
        {activeTab === 'findings' ? (
          <FindingsList findings={findings} onStatusChange={handleFindingStatusChange} />
        ) : null}
      </div>
    </Shell>
  );
}
